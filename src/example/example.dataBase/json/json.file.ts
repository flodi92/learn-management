import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { SaveData } from '../../../model';

// Results are kept in insertion order, like the rowid order of the sqlite table.
export function readResults(path: string): SaveData {
  const content = readFileSync(path, 'utf-8');
  return content.trim() === '' ? [] : JSON.parse(content);
}

export function writeResults(path: string, results: SaveData): void {
  const temporaryPath = `${path}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify(results, null, 2));
  renameSync(temporaryPath, path);
}
