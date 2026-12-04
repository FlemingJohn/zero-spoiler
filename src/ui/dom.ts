export interface ElementOptions {
  className?: string;
  text?: string;
  attributes?: Record<string, string>;
  onClick?: (event: Event) => void;
}

export function createElement<TagName extends keyof HTMLElementTagNameMap>(
  tagName: TagName,
  options: ElementOptions = {},
  children: Array<Node | string> = [],
): HTMLElementTagNameMap[TagName] {
  const element = document.createElement(tagName);
  if (options.className) {
    element.className = options.className;
  }
  if (options.text !== undefined) {
    element.textContent = options.text;
  }
  if (options.attributes) {
    for (const attributeName of Object.keys(options.attributes)) {
      element.setAttribute(attributeName, options.attributes[attributeName] ?? '');
    }
  }
  if (options.onClick) {
    element.addEventListener('click', options.onClick);
  }
  for (const child of children) {
    element.append(child);
  }
  return element;
}

export function findElement<ElementType extends HTMLElement>(root: ParentNode, selector: string): ElementType {
  const element = root.querySelector<ElementType>(selector);
  if (!element) {
    throw new Error('Missing element: ' + selector);
  }
  return element;
}

export function replayAnimation(element: HTMLElement, className: string): void {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}
