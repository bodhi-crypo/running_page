import {
  formatPace,
  titleForRun,
  formatRunTime,
  Activity,
  RunIds,
} from '@/utils/utils';
import FieldNote, { getRunFeedback } from '@/components/FieldNote';
import { SHOW_ELEVATION_GAIN } from '@/utils/const';
import { M_TO_DIST, M_TO_ELEV } from '@/utils/utils';
import styles from './style.module.css';

interface IRunRowProperties {
  elementIndex: number;
  locateActivity: (_runIds: RunIds) => void;
  run: Activity;
  runIndex: number;
  setRunIndex: (_ndex: number) => void;
}

const RunRow = ({
  elementIndex,
  locateActivity,
  run,
  runIndex,
  setRunIndex,
}: IRunRowProperties) => {
  const distance = (run.distance / M_TO_DIST).toFixed(2);
  const paceParts = run.average_speed ? formatPace(run.average_speed) : '--';
  const heartRate = run.average_heartrate;
  const runTime = formatRunTime(run.moving_time);
  const isSelected = runIndex === elementIndex;
  const feedback = getRunFeedback(run.run_id);
  const fieldNoteId = `field-note-${run.run_id}`;

  const handleClick = () => {
    if (isSelected) {
      setRunIndex(-1);
      locateActivity([]);
      return;
    }
    setRunIndex(elementIndex);
    locateActivity([run.run_id]);
  };

  return (
    <>
      <tr
        className={`${styles.runRow} ${isSelected ? styles.selected : ''}`}
        onClick={handleClick}
      >
        <td className={styles.runTitleCell}>
          {feedback ? (
            <div className={styles.titleWithFeedback}>
              <span>{titleForRun(run)}</span>
              <button
                type="button"
                className={styles.noteMarker}
                aria-expanded={isSelected}
                aria-controls={isSelected ? fieldNoteId : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  handleClick();
                }}
              >
                {feedback.note?.trim() ? 'NOTE' : 'EFFORT'}
              </button>
            </div>
          ) : (
            titleForRun(run)
          )}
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
      {isSelected && feedback && (
        <tr id={fieldNoteId}>
          <td className={styles.noteCell} colSpan={SHOW_ELEVATION_GAIN ? 7 : 6}>
            <FieldNote {...feedback} />
          </td>
        </tr>
      )}
    </>
  );
};

export default RunRow;
