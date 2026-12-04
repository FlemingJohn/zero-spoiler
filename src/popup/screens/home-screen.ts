import { describeTimeAgo, type RecentlyHiddenItem } from '../../domain/entities/recently-hidden-item';
import { getReasonLabel, type HideReason } from '../../domain/entities/verdict';
import { sendRequest } from '../../infra/messenger';
import type { HomeScreenData, TitleSummary } from '../../shared/messages';
import { createElement, findElement } from '../../ui/dom';
import { createIcon } from '../../ui/icon';
import type { IconName } from '../../ui/icons';
import type { PopupApp } from '../popup-app';

const REASON_ICONS: Record<HideReason, { iconName: IconName; colorClass: string }> = {
  leaked_footage: { iconName: 'film-alert', colorClass: 'color-danger' },
  piracy_link: { iconName: 'download-alert', colorClass: 'color-danger' },
  spoiler: { iconName: 'speech-alert', colorClass: 'color-warning' },
};

export class HomeScreen {
  app: PopupApp;
  data: HomeScreenData | null = null;
  enabledSwitch: HTMLButtonElement;
  pauseButton: HTMLButtonElement;

  constructor(app: PopupApp) {
    this.app = app;
    this.enabledSwitch = findElement<HTMLButtonElement>(document, '#enabled-switch');
    this.pauseButton = findElement<HTMLButtonElement>(document, '#pause-button');

    this.enabledSwitch.addEventListener('click', () => void this.toggleEnabled());
    this.pauseButton.addEventListener('click', () => void this.togglePausedHere());
    findElement(document, '#change-key-button').addEventListener('click', () => this.app.showScreen('welcome'));
  }

  async load(): Promise<HomeScreenData> {
    const data = await sendRequest<HomeScreenData>({ type: 'GET_HOME_SCREEN', currentSite: this.app.currentSite });
    this.data = data;
    this.render(data);
    return data;
  }

  render(data: HomeScreenData): void {
    const popup = this.app.popupElement;
    popup.removeAttribute('data-loading');
    popup.toggleAttribute('data-disabled', !data.enabled || data.pausedOnThisSite);
    this.enabledSwitch.setAttribute('aria-checked', String(data.enabled));

    findElement(document, '#status-text').textContent = describeStatus(data);
    findElement(document, '#stat-checked').textContent = String(data.stats.checked);
    findElement(document, '#stat-hidden').textContent = String(data.stats.hidden);
    findElement(document, '#stat-ai').textContent = String(data.stats.aiChecks);

    findElement(document, '#quota-text').textContent = data.stats.aiChecks.toLocaleString() + ' / ' + data.dailyLimit.toLocaleString();
    const usedPercent = Math.min(100, (data.stats.aiChecks / data.dailyLimit) * 100);
    findElement(document, '#quota-fill').style.width = usedPercent + '%';

    this.renderTitles(data.titles);
    this.renderRecentlyHidden(data.recentlyHidden);

    const pauseText = findElement(document, '#pause-button-text');
    this.pauseButton.disabled = data.currentSite === null;
    pauseText.textContent = data.pausedOnThisSite ? 'Resume on this site' : 'Pause on this site';
  }

  renderTitles(titles: TitleSummary[]): void {
    const list = findElement(document, '#title-list');
    const rows: HTMLElement[] = [];

    for (const title of titles) {
      let name = title.name;
      if (title.year) {
        name += ' (' + title.year + ')';
      }
      const button = createElement('button', { className: 'list-row-button', onClick: () => void this.app.openTitle(title.id) }, [
        createIcon('clapper', 20),
        createElement('span', { className: 'list-row-text' }, [
          createElement('b', { text: name }),
          createElement('span', { className: 'list-row-detail', text: describeTitleDetail(title) }),
        ]),
        createIcon('chevron-right', 18, 'color-secondary'),
      ]);
      rows.push(createElement('li', {}, [button]));
    }

    const addText = titles.length === 0 ? 'Add your first title' : 'Add title';
    const addButton = createElement('button', { className: 'list-row-button list-row-muted', onClick: () => void this.app.openTitle(null) }, [
      createIcon('plus', 20),
      createElement('span', { className: 'list-row-text', text: addText }),
    ]);
    rows.push(createElement('li', {}, [addButton]));

    list.replaceChildren(...rows);
  }

  renderRecentlyHidden(items: RecentlyHiddenItem[]): void {
    const group = findElement(document, '#recent-group');
    const list = findElement(document, '#recent-list');
    group.hidden = items.length === 0;

    const rows: HTMLElement[] = [];
    for (const item of items.slice(0, 5)) {
      const look = REASON_ICONS[item.reason];
      let what = getReasonLabel(item.reason);
      if (item.titleName) {
        what += ' · ' + item.titleName;
      }
      rows.push(
        createElement('li', { className: 'recent-row' }, [
          createIcon(look.iconName, 20, look.colorClass),
          createElement('span', {}, [
            createElement('b', { text: what }),
            createElement('span', { className: 'list-row-detail', text: item.site + ' · ' + describeTimeAgo(item.hiddenAt) }),
          ]),
        ]),
      );
    }
    list.replaceChildren(...rows);
  }

  async toggleEnabled(): Promise<void> {
    if (!this.data) {
      return;
    }
    await sendRequest({ type: 'SET_ENABLED', enabled: !this.data.enabled });
    await this.load();
  }

  async togglePausedHere(): Promise<void> {
    if (!this.data || !this.data.currentSite) {
      return;
    }
    await sendRequest({ type: 'SET_PAUSED', site: this.data.currentSite, paused: !this.data.pausedOnThisSite });
    await this.load();
  }
}

function describeStatus(data: HomeScreenData): string {
  if (!data.enabled) {
    return 'Paused: posts are not being checked';
  }
  if (data.titles.length === 0) {
    return 'Add a title to start protecting it';
  }
  if (data.pausedOnThisSite && data.currentSite) {
    return 'Paused on ' + data.currentSite;
  }
  const titleWord = data.titles.length === 1 ? 'title' : 'titles';
  if (data.currentSite) {
    return 'Protecting ' + data.titles.length + ' ' + titleWord + ' on ' + data.currentSite;
  }
  return 'Protecting ' + data.titles.length + ' ' + titleWord + ' on X and Instagram';
}

function describeTitleDetail(title: TitleSummary): string {
  const parts: string[] = [];
  if (title.spoilerCount === 0) {
    parts.push('No spoilers yet');
  } else if (title.spoilerCount === 1) {
    parts.push('1 secret spoiler');
  } else {
    parts.push(title.spoilerCount + ' secret spoilers');
  }
  if (title.stillCount > 0) {
    parts.push(title.stillCount + (title.stillCount === 1 ? ' still' : ' stills'));
  }
  return parts.join(' · ');
}
