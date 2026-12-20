import { Starter } from '../../../starter';
import { JSONDataBase } from '../../example.dataBase/json/json.dataBase';
import { ConsoleOverview } from '../../example.overview/console.overview';
import { RegExpTaskPresenter } from './regExp.taskPresenter/regExp.taskPresenter';
import { RegExpTaskDescription } from './regExp.tasks/regExp.model';
import { taskDescriptions } from './regExp.tasks/regExp.taskDescriptions';

export class RegExpStarter extends Starter<RegExpTaskDescription> {
  constructor(path: string) {
    let getLabelFromId!: (id: string) => string;
    const database = new JSONDataBase(path);

    super(
      new RegExpTaskPresenter(taskDescriptions),
      taskDescriptions,
      database,
      new ConsoleOverview((id) => getLabelFromId(id)),
      database,
    );

    getLabelFromId = this.getLabelFromId.bind(this);
  }

  private getLabelFromId(id: string): string {
    const taskDescription = super.idTaskDescriptionMapping[id];
    return `${taskDescription.isIntroduction ? taskDescription.id : taskDescription.expression}`;
  }
}
