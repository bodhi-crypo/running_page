import YearStat from '@/components/YearStat';
import {
  CHINESE_LOCATION_INFO_MESSAGE_FIRST,
  CHINESE_LOCATION_INFO_MESSAGE_SECOND,
} from '@/utils/const';
import CitiesStat from './CitiesStat';
import LocationSummary from './LocationSummary';
import PeriodStat from './PeriodStat';

interface ILocationStatProps {
  changeYear: (_year: string) => void;
  changeCity: (_city: string) => void;
  changeTitle: (_title: string) => void;
}

const LocationStat = ({
  changeYear,
  changeCity,
  changeTitle,
}: ILocationStatProps) => (
  <div className="flex w-full flex-col gap-3.5">
    <div className="dashboard-card p-4 sm:p-5">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
        <span className="text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
          足迹与城市
        </span>
      </div>
      <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
        {CHINESE_LOCATION_INFO_MESSAGE_FIRST}。
        <br />
        {CHINESE_LOCATION_INFO_MESSAGE_SECOND}。
      </p>
    </div>

    <div className="dashboard-card p-4 sm:p-5">
      <LocationSummary />
      <CitiesStat onClick={changeCity} />
      <PeriodStat onClick={changeTitle} />
    </div>

    <YearStat year="Total" onClick={changeYear} />
  </div>
);

export default LocationStat;
