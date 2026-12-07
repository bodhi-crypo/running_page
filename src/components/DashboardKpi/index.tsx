import { useMemo } from 'react';
import { Activity, DIST_UNIT, RunIds, intComma } from '@/utils/utils';
import { computeKpiSummary } from '@/utils/runMetrics';
import { INFO_MESSAGE } from '@/utils/const';

interface DashboardKpiProps {
  runs: Activity[];
  scopeLabel: string;
  yearCount: number;
  selectedYear: string;
  locateActivity: (_runIds: RunIds) => void;
}

const DashboardKpi = ({
  runs,
  scopeLabel,
  yearCount,
  selectedYear,
  locateActivity,
}: DashboardKpiProps) => {
  const kpi = useMemo(() => computeKpiSummary(runs), [runs]);
  const infoText = useMemo(
    () => INFO_MESSAGE(yearCount, selectedYear),
    [yearCount, selectedYear]
  );

  return (
    <div className="flex h-full flex-col justify-between py-7 lg:py-9 lg:pr-9">
      <div>
        <div className="editorial-kicker flex flex-wrap items-center gap-2 text-[var(--color-primary)]">
          <span className="inline-block h-2 w-2 bg-[var(--color-primary)]" />
          <span>
            {selectedYear === 'Total'
              ? 'ALL-TIME ARCHIVE'
              : `SEASON ${scopeLabel}`}
          </span>
          <span className="text-[var(--color-text-muted)]">/</span>
          <span className="text-[var(--color-text-muted)]">
            {intComma(String(kpi.runCount))} SESSIONS LOGGED
          </span>
        </div>

        <div className="editorial-display mt-4 text-[clamp(4.4rem,8.4vw,7.8rem)] text-[var(--color-text-primary)] tabular-nums">
          {intComma(kpi.totalDistance.toFixed(1))}
        </div>

        <div className="editorial-mono mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tracking-[0.14em] text-[var(--color-text-muted)] uppercase">
          <span>{DIST_UNIT === 'km' ? 'KILOMETERS' : 'MILES'} COVERED</span>
          <span>·</span>
          <span className="tabular-nums">{kpi.totalHours.toFixed(1)} HRS</span>
          <span>·</span>
          <span className="tabular-nums">
            AVG {kpi.avgDistance.toFixed(2)} {DIST_UNIT}/RUN
          </span>
        </div>

        <p className="mt-5 max-w-md text-sm leading-relaxed text-[var(--color-text-muted)]">
          {infoText}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-[var(--color-border)] pt-6 sm:grid-cols-4">
        <div>
          <div className="editorial-kicker text-[var(--color-text-muted)]">
            AVG PACE
          </div>
          <div className="editorial-mono mt-1.5 text-xl font-bold text-[var(--color-text-primary)] tabular-nums sm:text-2xl">
            {kpi.averagePace}
          </div>
          <div className="editorial-mono mt-0.5 text-[10px] tracking-wider text-[var(--color-text-muted)] uppercase">
            MIN/{DIST_UNIT}
          </div>
        </div>

        <div>
          <div className="editorial-kicker text-[var(--color-text-muted)]">
            AVG HR
          </div>
          <div className="editorial-mono mt-1.5 text-xl font-bold text-[var(--color-text-primary)] tabular-nums sm:text-2xl">
            {kpi.averageHeartRate ?? '--'}
          </div>
          <div className="editorial-mono mt-0.5 text-[10px] tracking-wider text-[var(--color-text-muted)] uppercase">
            BPM MEAN
          </div>
        </div>

        <div
          onClick={
            kpi.longestRun
              ? () => locateActivity([kpi.longestRun!.run_id])
              : undefined
          }
          role={kpi.longestRun ? 'button' : undefined}
          tabIndex={kpi.longestRun ? 0 : undefined}
          onKeyDown={
            kpi.longestRun
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    locateActivity([kpi.longestRun!.run_id]);
                  }
                }
              : undefined
          }
          className={kpi.longestRun ? 'group cursor-pointer' : undefined}
        >
          <div className="editorial-kicker flex items-center gap-1 text-[var(--color-text-muted)]">
            <span>LONGEST</span>
            {kpi.longestRun && (
              <span className="text-[var(--color-primary)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                ↗
              </span>
            )}
          </div>
          <div className="editorial-mono mt-1.5 text-xl font-bold text-[var(--color-primary)] tabular-nums sm:text-2xl">
            {kpi.longestDistance.toFixed(2)}
          </div>
          <div className="editorial-mono mt-0.5 text-[10px] tracking-wider text-[var(--color-text-muted)] uppercase">
            {kpi.longestRun
              ? kpi.longestRun.start_date_local.slice(0, 10)
              : DIST_UNIT}
          </div>
        </div>

        <div>
          <div className="editorial-kicker text-[var(--color-text-muted)]">
            STREAK
          </div>
          <div className="editorial-mono mt-1.5 text-xl font-bold text-[var(--color-text-primary)] tabular-nums sm:text-2xl">
            {kpi.maxStreak}D
          </div>
          <div className="editorial-mono mt-0.5 text-[10px] tracking-wider text-[var(--color-text-muted)] uppercase">
            MAX CONSEC.
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardKpi;
