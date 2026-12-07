import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Activity, DIST_UNIT } from '@/utils/utils';
import {
  computeMonthlySeries,
  computePaceHrSeries,
  computePersonalRecords,
} from '@/utils/runMetrics';

interface RunInsightsProps {
  runs: Activity[];
  allActivities: Activity[];
  year: string;
  onLocateRunId: (_runId: number) => void;
}

type InsightTab = 'monthly' | 'paceHr' | 'pr';

const formatPaceMinutes = (val: number) => {
  if (!Number.isFinite(val) || val <= 0) return '--';
  const totalSec = Math.round(val * 60);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}'${secs < 10 ? '0' : ''}${secs}"`;
};

const RunInsights = ({
  runs,
  allActivities,
  year,
  onLocateRunId,
}: RunInsightsProps) => {
  const [activeTab, setActiveTab] = useState<InsightTab>('monthly');
  const [prScope, setPrScope] = useState<'all' | 'current'>('all');

  const monthlyData = useMemo(
    () => computeMonthlySeries(runs, year),
    [runs, year]
  );

  const peakMonthlyDistance = useMemo(
    () => monthlyData.reduce((m, cur) => Math.max(m, cur.distance), 0),
    [monthlyData]
  );

  const paceHrData = useMemo(() => computePaceHrSeries(runs, 30), [runs]);

  const hasHeartRate = useMemo(
    () => paceHrData.some((p) => p.heartRate !== null),
    [paceHrData]
  );

  const prRecords = useMemo(
    () => computePersonalRecords(prScope === 'all' ? allActivities : runs),
    [allActivities, prScope, runs]
  );

  const tabs: { id: InsightTab; num: string; label: string }[] = [
    {
      id: 'monthly',
      num: '01',
      label: year === 'Total' ? '近 12 月跑量' : `${year} 月度跑量`,
    },
    { id: 'paceHr', num: '02', label: '配速与心率' },
    { id: 'pr', num: '03', label: '个人最佳 PR' },
  ];

  return (
    <section className="pb-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--color-border-strong)] pb-3">
        <div>
          <div className="editorial-kicker text-[var(--color-primary)]">
            TELEMETRY & RECORDS
          </div>
          <h2 className="editorial-section-title mt-1 text-[var(--color-text-primary)]">
            Data Insights
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`editorial-mono cursor-pointer border-b-2 pb-1 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
                    active
                      ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                      : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <span className="mr-1 opacity-60">{tab.num}/</span>
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'pr' && (
            <div className="editorial-mono inline-flex border border-[var(--color-border-strong)] text-[11px]">
              <button
                type="button"
                onClick={() => setPrScope('all')}
                className={`cursor-pointer px-2.5 py-1 font-semibold uppercase transition-colors ${
                  prScope === 'all'
                    ? 'bg-[var(--color-border-strong)] text-[var(--color-background)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                ALL-TIME
              </button>
              <button
                type="button"
                onClick={() => setPrScope('current')}
                className={`cursor-pointer px-2.5 py-1 font-semibold uppercase transition-colors ${
                  prScope === 'current'
                    ? 'bg-[var(--color-border-strong)] text-[var(--color-background)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                CURRENT
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'monthly' && (
        <div>
          <div className="editorial-mono mb-3 flex items-center justify-between text-[11px] tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
            <span>
              {year === 'Total'
                ? 'RECENT 12 ACTIVE MONTHS'
                : `${year} MONTHLY DISTANCE DISTRIBUTION`}
            </span>
            {peakMonthlyDistance > 0 && (
              <span className="text-[var(--color-primary)] tabular-nums">
                PEAK {peakMonthlyDistance.toFixed(1)} {DIST_UNIT}
              </span>
            )}
          </div>
          <div className="h-[220px] w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 8, right: 6, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="2 4"
                    vertical={false}
                    stroke="var(--color-border)"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: 'var(--color-border-strong)' }}
                    tickLine={false}
                    tick={{
                      fill: 'var(--color-text-muted)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: 'var(--color-text-muted)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <Tooltip
                    cursor={{
                      fill: 'var(--color-surface-elevated)',
                      opacity: 0.75,
                    }}
                    contentStyle={{
                      backgroundColor: 'var(--color-background)',
                      border: '1px solid var(--color-border-strong)',
                      borderRadius: '0px',
                      color: 'var(--color-text-primary)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      boxShadow: 'none',
                    }}
                    formatter={(value, _name, props) => {
                      const count =
                        (props?.payload as { count?: number } | undefined)
                          ?.count ?? 0;
                      return [`${value} ${DIST_UNIT} · ${count} RUNS`, 'VOL'];
                    }}
                  />
                  <Bar dataKey="distance" radius={[0, 0, 0, 0]} maxBarSize={34}>
                    {monthlyData.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={
                          entry.distance === peakMonthlyDistance &&
                          peakMonthlyDistance > 0
                            ? 'var(--color-primary)'
                            : 'var(--color-text-primary)'
                        }
                        fillOpacity={
                          entry.distance === peakMonthlyDistance &&
                          peakMonthlyDistance > 0
                            ? 1
                            : 0.35
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="editorial-mono flex h-full items-center justify-center text-xs text-[var(--color-text-muted)] uppercase">
                NO MONTHLY DATA
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'paceHr' && (
        <div>
          <div className="editorial-mono mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
            <span>
              LAST {paceHrData.length} VALID RUNS · PACE VS HEART RATE
            </span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-[var(--color-text-primary)]">
                <span className="inline-block h-[2px] w-4 bg-[var(--color-text-primary)]" />
                PACE
              </span>
              {hasHeartRate && (
                <span className="flex items-center gap-1.5 text-[var(--color-primary)]">
                  <span className="inline-block h-[2px] w-4 border-t-2 border-dashed border-[var(--color-primary)]" />
                  BPM
                </span>
              )}
            </div>
          </div>
          <div className="h-[220px] w-full">
            {paceHrData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={paceHrData}
                  margin={{
                    top: 8,
                    right: hasHeartRate ? 6 : 12,
                    left: -14,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="2 4"
                    vertical={false}
                    stroke="var(--color-border)"
                  />
                  <XAxis
                    dataKey="dateLabel"
                    axisLine={{ stroke: 'var(--color-border-strong)' }}
                    tickLine={false}
                    minTickGap={24}
                    tick={{
                      fill: 'var(--color-text-muted)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <YAxis
                    yAxisId="pace"
                    reversed
                    domain={['auto', 'auto']}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatPaceMinutes(Number(v))}
                    tick={{
                      fill: 'var(--color-text-primary)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  {hasHeartRate && (
                    <YAxis
                      yAxisId="hr"
                      orientation="right"
                      domain={['auto', 'auto']}
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: 'var(--color-primary)',
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)',
                      }}
                    />
                  )}
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-background)',
                      border: '1px solid var(--color-border-strong)',
                      borderRadius: '0px',
                      color: 'var(--color-text-primary)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      boxShadow: 'none',
                    }}
                    labelFormatter={(_label, payload) => {
                      const item = payload?.[0]?.payload as
                        | { fullDate?: string; distance?: number }
                        | undefined;
                      return item
                        ? `${item.fullDate} · ${item.distance} ${DIST_UNIT}`
                        : String(_label);
                    }}
                    formatter={(value, name) => {
                      if (name === 'paceMinutes') {
                        return [
                          `${formatPaceMinutes(Number(value))} /${DIST_UNIT}`,
                          'PACE',
                        ];
                      }
                      return [`${value} BPM`, 'HR'];
                    }}
                  />
                  <Line
                    yAxisId="pace"
                    type="monotone"
                    dataKey="paceMinutes"
                    stroke="var(--color-text-primary)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: 'var(--color-text-primary)' }}
                    activeDot={{ r: 4 }}
                  />
                  {hasHeartRate && (
                    <Line
                      yAxisId="hr"
                      type="monotone"
                      dataKey="heartRate"
                      stroke="var(--color-primary)"
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                      dot={false}
                      activeDot={{ r: 4 }}
                      connectNulls
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="editorial-mono flex h-full items-center justify-center text-xs text-[var(--color-text-muted)] uppercase">
                NOT ENOUGH DATA POINTS
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'pr' && (
        <div className="grid grid-cols-1 border-t border-[var(--color-border)] sm:grid-cols-2">
          {prRecords.map((item, idx) => {
            const clickable = item.runId !== undefined;
            const isLeftCol = idx % 2 === 0;
            return (
              <div
                key={item.id}
                onClick={
                  clickable ? () => onLocateRunId(item.runId!) : undefined
                }
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLocateRunId(item.runId!);
                        }
                      }
                    : undefined
                }
                className={`group flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] px-3 py-4 transition-colors ${
                  isLeftCol ? 'sm:border-r sm:pr-5' : 'sm:pl-5'
                } ${
                  clickable
                    ? 'cursor-pointer hover:bg-[var(--color-surface-elevated)]'
                    : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="editorial-mono text-[10px] font-semibold text-[var(--color-text-muted)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-[var(--color-text-primary)]">
                      {item.label}
                    </span>
                  </div>
                  <p className="editorial-mono mt-1 truncate text-[11px] text-[var(--color-text-muted)]">
                    {item.subtitle}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <div className="editorial-mono flex items-baseline justify-end gap-1 tabular-nums">
                    <span
                      className={`text-xl font-bold ${
                        idx === 0
                          ? 'text-[var(--color-primary)]'
                          : 'text-[var(--color-text-primary)]'
                      }`}
                    >
                      {item.value}
                    </span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {item.unit}
                    </span>
                  </div>
                  {clickable && (
                    <span className="editorial-mono text-[10px] tracking-wider text-[var(--color-primary)] uppercase opacity-75 group-hover:opacity-100">
                      LOCATE ↗
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default RunInsights;
