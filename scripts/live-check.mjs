import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import * as esbuild from 'esbuild';

const OUTPUT_FILE = 'node_modules/.cache/zero-spoiler/live-check.mjs';
mkdirSync('node_modules/.cache/zero-spoiler', { recursive: true });

await esbuild.build({
  entryPoints: ['tests/live/live-check.ts'],
  outfile: OUTPUT_FILE,
  bundle: true,
  platform: 'node',
  format: 'esm',
  logLevel: 'warning',
});

const result = spawnSync('node', [OUTPUT_FILE, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
