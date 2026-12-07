import { useMemo } from 'react';
import YearStat from '@/components/YearStat';
import useActivities from '@/hooks/useActivities';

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

  return (
    <div className="w-full">
      <div className="mb-4 flex items-end justify-between border-b-2 border-[var(--color-border-strong)] pb-3">
        <div>
          <div className="editorial-kicker text-[var(--color-primary)]">
            CHRONOLOGY
          </div>
          <h2 className="editorial-section-title mt-1 text-[var(--color-text-primary)]">
            Annual Index
          </h2>
        </div>
        <span className="editorial-mono text-[11px] tracking-[0.1em] text-[var(--color-text-muted)] uppercase">
          {years.length} YEARS
        </span>
      </div>

      <div className="flex flex-col">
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
