import { stdin, stdout } from 'node:process';
import readline from 'node:readline';
import { createInterface } from 'node:readline/promises';
import { TimedResult } from '../../../model';
import { OverviewDevelopment } from '../../../overview/overview.development.model';
import {
  OverviewRecursiveStatistics,
  OverviewSelectionPath,
  OverviewStatistics,
  OverviewTaskDescriptionSelection,
} from '../../../overview/overview.model';
import { ConsoleDisplayStatistics } from '../console.displayStatistics/console.displayStatistics';
import {
  Focus,
  StatisticsColorer,
  StatisticsDetailsFormatter,
  StatisticsFormatter,
  StatisticsPath,
  StatisticsSorter,
} from '../console.displayStatistics/console.displayStatistics.model';
import {
  getNode,
  pathId,
} from '../console.displayStatistics/console.displayStatistics.utils';
import { isOverviewTaskDescriptionStatisticsItem } from '../console.displayStatisticsItem.utils/console.formatStatistics';
import {
  developmentHelpLines,
  developmentInputLabel,
  developmentInputPrefix,
} from './console.development.constants';
import { ConsoleDevelopmentInput } from './console.development.model';
import { developmentParseInput } from './console.development.utils';
import { developmentShiftAllDatesBackView } from './console.developmentShiftAllDatesBackView';

export class ConsoleDevelopmentDisplayStatistics extends ConsoleDisplayStatistics<OverviewStatistics> {
  private input = '';

  constructor(
    formatStatistics: StatisticsFormatter<OverviewStatistics>,
    formatStatisticsDetails: StatisticsDetailsFormatter<OverviewStatistics>,
    getStatisticsColor: StatisticsColorer<OverviewStatistics>,
    sortChildren: StatisticsSorter<OverviewStatistics>,
    toggleSelection: (path: OverviewSelectionPath) => void,
    taskDescriptionSelection:
      (() => OverviewTaskDescriptionSelection) | undefined,
    private readonly development: OverviewDevelopment,
  ) {
    super(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      toggleSelection,
      taskDescriptionSelection,
    );
  }

  protected developmentGetHelpLines() {
    return [...developmentHelpLines, `${developmentInputLabel}${this.input}`];
  }

  protected onKeypress(str: string | undefined, key?: readline.Key) {
    if (!this.handleKeypress(str, key)) super.onKeypress(str, key);
  }

  private handleKeypress(str: string | undefined, key?: readline.Key) {
    if (this.input === '') {
      if (key?.ctrl || key?.meta || str !== developmentInputPrefix) {
        return false;
      }
      this.type(str);
      return true;
    }

    if (key?.name === 'escape' || key?.name === 'return') {
      this.input = '';
      this.render();
      return true;
    }
    if (key?.name === 'backspace') {
      this.input = this.input.slice(0, -1);
      this.render();
      return true;
    }
    if (
      str === undefined ||
      key?.ctrl ||
      key?.meta ||
      str.length !== 1 ||
      str <= ' '
    ) {
      this.input = '';
      return false;
    }

    this.type(str);
    return true;
  }

  private type(character: string) {
    this.input += character;
    const parsedInput = developmentParseInput(this.input);
    if (parsedInput === 'incomplete') {
      this.render();
      return;
    }

    this.input = '';
    if (parsedInput === 'invalid') {
      this.render();
      return;
    }
    this.execute(parsedInput);
  }

  private execute(input: ConsoleDevelopmentInput) {
    if (input.type === 'shiftAllDatesBack') {
      void this.shiftAllDatesBack();
      return;
    }
    if (input.type === 'shiftAllDatesBackBy') {
      this.development.actions.shiftAllDatesBack(input.timespanMilliseconds);
      this.reload();
      return;
    }

    const path = this.focus?.path;
    const result = this.getFocusedResult();
    if (path && !result && input.type === 'insertResult') {
      const taskDescriptionId = this.getFocusedTaskDescriptionId();
      if (taskDescriptionId !== undefined) {
        const insertedResult =
          this.development.actions.insertResultNow(taskDescriptionId);
        this.reload(path, insertedResult);
        return;
      }
    }
    if (!path || !result) {
      this.render();
      return;
    }

    const changedResult = this.development.actions.executeResultCommand(
      result,
      input,
    );
    this.reload(path, changedResult);
  }

  private async shiftAllDatesBack() {
    this.stopListening();
    const readline = createInterface({ input: stdin, output: stdout });
    try {
      await developmentShiftAllDatesBackView(
        readline,
        this.development.actions,
      );
    } finally {
      readline.close();
    }
    this.reload();
    this.listen();
  }

  private reload(path?: StatisticsPath, focusedResult?: TimedResult) {
    this.root = this.development.reloadStatistics();
    const focus =
      path &&
      focusedResult &&
      this.root &&
      this.findResultFocus(this.root, path, focusedResult);
    if (focus) {
      this.focus = focus;
      this.expand(focus.path);
    }
    this.update();
  }

  private expand(path: StatisticsPath) {
    path.forEach(([groupType], index) => {
      this.groupTypes.set(pathId(path.slice(0, index)), groupType);
      this.expanded.add(pathId(path.slice(0, index + 1)));
    });
  }

  private getFocusedTaskDescriptionId() {
    const { focus, root } = this;
    if (!focus || focus.isHeading || focus.detailIndex !== undefined) {
      return undefined;
    }

    const statistics = root && getNode(root, focus.path)?.statistics;
    return statistics && isOverviewTaskDescriptionStatisticsItem(statistics)
      ? statistics.id
      : undefined;
  }

  private getFocusedResult() {
    const { focus, root } = this;
    if (!focus || focus.detailIndex === undefined || !root) return undefined;

    const statistics = getNode(root, focus.path)?.statistics;
    return statistics && isOverviewTaskDescriptionStatisticsItem(statistics)
      ? statistics.examinations[focus.detailIndex]?.developmentResult
      : undefined;
  }

  private findResultFocus(
    node: OverviewRecursiveStatistics,
    template: StatisticsPath,
    result: TimedResult,
    found: StatisticsPath = [],
  ): Focus | undefined {
    const [next, ...rest] = template;
    if (!next) {
      const { statistics } = node;
      const detailIndex = isOverviewTaskDescriptionStatisticsItem(statistics)
        ? statistics.examinations.findIndex(
            ({ developmentResult }) =>
              developmentResult?.id === result.id &&
              developmentResult.timestamp === result.timestamp,
          )
        : -1;
      return detailIndex < 0
        ? undefined
        : { path: found, isHeading: false, detailIndex };
    }

    const [groupType, key] = next;
    const children = node.getChildren(groupType) ?? {};
    const keys =
      groupType === 'taskDescription'
        ? [String(key)]
        : [
            String(key),
            ...Object.keys(children).filter(
              (childKey) => childKey !== String(key),
            ),
          ];
    for (const childKey of keys) {
      const child = children[childKey];
      const focus =
        child &&
        this.findResultFocus(child, rest, result, [
          ...found,
          [groupType, childKey],
        ]);
      if (focus) return focus;
    }
    return undefined;
  }
}

export const consoleDevelopmentDisplayStatistics = async (
  statistics: OverviewRecursiveStatistics,
  formatStatistics: StatisticsFormatter<OverviewStatistics>,
  formatStatisticsDetails: StatisticsDetailsFormatter<OverviewStatistics>,
  getStatisticsColor: StatisticsColorer<OverviewStatistics>,
  sortChildren: StatisticsSorter<OverviewStatistics>,
  toggleSelection: (path: OverviewSelectionPath) => void,
  taskDescriptionSelection:
    (() => OverviewTaskDescriptionSelection) | undefined,
  development: OverviewDevelopment,
) => {
  await new ConsoleDevelopmentDisplayStatistics(
    formatStatistics,
    formatStatisticsDetails,
    getStatisticsColor,
    sortChildren,
    toggleSelection,
    taskDescriptionSelection,
    development,
  ).display(statistics);
};
