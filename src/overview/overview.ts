import { DevelopmentActions } from '../development/development.actions';
import { TaskDescription, TimedResult } from '../model';
import {
  OverviewAggregatedStatisticsItem,
  OverviewGroupType,
  OverviewRecursiveStatistics,
} from './overview.model';
import { computeAggregatedStatistics } from './overview.utils/overview.computeAggregatedStatistics';
import { computeStatistics } from './overview.utils/overview.computeStatistics';
import { computeTaskDescriptionsStatistics } from './overview.utils/overview.computeTaskDescriptionsStatistics';
import { displaySelectableComputedStatistics } from './overview.utils/overview.displaySelectableComputedStatistics';
import { DisplayComputedStatistics } from './overview.model';
import { getOverviewGroups } from './overview.utils/overview.getOverviewGroups';
import { getSelectionKey } from './overview.utils/overview.getSelectionKey';
import { computeEvaluationValues } from '../learnScheduler/computeEvaluationValues';
import { isNotUndefined } from '../utils';

export abstract class Overview<TD extends TaskDescription> {
  public developmentActions?: DevelopmentActions;

  constructor(public getLabelFromId: (id: string) => string) {}

  abstract askForNumberOfTaskDescriptions(): Promise<number>;
  abstract showSessionFinishedView(): Promise<void>;

  public async displayStatistics(
    idTaskDescriptionMapping: Record<string, TD>,
    getResults: () => TimedResult[],
    preselectedTaskDescriptions: TD[],
  ): Promise<TD[]> {
    const selectedItems = await displaySelectableComputedStatistics(
      this.displayComputedStatistics.bind(this),
      (getSelectedIds, getGroupSelection) => {
        const timestamp = Date.now();
        const allTaskDescriptions = Object.values(idTaskDescriptionMapping);
        const results = getResults();
        const selectedTaskDescriptions = getSelectedIds()
          .map((id) => idTaskDescriptionMapping[id])
          .filter(isNotUndefined);
        const evaluationValues = computeEvaluationValues({
          scheduled: selectedTaskDescriptions,
          all: allTaskDescriptions,
          timestamp,
          results,
        });

        const statistics = computeStatistics(
          idTaskDescriptionMapping,
          results,
          timestamp,
          this.getLabelFromId,
          ['category', 'relevance', 'subject'] satisfies OverviewGroupType[],
          [
            'complexity',
            'learningState',
            'selectionState',
          ] satisfies OverviewGroupType[],
          getOverviewGroups,
          computeTaskDescriptionsStatistics,
          computeAggregatedStatistics,
          getSelectedIds,
          (parentGroups) => getGroupSelection()[getSelectionKey(parentGroups)],
        );

        return {
          get statistics() {
            const rootStatistics =
              statistics.statistics as OverviewAggregatedStatisticsItem;
            return {
              ...rootStatistics,
              globalStatistics: evaluationValues,
            };
          },
          get defaultGroupType() {
            return statistics.defaultGroupType;
          },
          get parentGroups() {
            return statistics.parentGroups;
          },
          get possibleGroupTypes() {
            return statistics.possibleGroupTypes;
          },
          getChildren: statistics.getChildren.bind(statistics),
          getChildrenIds: statistics.getChildrenIds?.bind(statistics),
        } satisfies OverviewRecursiveStatistics;
      },
      preselectedTaskDescriptions.map(({ id }) => id),
      this.developmentActions,
    );

    return selectedItems.map((id) => idTaskDescriptionMapping[id]);
  }

  protected abstract displayComputedStatistics(
    ...args: Parameters<DisplayComputedStatistics>
  ): ReturnType<DisplayComputedStatistics>;
}
