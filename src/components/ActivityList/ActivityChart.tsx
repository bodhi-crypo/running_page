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
    <BarChart data={data} margin={{ top: 14, right: 10, left: -24, bottom: 2 }}>
      <CartesianGrid
        strokeDasharray="3 3"
        vertical={false}
        stroke="var(--color-border)"
      />
      <XAxis
        dataKey="day"
        axisLine={false}
        tickLine={false}
        tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
      />
      <YAxis
        domain={[0, yAxisMax]}
        ticks={yAxisTicks}
        axisLine={false}
        tickLine={false}
        tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
      />
      <Tooltip
        cursor={{ fill: 'var(--color-surface-hover)', opacity: 0.5 }}
        formatter={(value) => [`${value} ${DIST_UNIT}`, '距离']}
        contentStyle={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border-strong)',
          borderRadius: '10px',
          color: 'var(--color-text-primary)',
          fontSize: '12px',
          boxShadow: 'var(--shadow-card)',
        }}
        labelStyle={{ color: 'var(--color-primary)', fontWeight: 600 }}
      />
      <Bar
        dataKey="distance"
        fill="var(--color-primary)"
        radius={[4, 4, 0, 0]}
        maxBarSize={18}
      />
    </BarChart>
  </ResponsiveContainer>
);

export default ActivityChart;
