import { createSvgElement } from './icon';

let gradientCounter = 0;

export function createMediaSkeleton(): SVGElement {
  const skeleton = createSkeletonBase('0 0 160 90');
  const shine = skeleton.shineFill;
  skeleton.svg.append(
    createSvgElement('rect', { x: 1, y: 1, width: 158, height: 88, rx: 6, fill: 'none', stroke: shine, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }),
    createSvgElement('rect', { x: 64, y: 28, width: 32, height: 22, rx: 3, fill: shine }),
    createSvgElement('rect', { x: 44, y: 60, width: 72, height: 5, rx: 2.5, fill: shine }),
  );
  return skeleton.svg;
}

export function createTextSkeleton(lineCount: number): SVGElement {
  const height = lineCount * 16 - 4;
  const skeleton = createSkeletonBase('0 0 400 ' + height);
  const lineWidths = [372, 340, 290, 360, 210];
  for (let lineIndex = 0; lineIndex < lineCount; lineIndex++) {
    let width = lineWidths[lineIndex % lineWidths.length] ?? 300;
    const isLastLine = lineIndex === lineCount - 1;
    if (isLastLine) {
      width = Math.min(width, 220);
    }
    skeleton.svg.append(createSvgElement('rect', { x: 0, y: lineIndex * 16, width, height: 10, rx: 5, fill: skeleton.shineFill }));
  }
  skeleton.svg.setAttribute('style', 'height:' + Math.max(20, lineCount * 16) + 'px');
  return skeleton.svg;
}

export function createStatSkeleton(): SVGElement {
  const skeleton = createSkeletonBase('0 0 90 44');
  skeleton.svg.append(
    createSvgElement('rect', { x: 0, y: 2, width: 40, height: 18, rx: 4, fill: skeleton.shineFill }),
    createSvgElement('rect', { x: 0, y: 30, width: 72, height: 10, rx: 4, fill: skeleton.shineFill }),
  );
  return skeleton.svg;
}

function createSkeletonBase(viewBox: string): { svg: SVGElement; shineFill: string } {
  gradientCounter = gradientCounter + 1;
  const gradientId = 'skeleton-shine-' + gradientCounter;

  const svg = createSvgElement('svg', { viewBox, preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'skeleton' });
  const gradient = createSvgElement('linearGradient', { id: gradientId, x1: 0, x2: 1, y1: 0, y2: 0 });
  gradient.append(
    createSvgElement('stop', { offset: 0, 'stop-color': '#1A1A1D' }),
    createSvgElement('stop', { offset: 0.5, 'stop-color': '#2C2C31' }),
    createSvgElement('stop', { offset: 1, 'stop-color': '#1A1A1D' }),
  );

  const userWantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!userWantsLessMotion) {
    gradient.append(
      createSvgElement('animateTransform', {
        attributeName: 'gradientTransform',
        type: 'translate',
        from: '-1 0',
        to: '1 0',
        dur: '1.4s',
        repeatCount: 'indefinite',
      }),
    );
  }

  const definitions = createSvgElement('defs');
  definitions.append(gradient);
  svg.append(definitions);
  return { svg, shineFill: 'url(#' + gradientId + ')' };
}
