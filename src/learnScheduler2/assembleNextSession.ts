import { LearningState, TaskDescription, TimedResult } from '../model';

interface AssembleNextSessionProps<TD extends TaskDescription> {
  count: number;
  timestamp: number;
  idTaskDescriptionMapping: Record<string, TD>;
  results: TimedResult[];
}

export const assembleNextSession = <TD extends TaskDescription>({
  count,
  timestamp,
  idTaskDescriptionMapping,
  results,
}: AssembleNextSessionProps<TD>): TD[] => {
  const { correctness, id, timestamp: t, wasConfusedWith } = results[0];

  const tds = Object.values(idTaskDescriptionMapping);

  tds[0];
  throw 'not implemented';
};

export interface TaskDescriptionWithStatistics extends TaskDescription {
  mastery: number;
  learningState: LearningState;
}
