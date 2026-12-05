import { useMemo } from 'react';
import { Activity, DIST_UNIT, RunIds, intComma } from '@/utils/utils';
import { computeKpiSummary } from '@/utils/runMetrics';

interface DashboardKpiProps {
  runs: Activity[];
  scopeLabel: string;
  locateActivity: (_runIds: RunIds) => void;
}

const DashboardKpi = ({
  runs,
  scopeLabel,
  locateActivity,
}: DashboardKpiProps) => {
  const kpi = useMemo(() => computeKpiSummary(runs), [runs]);

  const cards = [
    {
      id: 'distance',
      label: `${scopeLabel} 总跑量`,
      value: intComma(kpi.totalDistance.toFixed(1)),
      unit: DIST_UNIT,
      sub: `累计用时 ${kpi.totalHours.toFixed(1)} 小时`,
      accentColor: 'var(--color-primary)',
    },
    {
      id: 'count',
      label: '跑步次数',
      value: intComma(String(kpi.runCount)),
      unit: '次',
      sub: `场均 ${kpi.avgDistance.toFixed(2)} ${DIST_UNIT}`,
      accentColor: 'var(--color-accent-emerald)',
    },
    {
      id: 'pace',
      label: '平均配速',
      value: kpi.averagePace,
      unit: `/${DIST_UNIT}`,
      sub: kpi.averageHeartRate
        ? `平均心率 ${kpi.averageHeartRate} bpm`
        : '暂无心率记录',
      accentColor: 'var(--color-accent-pace)',
    },
    {
      id: 'longest',
      label: '最长单次',
      value: kpi.longestDistance.toFixed(2),
      unit: DIST_UNIT,
      sub: kpi.longestRun
        ? `${kpi.longestRun.start_date_local.slice(0, 10)} · 点击定位`
        : '暂无记录',
      accentColor: 'var(--color-accent-amber)',
      onClick: kpi.longestRun
        ? () => locateActivity([kpi.longestRun!.run_id])
        : undefined,
    },
    {
      id: 'streak',
      label: '最长连跑',
      value: String(kpi.maxStreak),
      unit: '天',
      sub: kpi.averageHeartRate
        ? `心率均值 ${kpi.averageHeartRate} bpm`
        : '持续保持节奏',
      accentColor: 'var(--color-accent-hr)',
    },
  ];

  return (
    <section
      aria-label="核心跑步指标概览"
      className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4"
    >
      {cards.map((card) => {
        const clickable = Boolean(card.onClick);
        return (
          <div
            key={card.id}
            onClick={card.onClick}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onKeyDown={
              clickable
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      card.onClick?.();
                    }
                  }
                : undefined
            }
            className={`dashboard-card group relative overflow-hidden p-4 sm:p-5 ${
              clickable
                ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[var(--color-border-strong)]'
                : ''
            }`}
          >
            <span
              className="absolute inset-x-0 top-0 h-[3px] opacity-85"
              style={{ backgroundColor: card.accentColor }}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium tracking-wide text-[var(--color-text-muted)]">
                {card.label}
              </span>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: card.accentColor }}
              />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 font-[var(--font-mono)] tabular-nums">
              <span className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-[1.75rem]">
                {card.value}
              </span>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                {card.unit}
              </span>
            </div>
            <p className="mt-1.5 truncate text-xs text-[var(--color-text-muted)]">
              {card.sub}
            </p>
          </div>
        );
      })}
    </section>
  );
};

export default DashboardKpi;
