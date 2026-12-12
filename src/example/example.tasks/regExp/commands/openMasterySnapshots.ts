import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { RegExpStarter } from "../regExp.json.starter";

const snapshotsDir = fileURLToPath(
  new URL("../../../../learnScheduler/snapshots/", import.meta.url),
);

const parseSnapshotIndex = (): number | undefined => {
  const args = process.argv.slice(2);
  const flagIndex = args.findIndex((arg) => arg === "-i" || arg === "--index");
  const raw = flagIndex === -1 ? args[0] : args[flagIndex + 1];

  if (raw) {
    const match = /^(?:data)?(\d+)$/u.exec(raw);
    if (match?.[1]) return Number(match[1]);
  }

  // Support `npm run open-mastery-snapshots 1` (without `--`) if npm does not
  // forward positional arguments.
  const npmArgv = process.env.npm_config_argv;
  if (!npmArgv) return undefined;

  try {
    const parsed = JSON.parse(npmArgv) as {
      original?: unknown;
      cooked?: unknown;
    };
    const original = (parsed.original ?? parsed.cooked ?? []) as unknown;
    if (!Array.isArray(original)) return undefined;

    const scriptIndex = original.findIndex(
      (arg) => arg === "open-mastery-snapshots",
    );
    if (scriptIndex === -1) return undefined;

    const possibleArgs = original
      .slice(scriptIndex + 1)
      .filter((arg) => typeof arg === "string") as string[];
    const firstNonSeparator = possibleArgs.find((arg) => arg !== "--");
    if (!firstNonSeparator) return undefined;

    const match = /^(?:data)?(\d+)$/u.exec(firstNonSeparator);
    if (match?.[1]) return Number(match[1]);
  } catch {
    return undefined;
  }
};

const index = parseSnapshotIndex();
if (!Number.isSafeInteger(index) || (index ?? 0) <= 0) {
  console.error(
    "Usage: npm run open-mastery-snapshots -- <index>\n" +
      "Example: npm run open-mastery-snapshots -- 1",
  );
  process.exit(1);
}

// Note: `dataN.snapshot.json` is the expected output for tests.
// The interactive JSON session should open the corresponding input file `dataN.json`.
const dataPath = path.join(snapshotsDir, `data${index}.json`);
if (!fs.existsSync(dataPath)) {
  console.error(`Snapshot input file does not exist: ${dataPath}`);
  console.error(
    "Create it with: npm run new-mastery-snapshots (or pick an existing index)",
  );
  process.exit(1);
}

console.log(`Starting JSON RegExp session with: ${dataPath}`);

const main = new RegExpStarter(dataPath);
main.start();

