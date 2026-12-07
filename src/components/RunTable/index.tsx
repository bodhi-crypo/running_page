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
    <section className="pt-2">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--color-border-strong)] pb-3">
        <div>
          <div className="editorial-kicker text-[var(--color-primary)]">
            FIELD LOG · {displayedRuns.length}
            {query.trim() ? ` / ${runs.length}` : ''} ENTRIES
          </div>
          <h2 className="editorial-section-title mt-1 text-[var(--color-text-primary)]">
            Activity Log
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="FILTER TITLE / DATE..."
            aria-label="搜索跑步记录"
            className="editorial-mono w-44 border-b border-[var(--color-border-strong)] bg-transparent px-1 py-1 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none sm:w-56"
          />
          {sortState && (
            <button
              type="button"
              onClick={() => setSortState(null)}
              className="editorial-mono cursor-pointer border border-[var(--color-border-strong)] px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--color-text-primary)] uppercase transition-colors hover:bg-[var(--color-border-strong)] hover:text-[var(--color-background)]"
            >
              RESET
            </button>
          )}
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.runTable} cellSpacing="0" cellPadding="0">
          <thead>
            <tr>
              <th>SESSION</th>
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
                  className="editorial-mono py-10 text-center text-xs text-[var(--color-text-muted)] uppercase"
                >
                  NO MATCHING SESSIONS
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
