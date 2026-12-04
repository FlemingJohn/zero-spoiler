import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const ICON_SIZES = [16, 32, 48, 128];
const sourceSvg = readFileSync('assets/icons/icon.svg', 'utf8');

for (const size of ICON_SIZES) {
  const renderer = new Resvg(sourceSvg, { fitTo: { mode: 'width', value: size } });
  const pngData = renderer.render().asPng();
  writeFileSync('assets/icons/icon-' + size + '.png', pngData);
  console.log('wrote assets/icons/icon-' + size + '.png');
}
