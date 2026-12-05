import { useMemo } from 'react';
import YearStat from '@/components/YearStat';
import useActivities from '@/hooks/useActivities';
import { INFO_MESSAGE } from '@/utils/const';

const YearsStat = ({
  year,
  onClick,
}: {
  year: string;
  onClick: (_year: string) => void;
}) => {
  const { years } = useActivities();

  const yearsArrayUpdate = useMemo(() => {
    let updatedYears = years.slice();
    updatedYears.push('Total');
    updatedYears = updatedYears.filter((x) => x !== year);
    updatedYears.unshift(year);
    return updatedYears;
  }, [years, year]);

  const infoMessage = useMemo(() => {
    return INFO_MESSAGE(years.length, year);
  }, [years.length, year]);

  return (
    <div className="flex w-full flex-col gap-3.5">
      <div className="dashboard-card p-4 sm:p-5">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
          <span className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
            年度概览
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
          {infoMessage}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {yearsArrayUpdate.map((yearItem) => (
          <YearStat
            key={yearItem}
            year={yearItem}
            isActive={yearItem === year}
            onClick={onClick}
          />
        ))}
      </div>
    </div>
  );
};

export default YearsStat;
