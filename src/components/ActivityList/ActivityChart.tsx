import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { DIST_UNIT } from '@/utils/utils';

interface ChartData {
  day: number;
  distance: string;
}

interface ActivityChartProps {
  data: ChartData[];
  yAxisMax: number;
  yAxisTicks: number[];
}

const ActivityChart = ({ data, yAxisMax, yAxisTicks }: ActivityChartProps) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{ top: 12, right: 8, left: -24, bottom: 2 }}>
      <CartesianGrid
        strokeDasharray="2 4"
        vertical={false}
        stroke="var(--color-border)"
      />
      <XAxis
        dataKey="day"
        axisLine={{ stroke: 'var(--color-border-strong)' }}
        tickLine={false}
        tick={{
          fill: 'var(--color-text-muted)',
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
        }}
      />
      <YAxis
        domain={[0, yAxisMax]}
        ticks={yAxisTicks}
        axisLine={false}
        tickLine={false}
        tick={{
          fill: 'var(--color-text-muted)',
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
        }}
      />
      <Tooltip
        cursor={{ fill: 'var(--color-surface-hover)', opacity: 0.6 }}
        formatter={(value) => [`${value} ${DIST_UNIT}`, 'DIST']}
        contentStyle={{
          backgroundColor: 'var(--color-background)',
          border: '1px solid var(--color-border-strong)',
          borderRadius: '0px',
          color: 'var(--color-text-primary)',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          boxShadow: 'none',
        }}
        labelStyle={{ color: 'var(--color-primary)', fontWeight: 700 }}
      />
      <Bar
        dataKey="distance"
        fill="var(--color-primary)"
        radius={[0, 0, 0, 0]}
        maxBarSize={16}
      />
    </BarChart>
  </ResponsiveContainer>
);

export default ActivityChart;
