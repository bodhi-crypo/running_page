import YearStat from '@/components/YearStat';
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
  <div className="w-full">
    <div className="mb-4 border-b-2 border-[var(--color-border-strong)] pb-3">
      <div className="editorial-kicker text-[var(--color-primary)]">
        GEOGRAPHY
      </div>
      <h2 className="editorial-section-title mt-1 text-[var(--color-text-primary)]">
        Footprint Atlas
      </h2>
    </div>

    <div className="pb-4">
      <LocationSummary />
      <CitiesStat onClick={changeCity} />
      <PeriodStat onClick={changeTitle} />
    </div>

    <YearStat year="Total" onClick={changeYear} />
  </div>
);

export default LocationStat;
