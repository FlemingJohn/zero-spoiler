import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import * as esbuild from 'esbuild';

const isWatchMode = process.argv.includes('--watch');
const OUTPUT_FOLDER = 'dist';
const ICON_SIZES = [16, 32, 48, 128];

const sharedOptions = {
  bundle: true,
  target: 'chrome120',
  sourcemap: isWatchMode ? 'inline' : false,
  minify: !isWatchMode,
  logLevel: 'info',
};

const buildSteps = [
  {
    ...sharedOptions,
    entryPoints: ['src/background/index.ts'],
    outfile: OUTPUT_FOLDER + '/background.js',
    format: 'esm',
  },
  {
    ...sharedOptions,
    entryPoints: ['src/content/index.ts'],
    outfile: OUTPUT_FOLDER + '/content.js',
    format: 'iife',
    loader: { '.css': 'text' },
  },
  {
    ...sharedOptions,
    entryPoints: ['src/popup/popup.ts'],
    outfile: OUTPUT_FOLDER + '/popup/popup.js',
    format: 'iife',
  },
  {
    ...sharedOptions,
    entryPoints: ['src/popup/popup.css'],
    outfile: OUTPUT_FOLDER + '/popup/popup.css',
    external: ['../fonts/*'],
  },
];

function copyStaticFiles() {
  mkdirSync(OUTPUT_FOLDER + '/popup', { recursive: true });
  mkdirSync(OUTPUT_FOLDER + '/fonts', { recursive: true });
  mkdirSync(OUTPUT_FOLDER + '/icons', { recursive: true });

  copyFileSync('manifest.json', OUTPUT_FOLDER + '/manifest.json');
  copyFileSync('src/popup/popup.html', OUTPUT_FOLDER + '/popup/popup.html');
  copyFileSync('src/content/page-guard.css', OUTPUT_FOLDER + '/content.css');

  copyFileSync('node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2', OUTPUT_FOLDER + '/fonts/Geist-Variable.woff2');
  copyFileSync('node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2', OUTPUT_FOLDER + '/fonts/GeistMono-Variable.woff2');
  copyFileSync('node_modules/geist/LICENSE.txt', OUTPUT_FOLDER + '/fonts/LICENSE.txt');

  const iconsAreMissing = ICON_SIZES.some((size) => !existsSync('assets/icons/icon-' + size + '.png'));
  if (iconsAreMissing) {
    execSync('node scripts/export-icons.mjs', { stdio: 'inherit' });
  }
  for (const size of ICON_SIZES) {
    copyFileSync('assets/icons/icon-' + size + '.png', OUTPUT_FOLDER + '/icons/icon-' + size + '.png');
  }
}

rmSync(OUTPUT_FOLDER, { recursive: true, force: true });
copyStaticFiles();

if (isWatchMode) {
  for (const options of buildSteps) {
    const context = await esbuild.context(options);
    await context.watch();
  }
  console.log('Watching for changes. Reload the extension in chrome://extensions after each change.');
} else {
  for (const options of buildSteps) {
    await esbuild.build(options);
  }
  console.log('Built into ' + OUTPUT_FOLDER + '/. Load it in chrome://extensions with "Load unpacked".');
}
