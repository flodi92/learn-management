import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { RegExpStarter } from '../regExp.json.starter';

const snapshotsDir = fileURLToPath(
  new URL('../../../../learnScheduler/snapshots/', import.meta.url),
);

const maxIndex = fs
  .readdirSync(snapshotsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .map((name) => /^data(\d+)\.json$/u.exec(name)?.[1])
  .filter((match): match is string => Boolean(match))
  .map((match) => Number(match))
  .filter((n) => Number.isSafeInteger(n))
  .reduce((acc, n) => Math.max(acc, n), 0);

const nextIndex = maxIndex + 1;
const dataPath = path.join(snapshotsDir, `data${nextIndex}.json`);

console.log(`Starting JSON RegExp session with: ${dataPath}`);

const main = new RegExpStarter(dataPath);
main.start();
