import { flatten, groupBy, uniq } from 'lodash';
import { TaskDescription, TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { convertToMap } from './learnScheduler.utils';
import { prioritize } from './prioritize';
import { TaskDescriptionWithStatistics } from './learnScheduler.model';
import { taskDescriptions } from '../example/example.tasks/regExp/regExp.tasks/regExp.taskDescriptions';

interface AssembleNextSessionProps<TD extends TaskDescription> {
  count: number;
  timestamp: number;
  taskDescriptions: TD[];
  results: TimedResult[];
}

const getIdAndParentIds = (
  id: string,
  taskDescriptions: Record<string, TaskDescription>,
): string[] => {
  const getIdAndParentIds = (
    id: string,
    taskDescriptions: Record<string, TaskDescription>,
  ): string[] => {
    const taskDescription = taskDescriptions[id] as TaskDescription | undefined;
    return taskDescription === undefined
      ? []
      : [
          taskDescription.id,
          ...flatten(
            (taskDescription.parents ?? []).map((parentId) =>
              getIdAndParentIds(parentId, taskDescriptions),
            ),
          ),
        ];
  };
  return uniq(getIdAndParentIds(id, taskDescriptions));
};

const getResultsOfTaskDescriptions = (
  results: TimedResult[],
  taskDescriptions: TaskDescription[],
) => {
  const groupedResults = groupBy(results, (result) => result.id);
  const taskDescriptionMap = convertToMap(taskDescriptions);

  const getRelevantResults = (taskDescription: TaskDescription) => {
    const relevantIds = getIdAndParentIds(
      taskDescription.id,
      taskDescriptionMap,
    );

    return flatten(relevantIds.map((id) => groupedResults[id]));
  };

  return Object.fromEntries(
    Object.keys(groupedResults).map((id) => [
      id,
      getRelevantResults(taskDescriptionMap[id]),
    ]),
  );
};

export const assembleNextSession = <TD extends TaskDescription>({
  count,
  timestamp,
  taskDescriptions,
  results,
}: AssembleNextSessionProps<TD>): TD[] => {
  const resultsOfTaskDescriptions = getResultsOfTaskDescriptions(
    results,
    taskDescriptions,
  );

  const taskDescriptionWithIds = convertToMap(taskDescriptions);

  const statistics: TaskDescriptionWithStatistics[] = taskDescriptions.map(
    (description) => {
      const resultsOfId = resultsOfTaskDescriptions[description.id] ?? [];
      return {
        ...description,
        ...computeStatisticsFromResults(resultsOfId, timestamp),
      };
    },
  );

  return prioritize(statistics, count).map(
    ({ id }) => taskDescriptionWithIds[id],
  );
};
