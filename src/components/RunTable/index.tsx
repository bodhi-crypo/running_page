import { useState, useMemo, useCallback, useRef } from 'react';
import {
  sortDateFunc,
  sortDateFuncReverse,
  convertMovingTime2Sec,
  Activity,
  titleForRun,
} from '@/utils/utils';
import { SHOW_ELEVATION_GAIN } from '@/utils/const';
import { DIST_UNIT } from '@/utils/utils';

import RunRow from './RunRow';
import styles from './style.module.css';

interface IRunTableProperties {
  runs: Activity[];
  onLocateRun: (_runId: number) => void;
  locatedRunId: number | null;
  locationVersion: number;
}

const PAGE_SIZE = 20;

type SortFunc = (_a: Activity, _b: Activity) => number;
type SortDirection = 'ascending' | 'descending';

interface SortState {
  direction: SortDirection;
  key: string;
}

const RunTable = ({
  runs,
  onLocateRun,
  locatedRunId,
  locationVersion,
}: IRunTableProperties) => {
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState({
    runs,
    locationVersion: 0,
    page: 0,
    expandedRunId: null as number | null,
  });
  const headingRef = useRef<HTMLHeadingElement>(null);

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

  const sortedRuns = useMemo(() => {
    if (!sortState) return runs;

    const sortFunction = getSortFunction(sortState.key, sortState.direction);
    return sortFunction ? runs.slice().sort(sortFunction) : runs;
  }, [getSortFunction, runs, sortState]);

  const displayedRuns = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return sortedRuns;

    return sortedRuns.filter((run) => {
      const title = titleForRun(run).toLowerCase();
      const date = (run.start_date_local || '').toLowerCase();
      return title.includes(trimmed) || date.includes(trimmed);
    });
  }, [query, sortedRuns]);

  if (view.runs !== runs || view.locationVersion !== locationVersion) {
    let targetIndex = displayedRuns.findIndex(
      (run) => run.run_id === locatedRunId
    );

    if (targetIndex < 0 && locatedRunId !== null && query) {
      targetIndex = sortedRuns.findIndex((run) => run.run_id === locatedRunId);
      if (targetIndex >= 0) setQuery('');
    }

    setView({
      runs,
      locationVersion,
      page: targetIndex < 0 ? 0 : Math.floor(targetIndex / PAGE_SIZE),
      expandedRunId: targetIndex < 0 ? null : locatedRunId,
    });
  }

  const pageCount = Math.ceil(displayedRuns.length / PAGE_SIZE);
  const pageStart = view.page * PAGE_SIZE;
  const pageEnd = Math.min(pageStart + PAGE_SIZE, displayedRuns.length);

  const resetPage = () => {
    setView({ ...view, page: 0, expandedRunId: null });
  };

  const changePage = (page: number) => {
    setView({ ...view, page, expandedRunId: null });
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'start' });
  };

  const changeSort = (key: string) => {
    setSortState((currentState) => {
      if (currentState?.key === key) {
        const direction =
          currentState.direction === 'descending' ? 'ascending' : 'descending';
        return { key, direction };
      }
      return { key, direction: key === 'Date' ? 'ascending' : 'descending' };
    });
    resetPage();
  };

  return (
    <section className="pt-2" aria-labelledby="activity-log-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--color-border-strong)] pb-3">
        <div>
          <div className="editorial-kicker text-[var(--color-primary)]">
            FIELD LOG · {displayedRuns.length}
            {query.trim() ? ` / ${runs.length}` : ''} ENTRIES
          </div>
          <h2
            id="activity-log-heading"
            ref={headingRef}
            tabIndex={-1}
            className="editorial-section-title mt-1 scroll-mt-24 text-[var(--color-text-primary)]"
          >
            Activity Log
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetPage();
            }}
            placeholder="FILTER TITLE / DATE..."
            aria-label="Filter activities by title or date"
            className="editorial-mono w-44 border-b border-[var(--color-border-strong)] bg-transparent px-1 py-1 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none sm:w-56"
          />
          {sortState && (
            <button
              type="button"
              onClick={() => {
                setSortState(null);
                resetPage();
              }}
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
                    className={isSorted ? styles.sortedHeader : undefined}
                  >
                    <button
                      type="button"
                      className={styles.sortableHeader}
                      onClick={() => changeSort(k)}
                    >
                      {k}
                      {isSorted && (
                        <span className={styles.sortArrow} aria-hidden="true">
                          {sortState.direction === 'ascending' ? '↑' : '↓'}
                        </span>
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {displayedRuns.length > 0 ? (
              displayedRuns.slice(pageStart, pageEnd).map((run) => (
                <RunRow
                  key={run.run_id}
                  run={run}
                  isExpanded={view.expandedRunId === run.run_id}
                  onToggle={() =>
                    setView({
                      ...view,
                      expandedRunId:
                        view.expandedRunId === run.run_id ? null : run.run_id,
                    })
                  }
                  onLocate={() => onLocateRun(run.run_id)}
                />
              ))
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
      {pageCount > 1 && (
        <nav className={styles.pagination} aria-label="Activity log pagination">
          <span role="status">
            {pageStart + 1}–{pageEnd} of {displayedRuns.length}
          </span>
          <div className={styles.pageButtons}>
            <button
              type="button"
              disabled={view.page === 0}
              onClick={() => changePage(view.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={view.page === pageCount - 1}
              onClick={() => changePage(view.page + 1)}
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  );
};

export default RunTable;
