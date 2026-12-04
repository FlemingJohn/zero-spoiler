import { ICON_SHAPES, type IconName } from './icons';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function createIcon(iconName: IconName, size: number, extraClassName = ''): SVGElement {
  const svg = createSvgElement('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    'aria-hidden': 'true',
    class: ('icon ' + extraClassName).trim(),
  });

  for (const shape of ICON_SHAPES[iconName]) {
    const shapeElement = createSvgElement(shape.tag, shape.attributes);
    if (shape.isFillLayer) {
      shapeElement.setAttribute('fill', 'currentColor');
      shapeElement.setAttribute('opacity', '.28');
      shapeElement.setAttribute('stroke', 'none');
    }
    svg.append(shapeElement);
  }
  return svg;
}

export function createSvgElement(tagName: string, attributes: Record<string, string | number> = {}): SVGElement {
  const element = document.createElementNS(SVG_NAMESPACE, tagName) as SVGElement;
  for (const attributeName of Object.keys(attributes)) {
    element.setAttribute(attributeName, String(attributes[attributeName]));
  }
  return element;
}
