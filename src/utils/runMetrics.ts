import {
  Activity,
  DIST_UNIT,
  M_TO_DIST,
  convertMovingTime2Sec,
  formatPace,
  isRunningActivity,
} from '@/utils/utils';

const DAY_MS = 86_400_000;

const parseLocalDateUtcMs = (startDateLocal?: string): number | null => {
  if (!startDateLocal || startDateLocal.length < 10) return null;
  const year = Number(startDateLocal.slice(0, 4));
  const month = Number(startDateLocal.slice(5, 7));
  const day = Number(startDateLocal.slice(8, 10));
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
};

export const computeMaxStreak = (
  runs: Activity[]
): { maxStreak: number; endRun: Activity | null } => {
  const byDate = new Map<number, Activity>();
  for (const run of runs) {
    const dayMs = parseLocalDateUtcMs(run.start_date_local);
    if (dayMs === null) continue;
    byDate.set(dayMs, run);
  }

  const sortedDays = Array.from(byDate.keys()).sort((a, b) => a - b);
  let maxStreak = 0;
  let currentStreak = 0;
  let prevDay: number | null = null;
  let endRun: Activity | null = null;

  for (const dayMs of sortedDays) {
    if (prevDay !== null && dayMs - prevDay === DAY_MS) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    prevDay = dayMs;

    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
      endRun = byDate.get(dayMs) ?? null;
    }
  }

  return { maxStreak, endRun };
};

export interface KpiSummary {
  totalDistance: number;
  runCount: number;
  avgDistance: number;
  totalHours: number;
  averagePace: string;
  averageHeartRate: number | null;
  longestRun: Activity | null;
  longestDistance: number;
  maxStreak: number;
}

export interface MonthlyPoint {
  label: string;
  distance: number;
  count: number;
}

export interface PaceHrPoint {
  runId: number;
  name: string;
  dateLabel: string;
  fullDate: string;
  distance: number;
  paceMinutes: number;
  paceFormatted: string;
  heartRate: number | null;
}

export interface PersonalRecordItem {
  id: string;
  label: string;
  value: string;
  unit: string;
  subtitle: string;
  accent: 'brand' | 'pace' | 'amber' | 'hr' | 'emerald';
  runId?: number;
}

export const computeKpiSummary = (runs: Activity[]): KpiSummary => {
  const runningRuns = runs.filter(isRunningActivity);
  let totalMeters = 0;
  let totalSeconds = 0;
  let totalMetersForPace = 0;
  let totalSecondsForPace = 0;
  let hrSum = 0;
  let hrCount = 0;
  let longestRun: Activity | null = null;

  for (const run of runningRuns) {
    const dist = run.distance || 0;
    totalMeters += dist;
    totalSeconds += convertMovingTime2Sec(run.moving_time);

    if (run.average_speed && run.average_speed > 0 && dist > 0) {
      totalMetersForPace += dist;
      totalSecondsForPace += dist / run.average_speed;
    }

    if (run.average_heartrate && run.average_heartrate > 0) {
      hrSum += run.average_heartrate;
      hrCount += 1;
    }

    if (!longestRun || dist > (longestRun.distance || 0)) {
      longestRun = run;
    }
  }

  const { maxStreak } = computeMaxStreak(runningRuns);
  const totalDistance = totalMeters / M_TO_DIST;
  const runCount = runningRuns.length;
  const avgDistance = runCount > 0 ? totalDistance / runCount : 0;
  const avgSpeed =
    totalSecondsForPace > 0 ? totalMetersForPace / totalSecondsForPace : 0;

  return {
    totalDistance,
    runCount,
    avgDistance,
    totalHours: totalSeconds / 3600,
    averagePace: avgSpeed > 0 ? formatPace(avgSpeed) : '--',
    averageHeartRate: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
    longestRun,
    longestDistance: longestRun ? (longestRun.distance || 0) / M_TO_DIST : 0,
    maxStreak,
  };
};

export const computeMonthlySeries = (
  runs: Activity[],
  year: string
): MonthlyPoint[] => {
  const runningRuns = runs.filter(isRunningActivity);
  if (year !== 'Total') {
    const months: MonthlyPoint[] = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ].map((label) => ({
      label,
      distance: 0,
      count: 0,
    }));

    for (const run of runningRuns) {
      const monthStr = run.start_date_local?.slice(5, 7);
      const monthIdx = Number(monthStr) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        months[monthIdx].distance += (run.distance || 0) / M_TO_DIST;
        months[monthIdx].count += 1;
      }
    }

    return months.map((m) => ({
      ...m,
      distance: Number(m.distance.toFixed(1)),
    }));
  }

  // Total view: aggregate by YYYY-MM and show the most recent 12 active months
  const byMonth = new Map<string, { distance: number; count: number }>();
  for (const run of runningRuns) {
    const key = run.start_date_local?.slice(0, 7);
    if (!key) continue;
    const prev = byMonth.get(key) || { distance: 0, count: 0 };
    prev.distance += (run.distance || 0) / M_TO_DIST;
    prev.count += 1;
    byMonth.set(key, prev);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([key, val]) => ({
      label: key.slice(2), // YY-MM
      distance: Number(val.distance.toFixed(1)),
      count: val.count,
    }));
};

export const computePaceHrSeries = (
  runs: Activity[],
  limit = 30
): PaceHrPoint[] => {
  const valid = runs
    .filter(
      (r) =>
        isRunningActivity(r) &&
        r.distance >= 500 &&
        r.average_speed &&
        r.average_speed > 0.5 &&
        r.start_date_local
    )
    .slice()
    .sort((a, b) => a.start_date_local.localeCompare(b.start_date_local))
    .slice(-limit);

  return valid.map((run) => {
    // speed is m/s; pace in minutes per DIST_UNIT
    const paceMinutes = M_TO_DIST / run.average_speed / 60;
    return {
      runId: run.run_id,
      name: run.name,
      dateLabel: run.start_date_local.slice(5, 10),
      fullDate: run.start_date_local.slice(0, 10),
      distance: Number((run.distance / M_TO_DIST).toFixed(2)),
      paceMinutes: Number(paceMinutes.toFixed(2)),
      paceFormatted: formatPace(run.average_speed),
      heartRate:
        run.average_heartrate && run.average_heartrate > 0
          ? Math.round(run.average_heartrate)
          : null,
    };
  });
};

export const computePersonalRecords = (
  activities: Activity[]
): PersonalRecordItem[] => {
  const runningActivities = activities.filter(isRunningActivity);
  if (!runningActivities.length) return [];

  let longestRun: Activity | null = null;
  let fastestRun: Activity | null = null;
  let best5kRun: Activity | null = null;
  let best10kRun: Activity | null = null;

  const monthlyTotals = new Map<string, { distance: number; count: number }>();

  for (const run of runningActivities) {
    const dist = run.distance || 0;
    const speed = run.average_speed || 0;

    if (!longestRun || dist > (longestRun.distance || 0)) {
      longestRun = run;
    }

    // Filter out tiny noisy segments (< 1km) for fastest pace
    if (dist >= 1000 && speed > 0) {
      if (!fastestRun || speed > (fastestRun.average_speed || 0)) {
        fastestRun = run;
      }
    }

    if (dist >= 5000 && speed > 0) {
      if (!best5kRun || speed > (best5kRun.average_speed || 0)) {
        best5kRun = run;
      }
    }

    if (dist >= 10000 && speed > 0) {
      if (!best10kRun || speed > (best10kRun.average_speed || 0)) {
        best10kRun = run;
      }
    }

    const ym = run.start_date_local?.slice(0, 7);
    if (ym) {
      const prev = monthlyTotals.get(ym) || { distance: 0, count: 0 };
      prev.distance += dist / M_TO_DIST;
      prev.count += 1;
      monthlyTotals.set(ym, prev);
    }
  }

  const { maxStreak, endRun: longestStreakRun } =
    computeMaxStreak(runningActivities);

  let bestMonthKey = '';
  let bestMonthDist = 0;
  let bestMonthCount = 0;
  for (const [ym, val] of monthlyTotals.entries()) {
    if (val.distance > bestMonthDist) {
      bestMonthDist = val.distance;
      bestMonthKey = ym;
      bestMonthCount = val.count;
    }
  }

  const records: PersonalRecordItem[] = [];

  if (longestRun) {
    records.push({
      id: 'longest',
      label: 'Longest Run',
      value: (longestRun.distance / M_TO_DIST).toFixed(2),
      unit: DIST_UNIT,
      subtitle: longestRun.start_date_local.slice(0, 10),
      accent: 'brand',
      runId: longestRun.run_id,
    });
  }

  if (fastestRun) {
    records.push({
      id: 'fastest',
      label: 'Fastest Pace (1K+)',
      value: formatPace(fastestRun.average_speed),
      unit: `/${DIST_UNIT}`,
      subtitle: `${(fastestRun.distance / M_TO_DIST).toFixed(1)} ${DIST_UNIT} · ${fastestRun.start_date_local.slice(0, 10)}`,
      accent: 'pace',
      runId: fastestRun.run_id,
    });
  }

  if (best5kRun) {
    records.push({
      id: 'best5k',
      label: 'Fastest Pace (5K+)',
      value: formatPace(best5kRun.average_speed),
      unit: `/${DIST_UNIT}`,
      subtitle: `${(best5kRun.distance / M_TO_DIST).toFixed(1)} ${DIST_UNIT} · ${best5kRun.start_date_local.slice(0, 10)}`,
      accent: 'emerald',
      runId: best5kRun.run_id,
    });
  }

  if (best10kRun) {
    records.push({
      id: 'best10k',
      label: 'Fastest Pace (10K+)',
      value: formatPace(best10kRun.average_speed),
      unit: `/${DIST_UNIT}`,
      subtitle: `${(best10kRun.distance / M_TO_DIST).toFixed(1)} ${DIST_UNIT} · ${best10kRun.start_date_local.slice(0, 10)}`,
      accent: 'amber',
      runId: best10kRun.run_id,
    });
  }

  if (bestMonthKey) {
    records.push({
      id: 'bestMonth',
      label: 'Highest Monthly Distance',
      value: bestMonthDist.toFixed(1),
      unit: DIST_UNIT,
      subtitle: `${bestMonthKey} · ${bestMonthCount} ${bestMonthCount === 1 ? 'run' : 'runs'}`,
      accent: 'hr',
    });
  }

  if (longestStreakRun && maxStreak > 0) {
    records.push({
      id: 'streak',
      label: 'Longest Streak',
      value: String(maxStreak),
      unit: maxStreak === 1 ? 'day' : 'days',
      subtitle: longestStreakRun.start_date_local.slice(0, 10),
      accent: 'amber',
      runId: longestStreakRun.run_id,
    });
  }

  return records;
};
