import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  DataWithGroupedResults,
  SnapshotData,
} from './learnScheduler.model';
import { getMasteryAndHalftime } from './getMasteryAndHalftime';

const snapshotsDir = fileURLToPath(new URL('./snapshots/', import.meta.url));

const inputFiles = fs
  .readdirSync(snapshotsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .filter((name) => name.endsWith('.json'))
  .filter((name) => !name.endsWith('.snapshot.json'))
  .sort();

const cases = inputFiles.map((inputFile) => {
  const baseName = inputFile.replace(/\.json$/u, '');
  return {
    inputFile,
    inputPath: path.join(snapshotsDir, inputFile),
    snapshotFile: `${baseName}.snapshot.json`,
    snapshotPath: path.join(snapshotsDir, `${baseName}.snapshot.json`),
  };
});

const computeSnapshotData = (data: DataWithGroupedResults): SnapshotData => {
  const groupedResults = data.groupedResults;
  const ids = Object.keys(groupedResults).sort();

  return ids.reduce<SnapshotData>((acc, id) => {
    const results = groupedResults[id] ?? [];
    const sortedByDaysBeforeAsc = [...results].sort(
      (a, b) => a.daysBefore - b.daysBefore,
    );

    if (sortedByDaysBeforeAsc.length === 0) {
      return acc;
    }

    const { mastery, halfTimeDays } = getMasteryAndHalftime(
      sortedByDaysBeforeAsc.map(({ daysBefore, correctness }) => ({
        beforeDays: daysBefore,
        correctness,
      })),
    );

    acc[id] = {
      mastery: Number(mastery.toFixed(2)),
      halfTimeDays: Number(halfTimeDays.toFixed(5)),
      results: sortedByDaysBeforeAsc,
    };

    return acc;
  }, {});
};

describe('getMasteryAndHalftime snapshots', () => {
  it.each(cases)(
    '$inputFile -> $snapshotFile',
    ({ inputPath, snapshotPath }) => {
      const updateSnapshots = process.env.UPDATE_SNAPSHOTS === '1';

      const raw = fs.readFileSync(inputPath, 'utf8');
      const data = JSON.parse(raw) as DataWithGroupedResults;
      const actual = computeSnapshotData(data);

      const snapshotExists = fs.existsSync(snapshotPath);

      if (!snapshotExists || updateSnapshots) {
        fs.writeFileSync(snapshotPath, `${JSON.stringify(actual, null, 2)}\n`);
      }

      const expected = JSON.parse(
        fs.readFileSync(snapshotPath, 'utf8'),
      ) as SnapshotData;

      expect(actual).toEqual(expected);
    },
  );
});
