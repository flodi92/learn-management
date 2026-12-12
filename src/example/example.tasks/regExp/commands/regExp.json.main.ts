import { RegExpStarter } from '../regExp.json.starter';

// Accepts `-p <path>`, `--path <path>` or a bare `<path>`.
const args = process.argv.slice(2);
const flagIndex = args.findIndex((arg) => arg === '-p' || arg === '--path');
const path = flagIndex === -1 ? args[0] : args[flagIndex + 1];

if (!path) {
  console.error('Usage: npm run start-json -- -p <path/to/file.json>');
  process.exit(1);
}

const main = new RegExpStarter(path);
main.start();
