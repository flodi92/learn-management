import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { TaskDescription } from '../model';
import { millisecondsPerDay } from '../utils.constants';
import { predictLearnedTimestamps } from './predictLearnedTimestamps';
import { difference } from 'lodash';

// prioritize breaks ties randomly, which would make the snapshots unstable
vi.mock('lodash', async (importOriginal) => {
  const { default: lodash } = await importOriginal<{
    default: typeof import('lodash');
  }>();
  return { ...lodash, random: (lower: number) => lower };
});

const snapshotsDir = fileURLToPath(new URL('./snapshots/', import.meta.url));
const startTimestamp = Date.UTC(2027, 0, 1);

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

type SnapshotData = { id: string; daysIn: number }[];

const toTaskDescription = ({
  id,
  parents,
  confusedWith,
  equalTo,
  subjects,
  categories,
  relevance,
  complexity,
  scale,
  isIntroduction,
}: TaskDescription): TaskDescription => ({
  id,
  parents,
  confusedWith,
  equalTo,
  subjects,
  categories,
  relevance,
  complexity,
  scale,
  isIntroduction,
});

const computeSnapshotData = (taskDescriptions: TaskDescription[]) => {
  const prediction = predictLearnedTimestamps(
    taskDescriptions,
    [],
    startTimestamp,
  );

  const learnedInDays = Object.entries(prediction.learnedTimestamps)
    .map(([id, timestamp]) => ({
      id,
      daysIn: (timestamp - startTimestamp) / millisecondsPerDay,
    }))
    .sort((a, b) => a.daysIn - b.daysIn);

  const uids = Object.fromEntries(
    taskDescriptions.map((description, idx) => [description.id, idx]),
  );

  const sessions = Object.fromEntries(
    Object.entries(prediction.sessions)
      .map(
        ([timestamp, descriptions]) =>
          [
            (Number(timestamp) - startTimestamp) / millisecondsPerDay,
            descriptions.map(
              (d) =>
                `_${uids[d.id]} ${d.id} ${d.learningState} ${Math.round(d.mastery * 100)}% ${d.halfTimeDays.toFixed(1)}d ${d.numberOfRepetitions ?? 0}x`,
            ),
          ] as const,
      )
      .sort((a, b) => a[0] - b[0]),
    // .slice(0, 10), // keep this to save tokens
  );

  return {
    learnedTimestamps: [
      ...learnedInDays,
      ...difference(
        taskDescriptions.map((item) => item.id),
        learnedInDays.map((item) => item.id),
      ).map((id) => ({ id, daysIn: undefined })),
    ],
    sessions,
  };
};

describe('predictLearnedTimestamps snapshots', () => {
  it.each(cases)(
    '$inputFile -> $snapshotFile',
    ({ inputPath, snapshotPath }) => {
      const updateSnapshots = process.env.UPDATE_SNAPSHOTS === '1';

      const raw = fs.readFileSync(inputPath, 'utf8');
      const data = JSON.parse(raw) as TaskDescription[];
      const actual = computeSnapshotData(data.map(toTaskDescription));

      const snapshotExists = fs.existsSync(snapshotPath);

      if (!snapshotExists || updateSnapshots) {
        fs.writeFileSync(snapshotPath, `${JSON.stringify(actual, null, 2)}\n`);
      }

      const expected = JSON.parse(
        fs.readFileSync(snapshotPath, 'utf8'),
      ) as SnapshotData;

      expect(actual).toEqual(expected);
    },
    120_000,
  );
});
