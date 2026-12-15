import { DevelopmentActions } from '../development/development.actions';
import { computeEvaluationValues } from '../learnScheduler/computeEvaluationValues';
import { TaskDescription, TimedResult } from '../model';
import { isNotUndefined } from '../utils';
import { DisplayComputedStatistics, OverviewGroupType } from './overview.model';
import { computeAggregatedStatistics } from './overview.utils/overview.computeAggregatedStatistics';
import { computeStatistics } from './overview.utils/overview.computeStatistics';
import { computeTaskDescriptionsStatistics } from './overview.utils/overview.computeTaskDescriptionsStatistics';
import { displaySelectableComputedStatistics } from './overview.utils/overview.displaySelectableComputedStatistics';
import { getOverviewGroups } from './overview.utils/overview.getOverviewGroups';
import { getSelectionKey } from './overview.utils/overview.getSelectionKey';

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
        const results = getResults();
        const globalStatistics = this.getGlobalStatistics(
          idTaskDescriptionMapping,
          results,
          getSelectedIds,
        );

        return computeStatistics(
          idTaskDescriptionMapping,
          results,
          this.timestamp,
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
          globalStatistics,
        );
      },
      preselectedTaskDescriptions.map(({ id }) => id),
      this.developmentActions,
    );

    return selectedItems.map((id) => idTaskDescriptionMapping[id]);
  }

  private getGlobalStatistics(
    idTaskDescriptionMapping: Record<string, TD>,
    results: TimedResult[],
    getSelectedIds: () => string[],
  ) {
    const allTaskDescriptions = Object.values(idTaskDescriptionMapping);
    const selectedTaskDescriptions = getSelectedIds()
      .map((id) => idTaskDescriptionMapping[id])
      .filter(isNotUndefined);

    return computeEvaluationValues({
      scheduled: selectedTaskDescriptions,
      all: allTaskDescriptions,
      timestamp: this.timestamp,
      results,
    });
  }

  private get timestamp() {
    return Date.now();
  }

  protected abstract displayComputedStatistics(
    ...args: Parameters<DisplayComputedStatistics>
  ): ReturnType<DisplayComputedStatistics>;
}
