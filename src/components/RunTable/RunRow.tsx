import { lazy, Suspense, type MouseEvent } from 'react';
import {
  formatPace,
  titleForRun,
  formatRunTime,
  Activity,
} from '@/utils/utils';
import FieldNote, { getRunFeedback } from '@/components/FieldNote';
import { SHOW_ELEVATION_GAIN } from '@/utils/const';
import { M_TO_DIST, M_TO_ELEV } from '@/utils/utils';
import styles from './style.module.css';

const RoutePreview = lazy(() => import('@/components/RoutePreview'));

interface IRunRowProperties {
  run: Activity;
  isExpanded: boolean;
  onToggle: () => void;
  onLocate: () => void;
}

const RunRow = ({ run, isExpanded, onToggle, onLocate }: IRunRowProperties) => {
  const distance = (run.distance / M_TO_DIST).toFixed(2);
  const paceParts = run.average_speed ? formatPace(run.average_speed) : '--';
  const heartRate = run.average_heartrate;
  const runTime = formatRunTime(run.moving_time);
  const feedback = getRunFeedback(run.run_id);
  const title = titleForRun(run);
  const detailsId = `run-details-${run.run_id}`;

  const toggleDetails = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggle();
  };

  return (
    <>
      <tr
        className={`${styles.runRow} ${isExpanded ? styles.selected : ''}`}
        onClick={onToggle}
      >
        <td className={styles.runTitleCell}>
          <div className={styles.rowTitle}>
            <button
              type="button"
              lang={/\p{Script=Han}/u.test(title) ? 'zh-CN' : undefined}
              className={styles.titleButton}
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? detailsId : undefined}
              onClick={toggleDetails}
            >
              {title}
            </button>
            {feedback && (
              <button
                type="button"
                className={styles.noteMarker}
                aria-expanded={isExpanded}
                aria-controls={isExpanded ? detailsId : undefined}
                onClick={toggleDetails}
              >
                {feedback.note?.trim() ? 'NOTE' : 'EFFORT'}
              </button>
            )}
          </div>
        </td>
        <td className={styles.distanceCell}>{distance}</td>
        {SHOW_ELEVATION_GAIN && (
          <td>{((run.elevation_gain ?? 0) * M_TO_ELEV).toFixed(1)}</td>
        )}
        <td className={styles.paceCell}>{paceParts}</td>
        <td className={styles.hrCell}>
          {heartRate ? heartRate.toFixed(0) : '--'}
        </td>
        <td>{runTime}</td>
        <td className={styles.runDate}>{run.start_date_local}</td>
      </tr>
      {isExpanded && (
        <tr id={detailsId}>
          <td
            className={styles.detailsCell}
            colSpan={SHOW_ELEVATION_GAIN ? 7 : 6}
          >
            <div className={styles.details}>
              <div className="w-full max-w-[250px]">
                <Suspense fallback={<span>Loading route…</span>}>
                  <RoutePreview activities={[run]} />
                </Suspense>
                {run.summary_polyline && (
                  <button
                    type="button"
                    className={styles.mapButton}
                    onClick={onLocate}
                  >
                    View on map <span aria-hidden="true">↗</span>
                  </button>
                )}
              </div>
              {feedback && <FieldNote {...feedback} />}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default RunRow;
