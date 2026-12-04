import type { Post } from '../../domain/entities/post';

export interface FoundPost {
  post: Post;
  mediaBoxes: HTMLElement[];
  textBox: HTMLElement | null;
}

export abstract class SiteAdapter {
  abstract siteName: string;
  abstract postSelector: string;

  abstract readPost(postElement: Element): FoundPost | null;

  findPostElements(root: Element | Document): Element[] {
    const postElements: Element[] = [];
    if (root instanceof Element && root.matches(this.postSelector)) {
      postElements.push(root);
    }
    root.querySelectorAll(this.postSelector).forEach((element) => postElements.push(element));
    return postElements;
  }

  findPostElementContaining(node: Node): Element | null {
    let element: Element | null = null;
    if (node instanceof Element) {
      element = node;
    } else {
      element = node.parentElement;
    }
    if (!element) {
      return null;
    }
    return element.closest(this.postSelector);
  }
}
