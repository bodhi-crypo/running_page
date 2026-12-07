"""Refresh public running notes from the COROS Training Hub."""

import argparse
import asyncio
import hashlib
import json
import os
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from coros_sync import COROS_URL_DICT, Coros

NOTES_FILE = Path(__file__).resolve().parents[1] / "src/static/run_notes.json"
DETAIL_URL = "https://teamcnapi.coros.com/activity/detail/query"
RUN_TYPES = (100, 101, 102, 103)
FEELINGS = {1: "Very Light", 2: "Light", 3: "Moderate", 4: "Hard", 5: "Max Effort"}
REQUEST_TIMEOUT = 20


class SyncError(ValueError):
    pass


class ServerBusy(SyncError):
    pass


def response_data(response, endpoint):
    response.raise_for_status()
    payload = response.json()
    data = payload.get("data") if isinstance(payload, dict) else None
    result = payload.get("result") if isinstance(payload, dict) else None
    if result == "1112":
        raise ServerBusy(f"COROS {endpoint} server busy (1112)")
    if not isinstance(data, dict) or result != "0000":
        code = (
            f" ({result})"
            if isinstance(result, str)
            and len(result) == 4
            and result.isascii()
            and result.isdigit()
            else ""
        )
        raise SyncError(f"Unsuccessful or invalid COROS {endpoint} response{code}")
    return data


async def recent_runs(client, cutoff):
    page_number = 1
    previous_start = None
    while True:
        response = await client.get(
            COROS_URL_DICT["ACTIVITY_LIST"],
            params={
                "modeList": ",".join(map(str, RUN_TYPES)),
                "pageNumber": page_number,
                "size": 20,
            },
            timeout=REQUEST_TIMEOUT,
        )
        data = response_data(response, "activity list")
        rows = data.get("dataList")
        total_pages = data.get("totalPage")
        if (
            not isinstance(rows, list)
            or type(total_pages) is not int
            or data.get("pageNumber") != page_number
            or (not rows and page_number < total_pages)
        ):
            raise SyncError("Invalid COROS activity pagination")
        # Training Hub lists newest runs first. Check the order before trusting
        # the cutoff, so a changed response cannot silently skip recent rows.
        for row in rows:
            start = row.get("startTime")
            if type(start) is not int or not 0 < start < 10**10:
                raise SyncError("Invalid COROS activity start time")
            if previous_start is not None and start > previous_start:
                raise SyncError("COROS activities are not in descending start order")
            previous_start = start
            if start >= cutoff and row.get("sportType") in RUN_TYPES:
                if not row.get("labelId"):
                    raise SyncError("Missing COROS activity label ID")
                yield row
        if page_number >= total_pages or (rows and previous_start < cutoff):
            return
        page_number += 1


async def fetch_note(client, row):
    params = {
        "labelId": row["labelId"],
        "sportType": row["sportType"],
        "screenW": 1000,
        "screenH": 800,
    }
    response = await client.post(DETAIL_URL, params=params, timeout=REQUEST_TIMEOUT)
    try:
        data = response_data(response, "activity detail")
    except ServerBusy:
        await asyncio.sleep(3)
        response = await client.post(DETAIL_URL, params=params, timeout=REQUEST_TIMEOUT)
        data = response_data(response, "activity detail")
    feedback = data.get("sportFeelInfo")
    if not isinstance(feedback, dict) or "sportNote" not in feedback:
        raise SyncError("COROS activity detail did not include a note field")
    note = feedback["sportNote"]
    if note is None or (isinstance(note, str) and not note.strip()):
        return None
    if not isinstance(note, str):
        raise SyncError("Invalid COROS activity note value")
    entry = {"note": note}
    feeling = feedback.get("feelType")
    if type(feeling) is int and feeling in FEELINGS:
        entry["feeling"] = FEELINGS[feeling]
    return entry


async def refresh_notes(client, cutoff, path, *, dry_run=False):
    current = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(current, dict):
        raise SyncError("Invalid local COROS notes mapping")
    updated = current.copy()
    checked = 0
    async for row in recent_runs(client, cutoff):
        key = str(row["startTime"] * 1000)
        note = await fetch_note(client, row)
        checked += 1
        if note is None:
            updated.pop(key, None)
        else:
            updated[key] = note

    changed = sum(
        current.get(key) != updated.get(key) for key in current.keys() | updated.keys()
    )
    if changed and not dry_run:
        with tempfile.TemporaryDirectory(dir=path.parent) as temp_dir:
            temp_path = Path(temp_dir) / path.name
            temp_path.write_text(
                json.dumps(updated, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            temp_path.replace(path)
    return checked, changed, len(updated)


async def sync_notes(account, password, cutoff, dry_run):
    coros = Coros(account, hashlib.md5(password.encode()).hexdigest())
    await asyncio.wait_for(coros.init(), timeout=REQUEST_TIMEOUT)
    async with coros.req as client:
        return await refresh_notes(client, cutoff, NOTES_FILE, dry_run=dry_run)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    window = parser.add_mutually_exclusive_group()
    window.add_argument(
        "--days", type=int, default=14, help="Lookback in days (default: 14)"
    )
    window.add_argument(
        "--since", help="Include runs since YYYY-MM-DD at midnight UTC+8"
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="Check without writing the mapping"
    )
    args = parser.parse_args()
    if args.days < 1:
        parser.error("--days must be positive")
    try:
        cutoff = (
            int(
                datetime.strptime(args.since, "%Y-%m-%d")
                .replace(tzinfo=timezone(timedelta(hours=8)))
                .timestamp()
            )
            if args.since
            else int(time.time()) - args.days * 86400
        )
    except ValueError:
        parser.error("--since must be a valid date in YYYY-MM-DD format")
    account = os.getenv("COROS_ACCOUNT")
    password = os.getenv("COROS_PASSWORD")
    if not account or not password:
        parser.error("COROS_ACCOUNT and COROS_PASSWORD are required")
    try:
        checked, changed, total = asyncio.run(
            sync_notes(account, password, cutoff, args.dry_run)
        )
    except Exception as exc:
        # Do not log response bodies, request URLs, notes, or credentials.
        reason = str(exc) if isinstance(exc, SyncError) else type(exc).__name__
        print(
            f"COROS note sync failed ({reason}); existing notes kept.", file=sys.stderr
        )
        return 1
    print(
        f"COROS notes{' (dry run)' if args.dry_run else ''}: {checked} runs checked, {changed} changed, {total} notes total."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
