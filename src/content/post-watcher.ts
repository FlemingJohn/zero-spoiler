import { LOOKAHEAD_PIXELS } from '../shared/constants';
import type { SiteAdapter } from './adapters/site-adapter';

export interface PostWatcherEvents {
  onPostElement: (postElement: Element) => void;
  onPostNearScreen: (postElement: Element, distanceBelowScreen: number) => void;
  onElementsRemoved: () => void;
}

export class PostWatcher {
  siteAdapter: SiteAdapter;
  events: PostWatcherEvents;
  mutationObserver: MutationObserver;
  nearScreenObserver: IntersectionObserver;

  constructor(siteAdapter: SiteAdapter, events: PostWatcherEvents) {
    this.siteAdapter = siteAdapter;
    this.events = events;
    this.mutationObserver = new MutationObserver((records) => this.handleMutations(records));
    this.nearScreenObserver = new IntersectionObserver((entries) => this.handleNearScreen(entries), {
      rootMargin: LOOKAHEAD_PIXELS + 'px 0px ' + LOOKAHEAD_PIXELS + 'px 0px',
    });
  }

  start(): void {
    this.mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
    this.scanWholePage();
  }

  scanWholePage(): void {
    for (const postElement of this.siteAdapter.findPostElements(document)) {
      this.events.onPostElement(postElement);
    }
  }

  watchDistance(postElement: Element): void {
    this.nearScreenObserver.observe(postElement);
  }

  handleMutations(records: MutationRecord[]): void {
    const changedPosts = new Set<Element>();
    let somethingWasRemoved = false;

    for (const record of records) {
      if (record.removedNodes.length > 0) {
        somethingWasRemoved = true;
      }
      record.addedNodes.forEach((addedNode) => {
        if (addedNode instanceof Element) {
          for (const postElement of this.siteAdapter.findPostElements(addedNode)) {
            changedPosts.add(postElement);
          }
        }
        const containingPost = this.siteAdapter.findPostElementContaining(addedNode);
        if (containingPost) {
          changedPosts.add(containingPost);
        }
      });
    }

    for (const postElement of changedPosts) {
      this.events.onPostElement(postElement);
    }
    if (somethingWasRemoved) {
      this.events.onElementsRemoved();
    }
  }

  handleNearScreen(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue;
      }
      this.nearScreenObserver.unobserve(entry.target);
      const distanceBelowScreen = Math.max(0, Math.round(entry.boundingClientRect.top - window.innerHeight));
      this.events.onPostNearScreen(entry.target, distanceBelowScreen);
    }
  }
}
