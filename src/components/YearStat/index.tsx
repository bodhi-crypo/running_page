import { lazy, Suspense } from 'react';
import useActivities from '@/hooks/useActivities';
import type { Activity } from '@/utils/utils';
import { formatPace, intComma } from '@/utils/utils';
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
  streak: number;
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
  streak: 0,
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
  accumulator.totalDistance += run.distance || 0;
  accumulator.totalElevationGain += run.elevation_gain || 0;

  if (run.average_speed) {
    accumulator.totalMetersForPace += run.distance || 0;
    accumulator.totalSecondsForPace += (run.distance || 0) / run.average_speed;
  }

  if (run.average_heartrate) {
    accumulator.averageHeartRateTotal += run.average_heartrate;
  } else {
    accumulator.heartRateNullCount += 1;
  }

  if (run.streak) {
    accumulator.streak = Math.max(accumulator.streak, run.streak);
  }
};

const finalizeYearStat = (
  accumulator: YearStatAccumulator
): YearStatSummary => {
  const heartRateCount = accumulator.runCount - accumulator.heartRateNullCount;

  return {
    averageHeartRate: (
      accumulator.averageHeartRateTotal / heartRateCount
    ).toFixed(0),
    averagePace: formatPace(
      accumulator.totalMetersForPace / accumulator.totalSecondsForPace
    ),
    hasHeartRate: accumulator.averageHeartRateTotal !== 0,
    runCount: accumulator.runCount,
    streak: accumulator.streak,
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
      className={`dashboard-card cursor-pointer p-4 transition-all hover:-translate-y-0.5 sm:p-5 ${
        isActive
          ? 'ring-1 ring-[var(--color-primary)]'
          : 'hover:border-[var(--color-border-strong)]'
      }`}
      style={isActive ? { borderColor: 'var(--color-primary)' } : undefined}
      onClick={() => onClick(year)}
      {...eventHandlers}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-xl font-[var(--font-mono)] font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">
            {year === 'Total' ? 'Total' : year}
          </h3>
          <span className="text-xs font-medium text-[var(--color-text-muted)]">
            {year === 'Total' ? '全部累计' : 'Journey'}
          </span>
        </div>
        {isActive && (
          <span className="rounded-full bg-[var(--color-brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
            当前视图
          </span>
        )}
      </div>

      <div className="mb-3 flex items-baseline gap-1.5 font-[var(--font-mono)]">
        <span className="text-3xl font-bold tracking-tight text-[var(--color-primary)] tabular-nums">
          {intComma(summary.totalDistance.toString())}
        </span>
        <span className="text-xs font-semibold tracking-wide text-[var(--color-text-muted)] uppercase">
          {DIST_UNIT}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-text-muted)]">次数</span>
          <span className="font-[var(--font-mono)] font-semibold text-[var(--color-text-primary)] tabular-nums">
            {intComma(summary.runCount.toString())}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-text-muted)]">均速</span>
          <span className="font-[var(--font-mono)] font-semibold text-[var(--color-accent-pace)] tabular-nums">
            {summary.averagePace}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-text-muted)]">连跑</span>
          <span className="font-[var(--font-mono)] font-semibold text-[var(--color-text-primary)] tabular-nums">
            {summary.streak} 天
          </span>
        </div>
        {summary.hasHeartRate && (
          <div className="flex items-center justify-between">
            <span className="text-[var(--color-text-muted)]">心率</span>
            <span className="font-[var(--font-mono)] font-semibold text-[var(--color-accent-hr)] tabular-nums">
              {summary.averageHeartRate} bpm
            </span>
          </div>
        )}
        {SHOW_ELEVATION_GAIN && (
          <div className="col-span-2 flex items-center justify-between">
            <span className="text-[var(--color-text-muted)]">累计爬升</span>
            <span className="font-[var(--font-mono)] font-semibold text-[var(--color-text-primary)] tabular-nums">
              {summary.totalElevationGain} m
            </span>
          </div>
        )}
      </div>

      {year !== 'Total' && hovered && YearSVG && GithubYearSVG && (
        <Suspense
          fallback={
            <div className="mt-3 text-xs text-[var(--color-text-muted)]">
              loading...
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
