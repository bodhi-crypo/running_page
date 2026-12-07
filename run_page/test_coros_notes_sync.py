import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, Mock, patch

from coros_notes_sync import SyncError, fetch_note, refresh_notes


def response(data, result="0000"):
    return Mock(json=Mock(return_value={"result": result, "data": data}))


def activity(start, sport_type=100):
    return {"startTime": start, "labelId": str(start), "sportType": sport_type}


def page(number, total, *rows):
    return response(
        {
            "dataList": list(rows),
            "pageNumber": number,
            "totalPage": total,
        }
    )


def detail(note, feeling=0):
    return response({"sportFeelInfo": {"sportNote": note, "feelType": feeling}})


class CorosNotesSyncTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "run_notes.json"
        self.initial = {"2000": {"note": "remove"}, "1000": {"note": "keep"}}
        self.path.write_text(json.dumps(self.initial), encoding="utf-8")
        self.client = Mock(get=AsyncMock(), post=AsyncMock())

    async def test_merges_new_edits_and_deletions_across_pages(self):
        self.client.get.side_effect = [
            page(1, 3, activity(4), activity(3, 200)),
            page(2, 3, activity(2), activity(1)),
        ]
        self.client.post.side_effect = [detail("新备注\n第二行", 3), detail("")]

        result = await refresh_notes(self.client, 2, self.path)

        self.assertEqual(result, (2, 2, 2))
        self.assertEqual(self.client.get.await_count, 2)
        self.assertEqual(self.client.post.await_count, 2)
        self.assertEqual(
            json.loads(self.path.read_text(encoding="utf-8")),
            {
                "1000": {"note": "keep"},
                "4000": {"note": "新备注\n第二行", "feeling": "Moderate"},
            },
        )

    async def test_invalid_details_leave_original_file_unchanged(self):
        self.client.get.return_value = page(1, 1, activity(4), activity(2))
        self.client.post.side_effect = [detail("new"), response({})]
        original = self.path.read_bytes()

        with self.assertRaises(SyncError):
            await refresh_notes(self.client, 2, self.path)

        self.assertEqual(self.path.read_bytes(), original)

    async def test_dry_run_does_not_write(self):
        self.client.get.return_value = page(1, 1, activity(2))
        self.client.post.return_value = detail("updated", 4)

        self.assertEqual(
            await refresh_notes(self.client, 2, self.path, dry_run=True), (1, 1, 2)
        )
        self.assertEqual(
            json.loads(self.path.read_text(encoding="utf-8")), self.initial
        )

    async def test_busy_detail_retries_once(self):
        self.client.post.side_effect = [response({}, "1112"), detail("new")]

        with patch("coros_notes_sync.asyncio.sleep", new_callable=AsyncMock) as sleep:
            self.assertEqual(
                await fetch_note(self.client, activity(2)), {"note": "new"}
            )

        sleep.assert_awaited_once()
        self.assertEqual(self.client.post.await_count, 2)

    async def test_api_error_is_not_an_empty_list(self):
        self.client.get.return_value = response({}, "error")

        with self.assertRaises(SyncError):
            await refresh_notes(self.client, 2, self.path)

        self.client.post.assert_not_awaited()
        self.assertEqual(
            json.loads(self.path.read_text(encoding="utf-8")), self.initial
        )
