import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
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
  type PersonalRecordItem,
} from '@/utils/runMetrics';

interface RunInsightsProps {
  runs: Activity[];
  allActivities: Activity[];
  year: string;
  onLocateRunId: (_runId: number) => void;
}

type InsightTab = 'monthly' | 'paceHr' | 'pr';

const ACCENT_MAP: Record<PersonalRecordItem['accent'], string> = {
  brand: 'var(--color-primary)',
  pace: 'var(--color-accent-pace)',
  amber: 'var(--color-accent-amber)',
  hr: 'var(--color-accent-hr)',
  emerald: 'var(--color-accent-emerald)',
};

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

  const paceHrData = useMemo(() => computePaceHrSeries(runs, 30), [runs]);

  const hasHeartRate = useMemo(
    () => paceHrData.some((p) => p.heartRate !== null),
    [paceHrData]
  );

  const prRecords = useMemo(
    () => computePersonalRecords(prScope === 'all' ? allActivities : runs),
    [allActivities, prScope, runs]
  );

  const tabs: { id: InsightTab; label: string }[] = [
    {
      id: 'monthly',
      label: year === 'Total' ? '近 12 月跑量' : `${year} 月度跑量`,
    },
    { id: 'paceHr', label: '配速与心率趋势' },
    { id: 'pr', label: '个人最佳 PR' },
  ];

  return (
    <section className="dashboard-card mt-5 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            数据洞察
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            {activeTab === 'monthly' &&
              (year === 'Total'
                ? '最近 12 个活跃月份的跑量分布'
                : `${year} 年各月跑量与次数统计`)}
            {activeTab === 'paceHr' &&
              `最近 ${paceHrData.length} 次有效跑步的平均配速与心率变化`}
            {activeTab === 'pr' &&
              '点击带定位标识的纪录可在地图高亮回放该次路线'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[var(--color-surface-elevated)] p-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'pr' && (
            <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPrScope('all')}
                className={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors ${
                  prScope === 'all'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)]'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                历史全部
              </button>
              <button
                type="button"
                onClick={() => setPrScope('current')}
                className={`cursor-pointer rounded-md px-2 py-1 font-medium transition-colors ${
                  prScope === 'current'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)]'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                当前视图
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'monthly' && (
        <div className="h-[230px] w-full">
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                  unit={DIST_UNIT === 'km' ? '' : ''}
                />
                <Tooltip
                  cursor={{
                    fill: 'var(--color-surface-elevated)',
                    opacity: 0.6,
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: '12px',
                    color: 'var(--color-text-primary)',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  formatter={(value, _name, props) => {
                    const count =
                      (props?.payload as { count?: number } | undefined)
                        ?.count ?? 0;
                    return [`${value} ${DIST_UNIT} (${count} 次)`, '跑量'];
                  }}
                />
                <Bar
                  dataKey="distance"
                  fill="var(--color-primary)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
              暂无月度跑量数据
            </div>
          )}
        </div>
      )}

      {activeTab === 'paceHr' && (
        <div className="h-[230px] w-full">
          {paceHrData.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={paceHrData}
                margin={{
                  top: 10,
                  right: hasHeartRate ? 8 : 16,
                  left: -12,
                  bottom: 0,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="dateLabel"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                />
                <YAxis
                  yAxisId="pace"
                  reversed
                  domain={['auto', 'auto']}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatPaceMinutes(Number(v))}
                  tick={{ fill: 'var(--color-accent-pace)', fontSize: 11 }}
                />
                {hasHeartRate && (
                  <YAxis
                    yAxisId="hr"
                    orientation="right"
                    domain={['auto', 'auto']}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--color-accent-hr)', fontSize: 11 }}
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: '12px',
                    color: 'var(--color-text-primary)',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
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
                        '平均配速',
                      ];
                    }
                    return [`${value} bpm`, '平均心率'];
                  }}
                />
                <Line
                  yAxisId="pace"
                  type="monotone"
                  dataKey="paceMinutes"
                  stroke="var(--color-accent-pace)"
                  strokeWidth={2.2}
                  dot={{ r: 2.5, fill: 'var(--color-accent-pace)' }}
                  activeDot={{ r: 5 }}
                />
                {hasHeartRate && (
                  <Line
                    yAxisId="hr"
                    type="monotone"
                    dataKey="heartRate"
                    stroke="var(--color-accent-hr)"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                    dot={false}
                    activeDot={{ r: 4 }}
                    connectNulls
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
              当前视图有效跑步记录不足，无法绘制趋势图
            </div>
          )}
        </div>
      )}

      {activeTab === 'pr' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {prRecords.map((item) => {
            const clickable = item.runId !== undefined;
            const accent = ACCENT_MAP[item.accent];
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
                className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 transition-all ${
                  clickable
                    ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)]'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--color-text-muted)]">
                    {item.label}
                  </span>
                  {clickable && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                      style={{
                        color: accent,
                        backgroundColor: 'var(--color-surface)',
                      }}
                    >
                      定位
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1 font-[var(--font-mono)] tabular-nums">
                  <span className="text-xl font-bold" style={{ color: accent }}>
                    {item.value}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {item.unit}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-[var(--color-text-muted)]">
                  {item.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default RunInsights;
