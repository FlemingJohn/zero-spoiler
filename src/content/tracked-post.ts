import type { Post } from '../domain/entities/post';
import type { VerdictData } from '../domain/entities/verdict';
import type { FilterResult } from '../domain/services/local-filter';
import type { OverlayView } from './overlay-view';

export interface TrackedPost {
  element: Element;
  post: Post;
  filterResult: FilterResult;
  mediaBoxes: HTMLElement[];
  textBox: HTMLElement | null;
  overlays: Map<HTMLElement, OverlayView>;
  checkRequested: boolean;
  verdict: VerdictData | null;
}
