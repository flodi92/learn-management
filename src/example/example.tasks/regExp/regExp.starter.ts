import { Starter } from '../../../starter';
import { ConsoleOverview } from '../../example.overview/console.overview';
import { RegExpTaskPresenter } from './regExp.taskPresenter/regExp.taskPresenter';
import { SQLiteDataBase } from '../../example.dataBase/sqlite/sqlite.dataBase';
import { SQLiteDevelopment } from '../../example.dataBase/sqlite/sqlite.development';
import { taskDescriptions } from './regExp.tasks/regExp.taskDescriptions';
import { RegExpTaskDescription } from './regExp.tasks/regExp.model';

export class RegExpStarter extends Starter<RegExpTaskDescription> {
  constructor(isDevelopment: boolean = true) {
    let getLabelFromId!: (id: string) => string;
    const database = new SQLiteDataBase();

    super(
      new RegExpTaskPresenter(taskDescriptions),
      taskDescriptions,
      database,
      new ConsoleOverview((id) => getLabelFromId(id)),
      isDevelopment ? new SQLiteDevelopment(database.path) : undefined,
    );

    getLabelFromId = this.getLabelFromId.bind(this);
  }

  private getLabelFromId(id: string): string {
    const taskDescription = super.idTaskDescriptionMapping[id];
    return `${taskDescription.isIntroduction ? taskDescription.id : taskDescription.expression}`;
  }
}
