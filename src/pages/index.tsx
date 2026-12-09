import {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
  useSyncExternalStore,
} from 'react';
import { Analytics } from '@vercel/analytics/react';
import Layout from '@/components/Layout';
import DashboardKpi from '@/components/DashboardKpi';
import FieldNote, { getRunFeedback } from '@/components/FieldNote';
import RunInsights from '@/components/RunInsights';
import LocationStat from '@/components/LocationStat';
import RunMap from '@/components/RunMap';
import RunTable from '@/components/RunTable';
import SVGStat from '@/components/SVGStat';
import YearsStat from '@/components/YearsStat';
import useActivities from '@/hooks/useActivities';
import { useInterval } from '@/hooks/useInterval';
import { IS_CHINESE } from '@/utils/const';
import {
  Activity,
  filterAndSortRuns,
  filterCityRuns,
  filterTitleRuns,
  filterYearRuns,
  scrollToMap,
  sortDateFunc,
  titleForShow,
  RunIds,
} from '@/utils/utils';
import {
  geoJsonForRuns,
  getBoundsForGeoData,
  type IViewState,
} from '@/utils/geoUtils';
import { useThemeChangeCounter } from '@/hooks/useTheme';

const HASH_RUN_CHANGE_EVENT = 'running-page-hash-run-change';

const getRunIdFromHash = () => {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace('#', '');
  if (!hash.startsWith('run_')) return null;
  const runId = parseInt(hash.replace('run_', ''), 10);
  return Number.isNaN(runId) ? null : runId;
};

const subscribeToRunHash = (onStoreChange: () => void) => {
  window.addEventListener('hashchange', onStoreChange);
  window.addEventListener(HASH_RUN_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('hashchange', onStoreChange);
    window.removeEventListener(HASH_RUN_CHANGE_EVENT, onStoreChange);
  };
};

const notifyRunHashChange = () => {
  window.dispatchEvent(new Event(HASH_RUN_CHANGE_EVENT));
};

const clearRunHash = () => {
  if (window.location.hash) {
    window.history.pushState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`
    );
    notifyRunHashChange();
  }
};

const setRunHash = (runId: number) => {
  const newHash = `#run_${runId}`;
  if (window.location.hash !== newHash) {
    window.history.pushState(null, '', newHash);
    notifyRunHashChange();
  }
};

const useRunHashId = () =>
  useSyncExternalStore(subscribeToRunHash, getRunIdFromHash, () => null);

const Index = () => {
  const { activities, thisYear } = useActivities();
  const themeChangeCounter = useThemeChangeCounter();
  const [year, setYear] = useState(thisYear);
  const [title, setTitle] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentAnimationIndex, setCurrentAnimationIndex] = useState(0);
  const [animationRuns, setAnimationRuns] = useState<Activity[]>([]);
  const [currentFilter, setCurrentFilter] = useState<{
    item: string;
    func: (_run: Activity, _value: string) => boolean;
  }>({ item: thisYear, func: filterYearRuns });

  const singleRunId = useRunHashId();
  const [animationTrigger, setAnimationTrigger] = useState(0);

  const selectedRunIdRef = useRef<number | null>(null);
  const selectedRunDateRef = useRef<string | null>(null);

  const runs = useMemo(() => {
    return filterAndSortRuns(
      activities,
      currentFilter.item,
      currentFilter.func,
      sortDateFunc
    );
  }, [activities, currentFilter.item, currentFilter.func]);

  const selectedFeedback =
    singleRunId !== null && runs.some((run) => run.run_id === singleRunId)
      ? getRunFeedback(singleRunId)
      : undefined;

  const geoData = useMemo(() => {
    void themeChangeCounter;
    return geoJsonForRuns(runs);
  }, [runs, themeChangeCounter]);

  const bounds = useMemo(() => {
    return getBoundsForGeoData(geoData);
  }, [geoData]);

  const [viewState, setViewState] = useState<IViewState>(() => ({
    ...bounds,
  }));

  const [animatedGeoData, setAnimatedGeoData] = useState(geoData);

  useInterval(
    () => {
      if (!isAnimating || currentAnimationIndex >= animationRuns.length) {
        setIsAnimating(false);
        setAnimatedGeoData(geoData);
        return;
      }

      const runsNum = animationRuns.length;
      const sliceNum = runsNum >= 8 ? Math.ceil(runsNum / 8) : 1;
      const nextIndex = Math.min(currentAnimationIndex + sliceNum, runsNum);
      const tempRuns = animationRuns.slice(0, nextIndex);
      setAnimatedGeoData(geoJsonForRuns(tempRuns));
      setCurrentAnimationIndex(nextIndex);

      if (nextIndex >= runsNum) {
        setIsAnimating(false);
        setAnimatedGeoData(geoData);
      }
    },
    isAnimating ? 300 : null
  );

  const startAnimation = useCallback(
    (runsToAnimate: Activity[]) => {
      if (runsToAnimate.length === 0) {
        setAnimatedGeoData(geoData);
        return;
      }

      const sliceNum =
        runsToAnimate.length >= 8 ? Math.ceil(runsToAnimate.length / 8) : 1;
      setAnimationRuns(runsToAnimate);
      setCurrentAnimationIndex(sliceNum);
      setIsAnimating(true);
    },
    [geoData]
  );

  const changeByItem = useCallback(
    (item: string, func: (_run: Activity, _value: string) => boolean) => {
      scrollToMap();
      if (func !== filterYearRuns) {
        setYear(thisYear);
      }
      setCurrentFilter({ item, func });
      setTitle('');
      clearRunHash();
    },
    [thisYear]
  );

  const changeYear = useCallback(
    (y: string) => {
      setYear(y);

      if ((viewState.zoom ?? 0) > 3 && bounds) {
        setViewState({
          ...bounds,
        });
      }

      changeByItem(y, filterYearRuns);
      setIsAnimating(false);
    },
    [viewState.zoom, bounds, changeByItem]
  );

  const changeCity = useCallback(
    (city: string) => {
      changeByItem(city, filterCityRuns);
    },
    [changeByItem]
  );

  const changeTitle = useCallback(
    (title: string) => {
      changeByItem(title, filterTitleRuns);
    },
    [changeByItem]
  );

  const locateActivity = useCallback(
    (runIds: RunIds) => {
      const runId = runIds.length === 1 ? runIds[0] : null;
      if (runId !== null && runId !== singleRunId) {
        setRunHash(runId);
        return;
      }

      const ids = new Set(runIds);

      const selectedRuns = !runIds.length
        ? runs
        : runs.filter((run: Activity) => ids.has(run.run_id));

      if (!selectedRuns.length) {
        return;
      }

      const lastRun = selectedRuns.slice().sort(sortDateFunc)[0];

      if (!lastRun) {
        return;
      }

      if (runId === null) {
        clearRunHash();
      }

      const selectedGeoData = geoJsonForRuns(selectedRuns);
      const selectedBounds = getBoundsForGeoData(selectedGeoData);

      setIsAnimating(false);
      setAnimatedGeoData(selectedGeoData);

      if (runId !== null) {
        setAnimationTrigger((prev) => prev + 1);
      }

      setViewState({
        ...selectedBounds,
      });
      setTitle(titleForShow(lastRun));
      scrollToMap();
    },
    [runs, singleRunId]
  );

  const locateAnyRunById = useCallback(
    (runId: number) => locateActivity([runId]),
    [locateActivity]
  );

  useEffect(() => {
    if (singleRunId === null) return;

    const frameId = requestAnimationFrame(() => {
      const targetRun = activities.find((run) => run.run_id === singleRunId);
      if (!targetRun) {
        console.warn(`Run with ID ${singleRunId} not found in activities`);
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
        notifyRunHashChange();
        return;
      }

      if (year === 'Total' || !runs.includes(targetRun)) {
        const runYear = targetRun.start_date_local.slice(0, 4);
        setYear(runYear);
        setCurrentFilter({ item: runYear, func: filterYearRuns });
        return;
      }

      locateActivity([singleRunId]);
    });
    return () => cancelAnimationFrame(frameId);
  }, [activities, runs, singleRunId, year, locateActivity]);

  useEffect(() => {
    if (singleRunId === null) {
      const frameId = requestAnimationFrame(() => {
        setViewState((prev) => ({
          ...prev,
          ...bounds,
        }));
      });
      return () => cancelAnimationFrame(frameId);
    }
  }, [bounds, singleRunId]);

  useEffect(() => {
    if (singleRunId === null) {
      const frameId = requestAnimationFrame(() => startAnimation(runs));
      return () => cancelAnimationFrame(frameId);
    }
  }, [runs, startAnimation, singleRunId]);

  useEffect(() => {
    if (year !== 'Total') {
      return;
    }

    const svgStat = document.getElementById('svgStat');
    if (!svgStat) {
      return;
    }

    const handleClick = (e: Event) => {
      const target = e.target as HTMLElement;
      if (target.tagName.toLowerCase() === 'path') {
        const descEl = target.querySelector('desc');
        if (descEl) {
          const runId = Number(descEl.innerHTML);
          if (!runId) {
            return;
          }
          if (selectedRunIdRef.current === runId) {
            selectedRunIdRef.current = null;
            locateActivity(runs.map((r) => r.run_id));
          } else {
            selectedRunIdRef.current = runId;
            locateActivity([runId]);
          }
          return;
        }

        const titleEl = target.querySelector('title');
        if (titleEl) {
          const [runDate] = titleEl.innerHTML.match(
            /\d{4}-\d{1,2}-\d{1,2}/
          ) || [`${+thisYear + 1}`];
          const runIDsOnDate = runs
            .filter((r) => r.start_date_local.slice(0, 10) === runDate)
            .map((r) => r.run_id);
          if (!runIDsOnDate.length) {
            return;
          }
          if (selectedRunDateRef.current === runDate) {
            selectedRunDateRef.current = null;
            locateActivity(runs.map((r) => r.run_id));
          } else {
            selectedRunDateRef.current = runDate;
            locateActivity(runIDsOnDate);
          }
        }
      }
    };
    svgStat.addEventListener('click', handleClick);
    return () => {
      svgStat && svgStat.removeEventListener('click', handleClick);
    };
  }, [year, locateActivity, runs, thisYear]);

  const scopeLabel =
    currentFilter.func !== filterYearRuns
      ? currentFilter.item
      : year === 'Total'
        ? 'ALL-TIME ARCHIVE'
        : `SEASON ${year}`;

  return (
    <Layout>
      {/* Editorial Asymmetric Hero: Oversized Metric + Framed GPS Plate */}
      <section className="grid grid-cols-1 border-b border-[var(--color-border)] lg:grid-cols-12">
        <div className="border-b border-[var(--color-border)] lg:col-span-5 lg:border-r lg:border-b-0">
          <DashboardKpi
            runs={runs}
            scopeLabel={scopeLabel}
            locateActivity={locateActivity}
          />
        </div>

        <div className="py-6 lg:col-span-7 lg:py-8 lg:pl-8" id="map-container">
          <div className="editorial-mono mb-2.5 flex items-center justify-between text-[11px] tracking-[0.12em] text-[var(--color-text-muted)] uppercase">
            <span>ROUTE OVERLAY</span>
            <span
              lang={/\p{Script=Han}/u.test(scopeLabel) ? 'zh-CN' : undefined}
            >
              {scopeLabel}
            </span>
          </div>
          <div className="border border-[var(--color-border-strong)]">
            <RunMap
              title={title}
              viewState={viewState}
              geoData={animatedGeoData}
              setViewState={setViewState}
              changeYear={changeYear}
              thisYear={year}
              animationTrigger={animationTrigger}
            />
          </div>
          {selectedFeedback && <FieldNote {...selectedFeedback} />}
        </div>
      </section>

      {/* Editorial Lower Grid: Chronology Index + Insights & Field Log */}
      <section className="grid grid-cols-1 lg:grid-cols-12">
        <aside className="order-2 border-t border-[var(--color-border)] py-8 lg:order-1 lg:col-span-4 lg:border-t-0 lg:border-r lg:pr-8">
          {(viewState.zoom ?? 0) <= 3 && IS_CHINESE ? (
            <LocationStat
              changeYear={changeYear}
              changeCity={changeCity}
              changeTitle={changeTitle}
            />
          ) : (
            <YearsStat year={year} onClick={changeYear} />
          )}
        </aside>

        <div className="order-1 py-8 lg:order-2 lg:col-span-8 lg:pl-8">
          <RunInsights
            runs={runs}
            allActivities={activities}
            year={year}
            onLocateRunId={locateAnyRunById}
          />

          {year === 'Total' ? (
            <div className="border-t border-[var(--color-border)] pt-6">
              <div className="mb-4 border-b-2 border-[var(--color-border-strong)] pb-3">
                <div className="editorial-kicker text-[var(--color-primary)]">
                  VISUAL ARCHIVE
                </div>
                <h2 className="editorial-section-title mt-1 text-[var(--color-text-primary)]">
                  Route Matrix & Calendar
                </h2>
              </div>
              <SVGStat />
            </div>
          ) : (
            <RunTable
              runs={runs}
              onLocateRun={locateAnyRunById}
              locatedRunId={singleRunId}
              locationVersion={animationTrigger}
            />
          )}
        </div>
      </section>

      {import.meta.env.VERCEL && <Analytics />}
    </Layout>
  );
};

export default Index;
