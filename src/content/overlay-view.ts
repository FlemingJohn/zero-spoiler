import { Verdict, type HideReason, type VerdictData } from '../domain/entities/verdict';
import { createElement, replayAnimation } from '../ui/dom';
import { createIcon } from '../ui/icon';
import type { IconName } from '../ui/icons';
import { createMediaSkeleton, createTextSkeleton } from '../ui/skeleton';
import themeCss from '../ui/styles/theme.css';
import iconsCss from '../ui/styles/icons.css';
import buttonsCss from '../ui/styles/buttons.css';
import chipsCss from '../ui/styles/chips.css';
import animationsCss from '../ui/styles/animations.css';
import overlayCss from './overlay.css';

const OVERLAY_STYLES = [themeCss, iconsCss, buttonsCss, chipsCss, animationsCss, overlayCss].join('\n');
const COMPACT_HEIGHT = 220;

export type BoxKind = 'media' | 'text';

export interface OverlayActions {
  onShowAnyway: () => void;
  onNotALeak: () => void;
  onRetry: () => void;
}

interface OverlayLook {
  iconName: IconName;
  severity: 'danger' | 'warning';
  title: string;
}

const REASON_LOOKS: Record<HideReason, OverlayLook> = {
  leaked_footage: { iconName: 'film-alert', severity: 'danger', title: 'Leaked footage hidden' },
  piracy_link: { iconName: 'download-alert', severity: 'danger', title: 'Download link hidden' },
  spoiler: { iconName: 'speech-alert', severity: 'warning', title: 'Spoiler hidden' },
};

const FAILED_LOOK: OverlayLook = { iconName: 'triangle-alert', severity: 'warning', title: 'Couldn’t check this post' };

export class OverlayView {
  box: HTMLElement;
  kind: BoxKind;
  actions: OverlayActions;
  host: HTMLDivElement;
  content: HTMLDivElement;

  constructor(box: HTMLElement, kind: BoxKind, actions: OverlayActions) {
    this.box = box;
    this.kind = kind;
    this.actions = actions;

    this.host = document.createElement('div');
    this.host.className = 'zero-spoiler-overlay-host';
    this.host.addEventListener('click', (event) => {
      event.stopPropagation();
      event.preventDefault();
    });

    const shadowRoot = this.host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = OVERLAY_STYLES;
    this.content = document.createElement('div');
    shadowRoot.append(style, this.content);
    box.append(this.host);
  }

  showChecking(): void {
    if (this.kind === 'media') {
      this.render('overlay overlay-media-checking', [createMediaSkeleton(), this.createCheckingChip()]);
    } else {
      this.render('overlay overlay-text', [createTextSkeleton(2), this.createCheckingChip()]);
    }
  }

  showHidden(verdictData: VerdictData): void {
    if (verdictData.reason === null) {
      throw new Error('A hidden post needs a reason.');
    }
    const verdict = new Verdict(verdictData);
    const look = REASON_LOOKS[verdictData.reason];
    const primaryButton = this.createButton(this.kind === 'media' ? 'Show anyway' : 'Reveal', true, this.actions.onShowAnyway);
    const secondaryButton = this.createButton(this.kind === 'media' ? 'Not a leak' : 'Not a spoiler', false, this.actions.onNotALeak);
    this.showMessage(look, verdict.describe(), [primaryButton, secondaryButton]);
  }

  showFailed(verdictData: VerdictData): void {
    const verdict = new Verdict(verdictData);
    const retryButton = this.createButton('Retry', true, this.actions.onRetry);
    const showButton = this.createButton('Show anyway', false, this.actions.onShowAnyway);
    this.showMessage(FAILED_LOOK, verdict.describe(), [retryButton, showButton]);
  }

  showMessage(look: OverlayLook, detail: string, buttons: HTMLButtonElement[]): void {
    if (this.kind === 'media') {
      this.renderMediaMessage(look, detail, buttons);
    } else {
      this.renderTextMessage(look, detail, buttons);
    }
    replayAnimation(this.content, 'animate-in');
  }

  renderMediaMessage(look: OverlayLook, detail: string, buttons: HTMLButtonElement[]): void {
    const badge = createElement('span', { className: 'badge pop-in color-' + look.severity }, [
      createElement('span', { className: 'badge-ring' }),
      createIcon(look.iconName, 28),
    ]);
    const title = createElement('div', { className: 'overlay-title rise-in', text: look.title });
    const chip = createElement('span', { className: 'chip chip-detail rise-in chip-' + look.severity, text: detail });
    const buttonRow = createElement('div', { className: 'overlay-actions rise-in-later' }, buttons);

    let className = 'overlay overlay-media-hidden overlay-border-' + look.severity;
    if (this.box.clientHeight > 0 && this.box.clientHeight < COMPACT_HEIGHT) {
      className += ' compact';
    }
    this.render(className, [badge, title, chip, buttonRow]);
  }

  renderTextMessage(look: OverlayLook, detail: string, buttons: HTMLButtonElement[]): void {
    const chip = createElement('span', { className: 'chip rise-in chip-' + look.severity }, [createIcon(look.iconName, 16), detail]);
    const buttonRow = createElement('div', { className: 'overlay-actions rise-in-later' }, buttons);
    const row = createElement('div', { className: 'overlay-row' }, [chip, buttonRow]);
    this.render('overlay overlay-text overlay-border-' + look.severity, [createTextSkeleton(2), row]);
  }

  createButton(text: string, isPrimary: boolean, onClick: () => void): HTMLButtonElement {
    const className = isPrimary ? 'button button-primary button-small' : 'button button-small';
    return createElement('button', { className, text, onClick: () => onClick() });
  }

  createCheckingChip(): HTMLElement {
    return createElement('span', { className: 'chip' }, [createIcon('shield-check', 14), 'Checking…']);
  }

  render(className: string, children: Array<Node>): void {
    this.content.className = className;
    this.content.replaceChildren(...children);
  }

  remove(): void {
    this.host.remove();
  }
}
