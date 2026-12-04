import { Settings, type SettingsData } from '../domain/entities/settings';
import { TitleProfile, type TitleProfileData } from '../domain/entities/title-profile';
import { Verdict, type VerdictData } from '../domain/entities/verdict';
import { LocalFilter } from '../domain/services/local-filter';
import { ChromeStorage } from '../infra/chrome-storage';
import { sendRequest } from '../infra/messenger';
import { STORAGE_KEYS } from '../shared/constants';
import { CancelledError } from '../shared/errors';
import { pickSiteAdapter } from './adapters/pick-site-adapter';
import type { SiteAdapter } from './adapters/site-adapter';
import { loadOverlayFont } from './font-loader';
import { PostGuard } from './post-guard';
import { PostWatcher } from './post-watcher';
import type { TrackedPost } from './tracked-post';

export class ContentApp {
  siteAdapter: SiteAdapter;
  storage = new ChromeStorage('local');
  settings = Settings.createDefault();
  titles: TitleProfile[] = [];
  localFilter = new LocalFilter([]);
  isReady = false;
  elementsWaitingForReady = new Set<Element>();
  trackedPosts = new Map<Element, TrackedPost>();
  knownVerdicts = new Map<string, VerdictData>();
  postGuard: PostGuard;
  postWatcher: PostWatcher;

  constructor(siteAdapter: SiteAdapter) {
    this.siteAdapter = siteAdapter;
    this.postGuard = new PostGuard({
      onShowAnyway: (trackedPost) => this.postGuard.revealPost(trackedPost),
      onNotALeak: (trackedPost) => this.markNotALeak(trackedPost),
      onRetry: (trackedPost) => this.retryCheck(trackedPost),
    });
    this.postWatcher = new PostWatcher(siteAdapter, {
      onPostElement: (postElement) => this.handlePostElement(postElement),
      onPostNearScreen: (postElement, distance) => this.handlePostNearScreen(postElement, distance),
      onElementsRemoved: () => this.forgetRemovedPosts(),
    });
  }

  static startOnThisPage(): void {
    const siteAdapter = pickSiteAdapter(location.hostname);
    if (siteAdapter) {
      const contentApp = new ContentApp(siteAdapter);
      void contentApp.start();
    }
  }

  async start(): Promise<void> {
    this.postWatcher.start();
    await this.loadTitlesAndSettings();
    this.isReady = true;
    loadOverlayFont().catch((error: unknown) => console.error('Zero Spoiler could not load its font.', error));

    this.storage.watch(STORAGE_KEYS.titles, () => void this.reloadEverything());
    this.storage.watch(STORAGE_KEYS.settings, () => void this.reloadEverything());

    for (const postElement of this.elementsWaitingForReady) {
      this.handlePostElement(postElement);
    }
    this.elementsWaitingForReady.clear();
  }

  async loadTitlesAndSettings(): Promise<void> {
    const titlesData = (await this.storage.read(STORAGE_KEYS.titles)) as TitleProfileData[] | null;
    const settingsData = (await this.storage.read(STORAGE_KEYS.settings)) as Partial<SettingsData> | null;
    this.titles = (titlesData ?? []).map((titleData) => new TitleProfile(titleData));
    this.settings = Settings.fromStoredData(settingsData);
    this.localFilter = new LocalFilter(this.titles);
  }

  async reloadEverything(): Promise<void> {
    await this.loadTitlesAndSettings();
    for (const trackedPost of this.trackedPosts.values()) {
      this.postGuard.removeCovers(trackedPost);
    }
    this.trackedPosts.clear();
    this.knownVerdicts.clear();
    this.postWatcher.scanWholePage();
  }

  isActive(): boolean {
    return this.titles.length > 0 && this.settings.isActiveOn(location.hostname);
  }

  handlePostElement(postElement: Element): void {
    if (!this.isReady) {
      this.elementsWaitingForReady.add(postElement);
      return;
    }
    if (!this.isActive()) {
      return;
    }

    const foundPost = this.siteAdapter.readPost(postElement);
    if (!foundPost) {
      return;
    }

    const existing = this.trackedPosts.get(postElement);
    if (existing) {
      const samePost = existing.post.key === foundPost.post.key;
      const sameMediaCount = existing.mediaBoxes.length === foundPost.mediaBoxes.length;
      if (samePost && sameMediaCount) {
        return;
      }
      this.postGuard.removeCovers(existing);
      if (existing.checkRequested && !existing.verdict) {
        void sendRequest({ type: 'CANCEL_POST', postKey: existing.post.key }).catch(() => undefined);
      }
    }

    const trackedPost: TrackedPost = {
      element: postElement,
      post: foundPost.post,
      filterResult: this.localFilter.check(foundPost.post),
      mediaBoxes: foundPost.mediaBoxes,
      textBox: foundPost.textBox,
      overlays: new Map(),
      checkRequested: false,
      verdict: null,
    };
    this.trackedPosts.set(postElement, trackedPost);

    const knownVerdict = this.knownVerdicts.get(trackedPost.post.key);
    if (knownVerdict) {
      this.postGuard.applyVerdict(trackedPost, knownVerdict);
      return;
    }
    if (!trackedPost.filterResult.needsAiCheck) {
      return;
    }
    if (trackedPost.filterResult.hideWhileChecking) {
      this.postGuard.coverWhileChecking(trackedPost);
    }
    this.postWatcher.watchDistance(postElement);
  }

  handlePostNearScreen(postElement: Element, distanceBelowScreen: number): void {
    const trackedPost = this.trackedPosts.get(postElement);
    if (!trackedPost || trackedPost.checkRequested || trackedPost.verdict) {
      return;
    }
    this.requestCheck(trackedPost, distanceBelowScreen);
  }

  requestCheck(trackedPost: TrackedPost, distanceBelowScreen: number): void {
    const postElement = trackedPost.element;
    trackedPost.checkRequested = true;

    sendRequest<VerdictData>({
      type: 'CHECK_POST',
      post: trackedPost.post.toData(),
      filterResult: trackedPost.filterResult,
      priority: distanceBelowScreen,
    })
      .then((verdict) => {
        if (verdict.action !== 'failed') {
          this.knownVerdicts.set(trackedPost.post.key, verdict);
        }
        if (this.trackedPosts.get(postElement) === trackedPost) {
          this.postGuard.applyVerdict(trackedPost, verdict);
        }
      })
      .catch((error: unknown) => {
        const wasCancelled = error instanceof CancelledError || String(error).includes('Cancelled');
        if (wasCancelled) {
          trackedPost.checkRequested = false;
          return;
        }
        const failure = Verdict.failed(trackedPost.post.key, 'Zero Spoiler is not responding. Reload the page.');
        this.postGuard.applyVerdict(trackedPost, failure.toData());
      });
  }

  forgetRemovedPosts(): void {
    for (const [postElement, trackedPost] of this.trackedPosts) {
      if (postElement.isConnected) {
        continue;
      }
      if (trackedPost.checkRequested && !trackedPost.verdict) {
        void sendRequest({ type: 'CANCEL_POST', postKey: trackedPost.post.key }).catch(() => undefined);
      }
      this.trackedPosts.delete(postElement);
    }
  }

  markNotALeak(trackedPost: TrackedPost): void {
    this.postGuard.revealPost(trackedPost);
    this.knownVerdicts.set(trackedPost.post.key, Verdict.show(trackedPost.post.key, 'user').toData());
    sendRequest({ type: 'NOT_A_LEAK', postKey: trackedPost.post.key }).catch((error: unknown) =>
      console.error('Zero Spoiler could not save your feedback.', error),
    );
  }

  retryCheck(trackedPost: TrackedPost): void {
    trackedPost.verdict = null;
    trackedPost.checkRequested = false;
    this.postGuard.coverWhileChecking(trackedPost);
    this.requestCheck(trackedPost, 0);
  }
}
