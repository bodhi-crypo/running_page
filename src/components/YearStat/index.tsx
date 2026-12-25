import { lazy, Suspense } from 'react';
import useActivities from '@/hooks/useActivities';
import type { Activity } from '@/utils/utils';
import { formatPace, intComma, isRunningActivity } from '@/utils/utils';
import { computeMaxStreak } from '@/utils/runMetrics';
import useHover from '@/hooks/useHover';
import { yearStats, githubYearStats } from '@assets/index';
import { loadSvgComponent } from '@/utils/svgUtils';
import { SHOW_ELEVATION_GAIN } from '@/utils/const';
import { DIST_UNIT, M_TO_DIST, M_TO_ELEV } from '@/utils/utils';

const yearSvgs = Object.fromEntries(
  Object.keys(yearStats).map((path) => [
    path,
    lazy(() => loadSvgComponent(yearStats, path)),
  ])
);

const githubYearSvgs = Object.fromEntries(
  Object.keys(githubYearStats).map((path) => [
    path,
    lazy(() => loadSvgComponent(githubYearStats, path)),
  ])
);

interface YearStatAccumulator {
  averageHeartRateTotal: number;
  heartRateNullCount: number;
  runCount: number;
  runs: Activity[];
  totalDistance: number;
  totalElevationGain: number;
  totalMetersForPace: number;
  totalSecondsForPace: number;
}

interface YearStatSummary {
  averageHeartRate: string;
  averagePace: string;
  hasHeartRate: boolean;
  runCount: number;
  streak: number;
  totalDistance: number;
  totalElevationGain: string;
}

const createAccumulator = (): YearStatAccumulator => ({
  averageHeartRateTotal: 0,
  heartRateNullCount: 0,
  runCount: 0,
  runs: [],
  totalDistance: 0,
  totalElevationGain: 0,
  totalMetersForPace: 0,
  totalSecondsForPace: 0,
});

const addRunToAccumulator = (
  accumulator: YearStatAccumulator,
  run: Activity
) => {
  accumulator.runCount += 1;
  accumulator.runs.push(run);
  accumulator.totalDistance += run.distance || 0;
  accumulator.totalElevationGain += run.elevation_gain || 0;

  if (run.average_speed && run.average_speed > 0 && run.distance > 0) {
    accumulator.totalMetersForPace += run.distance;
    accumulator.totalSecondsForPace += run.distance / run.average_speed;
  }

  if (run.average_heartrate && run.average_heartrate > 0) {
    accumulator.averageHeartRateTotal += run.average_heartrate;
  } else {
    accumulator.heartRateNullCount += 1;
  }
};

const finalizeYearStat = (
  accumulator: YearStatAccumulator
): YearStatSummary => {
  const heartRateCount = accumulator.runCount - accumulator.heartRateNullCount;
  const { maxStreak } = computeMaxStreak(accumulator.runs);

  return {
    averageHeartRate:
      heartRateCount > 0
        ? (accumulator.averageHeartRateTotal / heartRateCount).toFixed(0)
        : '--',
    averagePace:
      accumulator.totalSecondsForPace > 0
        ? formatPace(
            accumulator.totalMetersForPace / accumulator.totalSecondsForPace
          )
        : '--',
    hasHeartRate: heartRateCount > 0,
    runCount: accumulator.runCount,
    streak: maxStreak,
    totalDistance: parseFloat(
      (accumulator.totalDistance / M_TO_DIST).toFixed(1)
    ),
    totalElevationGain: (accumulator.totalElevationGain * M_TO_ELEV).toFixed(0),
  };
};

const yearStatCache = new WeakMap<Activity[], Map<string, YearStatSummary>>();

const getYearStatSummaries = (activityData: Activity[]) => {
  const cachedSummaries = yearStatCache.get(activityData);
  if (cachedSummaries) return cachedSummaries;

  const accumulators = new Map<string, YearStatAccumulator>();
  accumulators.set('Total', createAccumulator());

  activityData.forEach((run) => {
    const year = run.start_date_local.slice(0, 4);
    if (!accumulators.has(year)) {
      accumulators.set(year, createAccumulator());
    }
    if (!isRunningActivity(run)) return;
    addRunToAccumulator(accumulators.get('Total')!, run);
    addRunToAccumulator(accumulators.get(year)!, run);
  });

  const summaries = new Map(
    Array.from(accumulators, ([year, accumulator]) => [
      year,
      finalizeYearStat(accumulator),
    ])
  );
  yearStatCache.set(activityData, summaries);
  return summaries;
};

const YearStat = ({
  year,
  isActive = false,
  onClick,
}: {
  year: string;
  isActive?: boolean;
  onClick: (_year: string) => void;
}) => {
  const { activities } = useActivities();
  const [hovered, eventHandlers] = useHover();
  const YearSVG = yearSvgs[`./year_${year}.svg`];
  const GithubYearSVG = githubYearSvgs[`./github_${year}.svg`];
  const summary = getYearStatSummaries(activities).get(year);

  if (!summary) return null;

  return (
    <article
      className={`cursor-pointer border-b border-[var(--color-border)] py-4 transition-colors ${
        isActive
          ? 'border-l-[3px] border-l-[var(--color-primary)] bg-[var(--color-surface-elevated)] px-3.5'
          : 'px-1 hover:bg-[var(--color-surface-elevated)] hover:px-3.5'
      }`}
      onClick={() => onClick(year)}
      {...eventHandlers}
    >
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h3
            className={`editorial-display text-3xl tabular-nums ${
              isActive
                ? 'text-[var(--color-primary)]'
                : 'text-[var(--color-text-primary)]'
            }`}
          >
            {year === 'Total' ? 'TOTAL' : year}
          </h3>
          {isActive && (
            <span className="editorial-mono bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--color-brand-contrast)] uppercase">
              ACTIVE
            </span>
          )}
        </div>

        <div className="editorial-mono text-right tabular-nums">
          <span className="text-lg font-bold text-[var(--color-text-primary)]">
            {intComma(summary.totalDistance.toString())}
          </span>
          <span className="ml-1 text-[11px] text-[var(--color-text-muted)] uppercase">
            {DIST_UNIT}
          </span>
        </div>
      </div>

      <div className="editorial-mono mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--color-text-muted)] tabular-nums">
        <span>{intComma(summary.runCount.toString())} RUNS</span>
        <span>·</span>
        <span>PACE {summary.averagePace}</span>
        <span>·</span>
        <span>STREAK {summary.streak}D</span>
        {summary.hasHeartRate && (
          <>
            <span>·</span>
            <span>{summary.averageHeartRate} BPM</span>
          </>
        )}
        {SHOW_ELEVATION_GAIN && (
          <>
            <span>·</span>
            <span>+{summary.totalElevationGain}M</span>
          </>
        )}
      </div>

      {year !== 'Total' && hovered && YearSVG && GithubYearSVG && (
        <Suspense
          fallback={
            <div className="editorial-mono mt-3 text-[11px] text-[var(--color-text-muted)]">
              LOADING GRAPHICS...
            </div>
          }
        >
          <div className="mt-4 space-y-3 border-t border-[var(--color-border)] pt-3">
            <YearSVG className="year-svg h-auto w-3/4 border-0 p-0" />
            <GithubYearSVG className="github-year-svg h-auto w-full border-0 p-0" />
          </div>
        </Suspense>
      )}
    </article>
  );
};

export default YearStat;
