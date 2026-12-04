import { spawnSync } from 'node:child_process';

const projectFolder = process.cwd().replace(/^[a-z]:/, (driveLetter) => driveLetter.toUpperCase());
const extraArguments = process.argv.slice(2);

const result = spawnSync('npx', ['vitest', 'run', ...extraArguments], {
  cwd: projectFolder,
  stdio: 'inherit',
  shell: true,
});

process.exit(result.status ?? 1);
