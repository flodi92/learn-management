import { existsSync } from 'node:fs';
import { SaveData, SaveDataBase } from '../../../model';
import { readResults, writeResults } from './json.file';

export class JSONDataBase implements SaveDataBase {
  constructor(public readonly path: string) {
    if (!existsSync(path)) {
      writeResults(path, []);
    }
  }

  loadSaveData(): SaveData {
    return readResults(this.path).sort((a, b) => a.timestamp - b.timestamp);
  }

  saveData(saveData: SaveData): void {
    writeResults(this.path, saveData);
  }

  close(): void {}
}
