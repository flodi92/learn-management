import { TaskDescription, TimedResult } from '../../model';
import { OverviewRecursiveUndeterminedStatistics } from './overview.computeStatistics.model';
import { TaskDescriptionStatisticsTuples } from './overview.computeStatistics.model';
import {
  ComputeAggregatedStatistics,
  ComputeTaskDescriptionStatistics,
  GetGroups,
  GroupTypeOrTaskDescription,
} from './overview.computeStatistics.model';

interface StatisticsComputationProps<
  TD extends TaskDescription,
  GroupType extends string,
  TaskDescriptionStatistics extends object,
  AggregatedStatistics extends object,
> {
  taskDescriptionStatisticsTuples: TaskDescriptionStatisticsTuples<
    TD,
    TaskDescriptionStatistics
  >;
  groupTypes: GroupType[];
  optionalGroupTypes: GroupType[];
  getGroups: GetGroups<TD, TaskDescriptionStatistics, GroupType>;
  computeAggregatedStatistics: ComputeAggregatedStatistics<
    TaskDescriptionStatistics,
    AggregatedStatistics
  >;
  getSelectedIds: () => string[];
  getGroupSelection: (
    parentGroups: readonly (readonly [GroupType, string | number])[],
  ) => boolean | undefined;
  parentGroups: [GroupType, string | number][];
}

class StatisticsComputation<
  TD extends TaskDescription,
  GroupType extends string,
  TaskDescriptionStatistics extends object,
  AggregatedStatistics extends object,
> implements OverviewRecursiveUndeterminedStatistics<
  TaskDescriptionStatistics | AggregatedStatistics,
  GroupTypeOrTaskDescription<GroupType>
> {
  constructor(
    private props: StatisticsComputationProps<
      TD,
      GroupType,
      TaskDescriptionStatistics,
      AggregatedStatistics
    >,
  ) {}

  public get defaultGroupType(): GroupTypeOrTaskDescription<GroupType> {
    return this.props.groupTypes.length
      ? this.props.groupTypes[0]
      : 'taskDescription';
  }

  public get statistics(): AggregatedStatistics {
    return this.props.computeAggregatedStatistics(
      this.props.taskDescriptionStatisticsTuples.map(
        ([id, taskDescription, progressItem]) => progressItem,
      ),
      this.props.getSelectedIds(),
      this.props.getGroupSelection(this.props.parentGroups),
    );
  }

  public get possibleGroupTypes(): GroupTypeOrTaskDescription<GroupType>[] {
    return [
      ...this.props.groupTypes,
      ...this.props.optionalGroupTypes,
      'taskDescription',
    ];
  }

  public get parentGroups() {
    return this.props.parentGroups;
  }

  private cachedChildren = new Map<
    GroupTypeOrTaskDescription<GroupType>,
    Record<
      string | number,
      OverviewRecursiveUndeterminedStatistics<
        TaskDescriptionStatistics | AggregatedStatistics,
        GroupTypeOrTaskDescription<GroupType>
      >
    >
  >();

  // The groups of a group type can depend on the selection, so the cache is only valid for the selection it was filled with.
  private cachedSelectionKey?: string;

  public getChildren(
    groupType: GroupTypeOrTaskDescription<GroupType>,
  ): Record<
    string | number,
    OverviewRecursiveUndeterminedStatistics<
      TaskDescriptionStatistics | AggregatedStatistics,
      GroupTypeOrTaskDescription<GroupType>
    >
  > {
    const selectionKey = JSON.stringify(
      [...this.props.getSelectedIds()].sort(),
    );
    if (selectionKey !== this.cachedSelectionKey) {
      this.cachedChildren.clear();
      this.cachedSelectionKey = selectionKey;
    }
    let children = this.cachedChildren.get(groupType);
    if (!children) {
      children = this.computeChildren(groupType);
      this.cachedChildren.set(groupType, children);
    }
    return children;
  }

  private computeChildren(groupType = this.defaultGroupType) {
    const { taskDescriptionStatisticsTuples } = this.props;

    if (groupType === 'taskDescription') {
      return Object.fromEntries(
        taskDescriptionStatisticsTuples.map(
          ([id, taskDescription, progressItem]) =>
            [
              id,
              {
                groupType: 'taskDescription',
                statistics: progressItem,
                getChildren: () => undefined,
              },
            ] as const,
        ),
      );
    }

    if (!this.possibleGroupTypes.includes(groupType)) {
      throw new Error(`Unknown group type "${groupType}"`);
    }
    const childrensGroupTypes = this.props.groupTypes.filter(
      (type) => type !== groupType,
    );
    const childrensOptionalGroupTypes = this.props.optionalGroupTypes.filter(
      (type) => type !== groupType,
    );

    const selectedIds = this.props.getSelectedIds();
    const groupedTuples = taskDescriptionStatisticsTuples.reduce(
      (acc, tuple) => {
        const [id, taskDescription, progressItem] = tuple;
        const groups = this.props.getGroups(
          groupType,
          taskDescription,
          progressItem,
          selectedIds,
        );

        groups.forEach((group) => {
          if (!acc[group]) acc[group] = [];

          acc[group].push(tuple);
        });
        return acc;
      },
      {} as Record<
        string | number,
        TaskDescriptionStatisticsTuples<TD, TaskDescriptionStatistics>
      >,
    );

    return Object.fromEntries(
      Object.entries(groupedTuples).map(([group, tuples]) => [
        group,
        new StatisticsComputation<
          TD,
          GroupType,
          TaskDescriptionStatistics,
          AggregatedStatistics
        >({
          taskDescriptionStatisticsTuples: tuples,
          groupTypes: childrensGroupTypes,
          optionalGroupTypes: childrensOptionalGroupTypes,
          getGroups: this.props.getGroups,
          computeAggregatedStatistics: this.props.computeAggregatedStatistics,
          getSelectedIds: this.props.getSelectedIds,
          getGroupSelection: this.props.getGroupSelection,
          parentGroups: [...this.props.parentGroups, [groupType, group]],
        }),
      ]),
    );
  }

  public getChildrenIds(
    path: [GroupTypeOrTaskDescription<GroupType>, string | number][],
  ): string[] {
    if (path.length === 0) {
      return this.props.taskDescriptionStatisticsTuples.map(([id]) => id);
    }

    const [[groupType, group], ...restPath] = path;

    if (groupType === 'taskDescription') {
      if (restPath.length > 0) {
        throw new Error('A taskDescription has no children');
      }
      return [String(group)];
    }

    const child = this.getChildren(groupType)[group];

    if (child === undefined) {
      throw new Error(`No child "${group}" for group type "${groupType}"`);
    }

    return child.getChildrenIds!(restPath);
  }
}

class GlobalStatisticsComputation<
  TD extends TaskDescription,
  GroupType extends string,
  TaskDescriptionStatistics extends object,
  AggregatedStatistics extends object,
  GlobalStatistics extends object,
> extends StatisticsComputation<
  TD,
  GroupType,
  TaskDescriptionStatistics,
  AggregatedStatistics
> {
  constructor(
    private propsWithGlobal: StatisticsComputationProps<
      TD,
      GroupType,
      TaskDescriptionStatistics,
      AggregatedStatistics
    > & { getGlobalStatistics: () => GlobalStatistics },
  ) {
    super(propsWithGlobal);
  }

  private cachedGlobalSelectionKey?: string;
  private cachedGlobalStatistics?: GlobalStatistics;

  get statistics() {
    const selectionKey = JSON.stringify(
      [...this.propsWithGlobal.getSelectedIds()].sort(),
    );
    if (selectionKey !== this.cachedGlobalSelectionKey) {
      this.cachedGlobalSelectionKey = selectionKey;
      this.cachedGlobalStatistics = this.propsWithGlobal.getGlobalStatistics();
    }

    return {
      ...super.statistics,
      globalStatistics: this.cachedGlobalStatistics,
    };
  }
}

export const computeStatistics = <
  TD extends TaskDescription,
  GroupType extends string,
  TaskDescriptionStatistics extends object,
  AggregatedStatistics extends object,
  GlobalStatistics extends object = object,
>(
  idTaskDescriptionMapping: Record<string, TD>,
  results: TimedResult[],
  timestamp: number,
  getLabelFromId: (id: string) => string,
  groupTypes: GroupType[],
  optionalGroupTypes: GroupType[],
  getGroups: GetGroups<TD, TaskDescriptionStatistics, GroupType>,
  computeTaskDescriptionsStatistics: ComputeTaskDescriptionStatistics<
    TD,
    TaskDescriptionStatistics
  >,
  computeAggregatedStatistics: ComputeAggregatedStatistics<
    TaskDescriptionStatistics,
    AggregatedStatistics
  >,
  getSelectedIds: () => string[],
  getGroupSelection: (
    parentGroups: readonly (readonly [GroupType, string | number])[],
  ) => boolean | undefined,
  getGlobalStatistics: () => GlobalStatistics,
): OverviewRecursiveUndeterminedStatistics<
  TaskDescriptionStatistics | AggregatedStatistics,
  GroupTypeOrTaskDescription<GroupType>
> => {
  const taskDescriptionStatisticsTuples = computeTaskDescriptionsStatistics(
    idTaskDescriptionMapping,
    results,
    timestamp,
    getLabelFromId,
  );

  return new GlobalStatisticsComputation<
    TD,
    GroupType,
    TaskDescriptionStatistics,
    AggregatedStatistics,
    GlobalStatistics
  >({
    taskDescriptionStatisticsTuples,
    groupTypes,
    optionalGroupTypes,
    getGroups,
    computeAggregatedStatistics,
    getSelectedIds,
    getGroupSelection,
    parentGroups: [],
    getGlobalStatistics,
  });
};
