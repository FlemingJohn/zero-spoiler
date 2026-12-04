import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const IMAGES_FOLDER = 'docs/images';
const FONT_FOLDER = 'node_modules/geist/dist/fonts/geist-sans';
const FONT_FILES = ['Geist-Regular.ttf', 'Geist-Medium.ttf', 'Geist-SemiBold.ttf', 'Geist-Bold.ttf'].map(
  (fileName) => FONT_FOLDER + '/' + fileName,
);
const OUTPUT_WIDTH = 2560;

for (const fileName of readdirSync(IMAGES_FOLDER)) {
  if (!fileName.endsWith('.svg')) {
    continue;
  }
  const svgText = readFileSync(IMAGES_FOLDER + '/' + fileName, 'utf8');
  const renderer = new Resvg(svgText, {
    fitTo: { mode: 'width', value: OUTPUT_WIDTH },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Geist' },
  });
  const pngFileName = fileName.replace(/\.svg$/, '.png');
  writeFileSync(IMAGES_FOLDER + '/' + pngFileName, renderer.render().asPng());
  console.log('wrote ' + IMAGES_FOLDER + '/' + pngFileName);
}
