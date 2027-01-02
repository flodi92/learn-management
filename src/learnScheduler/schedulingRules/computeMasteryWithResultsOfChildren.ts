import { flatten, groupBy } from 'lodash';
import { TaskDescription } from '../../model';
import { isNotUndefined } from '../../utils';
import { SchedulingRule } from '../learnScheduler.model';
import { getIdAndChildrenIds } from '../learnScheduler.utils/getIdAndChildrenIds';

export const computeMasteryWithResultsOfChildren: SchedulingRule = {
  id: 'computeMasteryWithResultsOfChildren',
  selectResults: (results, taskDescriptionsMap) => {
    const groupedResults = groupBy(results, (result) => result.id);

    return groupedResults;
    // const getRelevantResults = (taskDescription: TaskDescription) => {
    //   const relevantIds = getIdAndChildrenIds(
    //     taskDescription.id,
    //     taskDescriptionsMap,
    //   );

    //   return flatten(
    //     relevantIds.map((id) => groupedResults[id]).filter(isNotUndefined),
    //   );
    // };

    // return Object.fromEntries(
    //   Object.keys(groupedResults).map((id) => [
    //     id,
    //     getRelevantResults(taskDescriptionsMap[id]),
    //   ]),
    // );
  },
};
