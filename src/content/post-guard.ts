import type { VerdictData } from '../domain/entities/verdict';
import { OverlayView, type BoxKind, type OverlayActions } from './overlay-view';
import type { TrackedPost } from './tracked-post';

const KIND_ATTRIBUTE = 'data-zero-spoiler-kind';
const STATE_ATTRIBUTE = 'data-zero-spoiler-state';

type BoxState = 'checking' | 'hidden' | 'failed';

export interface PostGuardActions {
  onShowAnyway: (trackedPost: TrackedPost) => void;
  onNotALeak: (trackedPost: TrackedPost) => void;
  onRetry: (trackedPost: TrackedPost) => void;
}

export class PostGuard {
  actions: PostGuardActions;

  constructor(actions: PostGuardActions) {
    this.actions = actions;
  }

  coverWhileChecking(trackedPost: TrackedPost): void {
    for (const mediaBox of trackedPost.mediaBoxes) {
      this.setBoxState(trackedPost, mediaBox, 'media', 'checking', null);
    }
    const filterResult = trackedPost.filterResult;
    const textLooksRisky = filterResult.matchStrength !== 'none' || filterResult.hasLeakWords || filterResult.hasSpoilerHints;
    if (trackedPost.textBox && textLooksRisky) {
      this.setBoxState(trackedPost, trackedPost.textBox, 'text', 'checking', null);
    }
  }

  applyVerdict(trackedPost: TrackedPost, verdict: VerdictData): void {
    trackedPost.verdict = verdict;
    if (verdict.action === 'show') {
      this.revealPost(trackedPost);
      return;
    }
    if (verdict.action === 'failed') {
      this.markCoveredBoxesAsFailed(trackedPost, verdict);
      return;
    }

    for (const mediaBox of trackedPost.mediaBoxes) {
      this.setBoxState(trackedPost, mediaBox, 'media', 'hidden', verdict);
    }
    if (trackedPost.textBox) {
      const textOnlyPost = trackedPost.mediaBoxes.length === 0;
      const textIsTheProblem = verdict.reason === 'spoiler' || verdict.reason === 'piracy_link';
      if (textOnlyPost || textIsTheProblem) {
        this.setBoxState(trackedPost, trackedPost.textBox, 'text', 'hidden', verdict);
      }
    }
  }

  markCoveredBoxesAsFailed(trackedPost: TrackedPost, verdict: VerdictData): void {
    for (const overlay of trackedPost.overlays.values()) {
      if (overlay.box.getAttribute(STATE_ATTRIBUTE) === 'checking') {
        this.setBoxState(trackedPost, overlay.box, overlay.kind, 'failed', verdict);
      }
    }
  }

  revealPost(trackedPost: TrackedPost): void {
    for (const overlay of trackedPost.overlays.values()) {
      overlay.box.setAttribute(STATE_ATTRIBUTE, 'shown');
    }
  }

  removeCovers(trackedPost: TrackedPost): void {
    for (const overlay of trackedPost.overlays.values()) {
      overlay.box.removeAttribute(STATE_ATTRIBUTE);
      overlay.box.removeAttribute(KIND_ATTRIBUTE);
      overlay.remove();
    }
    trackedPost.overlays.clear();
  }

  setBoxState(trackedPost: TrackedPost, box: HTMLElement, kind: BoxKind, state: BoxState, verdict: VerdictData | null): void {
    box.setAttribute(KIND_ATTRIBUTE, kind);
    box.setAttribute(STATE_ATTRIBUTE, state);
    if (getComputedStyle(box).position === 'static') {
      box.style.position = 'relative';
    }

    let overlay = trackedPost.overlays.get(box);
    if (!overlay) {
      overlay = new OverlayView(box, kind, this.createOverlayActions(trackedPost));
      trackedPost.overlays.set(box, overlay);
    }

    if (state === 'checking') {
      overlay.showChecking();
    } else if (state === 'hidden' && verdict) {
      overlay.showHidden(verdict);
    } else if (state === 'failed' && verdict) {
      overlay.showFailed(verdict);
    }
    pauseVideosInside(box);
  }

  createOverlayActions(trackedPost: TrackedPost): OverlayActions {
    return {
      onShowAnyway: () => this.actions.onShowAnyway(trackedPost),
      onNotALeak: () => this.actions.onNotALeak(trackedPost),
      onRetry: () => this.actions.onRetry(trackedPost),
    };
  }
}

function pauseVideosInside(box: HTMLElement): void {
  box.querySelectorAll('video').forEach((video) => {
    video.pause();
    if (!video.hasAttribute('data-zero-spoiler-paused')) {
      video.setAttribute('data-zero-spoiler-paused', '');
      video.addEventListener('play', () => {
        const state = box.getAttribute(STATE_ATTRIBUTE);
        if (state === 'checking' || state === 'hidden' || state === 'failed') {
          video.pause();
        }
      });
    }
  });
}
