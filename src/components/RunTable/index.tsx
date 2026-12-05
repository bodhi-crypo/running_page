import { useState, useMemo, useCallback } from 'react';
import {
  sortDateFunc,
  sortDateFuncReverse,
  convertMovingTime2Sec,
  Activity,
  RunIds,
  titleForRun,
} from '@/utils/utils';
import { SHOW_ELEVATION_GAIN } from '@/utils/const';
import { DIST_UNIT } from '@/utils/utils';

import RunRow from './RunRow';
import styles from './style.module.css';

interface IRunTableProperties {
  runs: Activity[];
  locateActivity: (_runIds: RunIds) => void;
  runIndex: number;
  setRunIndex: (_index: number) => void;
}

type SortFunc = (_a: Activity, _b: Activity) => number;
type SortDirection = 'ascending' | 'descending';

interface SortState {
  direction: SortDirection;
  key: string;
}

const RunTable = ({
  runs,
  locateActivity,
  runIndex,
  setRunIndex,
}: IRunTableProperties) => {
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [query, setQuery] = useState('');

  const sortKeys = useMemo(() => {
    const keys = [DIST_UNIT, 'Elev', 'Pace', 'BPM', 'Time', 'Date'];
    return SHOW_ELEVATION_GAIN ? keys : keys.filter((key) => key !== 'Elev');
  }, []);

  const getSortFunction = useCallback(
    (key: string, direction: SortDirection): SortFunc | undefined => {
      const multiplier = direction === 'ascending' ? 1 : -1;

      if (key === DIST_UNIT) {
        return (a, b) => (a.distance - b.distance) * multiplier;
      }
      if (key === 'Elev') {
        return (a, b) =>
          ((a.elevation_gain ?? 0) - (b.elevation_gain ?? 0)) * multiplier;
      }
      if (key === 'Pace') {
        return (a, b) => (a.average_speed - b.average_speed) * multiplier;
      }
      if (key === 'BPM') {
        return (a, b) =>
          ((a.average_heartrate ?? 0) - (b.average_heartrate ?? 0)) *
          multiplier;
      }
      if (key === 'Time') {
        return (a, b) =>
          (convertMovingTime2Sec(a.moving_time) -
            convertMovingTime2Sec(b.moving_time)) *
          multiplier;
      }
      if (key === 'Date') {
        return direction === 'ascending' ? sortDateFuncReverse : sortDateFunc;
      }

      return undefined;
    },
    []
  );

  const displayedRuns = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const filtered = trimmed
      ? runs.filter((run) => {
          const title = titleForRun(run).toLowerCase();
          const date = (run.start_date_local || '').toLowerCase();
          return title.includes(trimmed) || date.includes(trimmed);
        })
      : runs;

    if (!sortState) return filtered;

    const sortFunction = getSortFunction(sortState.key, sortState.direction);
    if (!sortFunction) return filtered;

    return filtered.slice().sort(sortFunction);
  }, [getSortFunction, query, runs, sortState]);

  const runIndexById = useMemo(
    () => new Map(runs.map((run, index) => [run.run_id, index])),
    [runs]
  );

  const handleClick = useCallback(
    (key: string) => {
      setRunIndex(-1);
      setSortState((currentState) => {
        const initialDirection = key === 'Date' ? 'ascending' : 'descending';
        const nextDirection =
          currentState?.key === key && currentState.direction === 'descending'
            ? 'ascending'
            : initialDirection;

        return { key, direction: nextDirection };
      });
    },
    [setRunIndex]
  );

  return (
    <section className="dashboard-card mt-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            跑步记录
          </h2>
          <span className="rounded-full bg-[var(--color-surface-elevated)] px-2.5 py-0.5 text-xs font-[var(--font-mono)] font-medium text-[var(--color-text-muted)] tabular-nums">
            {displayedRuns.length}
            {query.trim() ? ` / ${runs.length}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索名称或日期..."
            aria-label="搜索跑步记录"
            className="w-44 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none sm:w-56"
          />
          {sortState && (
            <button
              type="button"
              onClick={() => setSortState(null)}
              className="cursor-pointer rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
            >
              重置排序
            </button>
          )}
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.runTable} cellSpacing="0" cellPadding="0">
          <thead>
            <tr>
              <th>活动</th>
              {sortKeys.map((k) => {
                const isSorted = sortState?.key === k;
                return (
                  <th
                    key={k}
                    aria-sort={isSorted ? sortState.direction : undefined}
                    className={`${styles.sortableHeader} ${isSorted ? styles.sortedHeader : ''}`}
                    onClick={() => handleClick(k)}
                  >
                    <span>{k}</span>
                    {isSorted && (
                      <span className={styles.sortArrow}>
                        {sortState.direction === 'ascending' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {displayedRuns.length > 0 ? (
              displayedRuns.map((run) => {
                const sourceIndex = runIndexById.get(run.run_id) ?? -1;
                return (
                  <RunRow
                    key={run.run_id}
                    elementIndex={sourceIndex}
                    locateActivity={locateActivity}
                    run={run}
                    runIndex={runIndex}
                    setRunIndex={setRunIndex}
                  />
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={sortKeys.length + 1}
                  className="py-10 text-center text-sm text-[var(--color-text-muted)]"
                >
                  未找到匹配的跑步记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default RunTable;
