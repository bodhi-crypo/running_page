import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';

// only support China for now
const LocationSummary = () => {
  const { years, countries, provinces, cities } = useActivities();
  return (
    <div className="cursor-pointer">
      <section>
        <Stat value={years.length} description="Years on record" />
        <Stat value={countries.length} description="Countries" />
        <Stat value={provinces.length} description="Provinces" />
        <Stat value={Object.keys(cities).length} description="Cities" />
      </section>
      <hr />
    </div>
  );
};

export default LocationSummary;
