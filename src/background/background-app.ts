import { Feedback } from '../domain/entities/feedback';
import { Post } from '../domain/entities/post';
import { looksLikeApiKey } from '../domain/entities/settings';
import { TitleProfile, type TitleProfileData } from '../domain/entities/title-profile';
import { Verdict, type VerdictData } from '../domain/entities/verdict';
import { LeaksAndSpoilersRule } from '../domain/rules/decision-rule';
import { ChromeStorage } from '../infra/chrome-storage';
import { HttpClient } from '../infra/http-client';
import { listenForRequests } from '../infra/messenger';
import {
  DECISIONS_MODEL,
  FREE_DAILY_CHECKS,
  GEMINI_API_URL,
  MAX_PARALLEL_CHECKS,
  PROFILE_WRITER_MODEL,
  VERDICT_CACHE_DAYS,
  VERDICT_CACHE_MAX_ENTRIES,
} from '../shared/constants';
import { ApiError, getErrorMessage } from '../shared/errors';
import {
  RESEARCH_PORT_NAME,
  type CheckPostRequest,
  type ExtensionRequest,
  type HomeScreenData,
  type ResearchUpdateMessage,
  type SaveResult,
  type StartResearchMessage,
  type TitleSummary,
} from '../shared/messages';
import { DecisionsClient } from './ai/decisions-client';
import { GeminiClient } from './ai/gemini-client';
import { ImageDownloader } from './image-downloader';
import { PostChecker } from './post-checker';
import { ApiKeyRepository } from './repositories/api-key-repository';
import { FeedbackRepository } from './repositories/feedback-repository';
import { RecentlyHiddenRepository } from './repositories/recently-hidden-repository';
import { SettingsRepository } from './repositories/settings-repository';
import { StatsRepository } from './repositories/stats-repository';
import { TitleRepository } from './repositories/title-repository';
import { RequestQueue } from './request-queue';
import { ProfileChecker } from './research/profile-checker';
import { ProfileWriter } from './research/profile-writer';
import { TitleResearch } from './research/title-research';
import { TitleSearch } from './research/title-search';
import { WikipediaSource } from './research/wikipedia-source';
import { VerdictCache } from './verdict-cache';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export class BackgroundApp {
  httpClient = new HttpClient();
  localStorage = new ChromeStorage('local');
  sessionStorage = new ChromeStorage('session');

  apiKeyRepository = new ApiKeyRepository(this.localStorage);
  settingsRepository = new SettingsRepository(this.localStorage);
  titleRepository = new TitleRepository(this.localStorage);
  statsRepository = new StatsRepository(this.localStorage);
  recentlyHiddenRepository = new RecentlyHiddenRepository(this.localStorage);
  feedbackRepository = new FeedbackRepository(this.localStorage);
  verdictCache = new VerdictCache(this.sessionStorage, VERDICT_CACHE_DAYS * ONE_DAY_MS, VERDICT_CACHE_MAX_ENTRIES);

  decisionsClient = new DecisionsClient(this.httpClient, () => this.apiKeyRepository.getRequiredApiKey(), DECISIONS_MODEL);
  geminiClient = new GeminiClient(this.httpClient, () => this.apiKeyRepository.getRequiredApiKey(), PROFILE_WRITER_MODEL);

  postChecker = new PostChecker({
    verdictCache: this.verdictCache,
    titleRepository: this.titleRepository,
    apiKeyRepository: this.apiKeyRepository,
    statsRepository: this.statsRepository,
    recentlyHiddenRepository: this.recentlyHiddenRepository,
    imageDownloader: new ImageDownloader(),
    requestQueue: new RequestQueue(MAX_PARALLEL_CHECKS),
    decisions: this.decisionsClient,
    decisionRule: new LeaksAndSpoilersRule(),
  });

  titleSearch = new TitleSearch(this.httpClient);
  titleResearch = new TitleResearch(
    new WikipediaSource(this.httpClient),
    new ProfileWriter(this.geminiClient),
    new ProfileChecker(this.decisionsClient),
  );

  runningChecks = new Map<string, AbortController>();

  start(): void {
    listenForRequests((request) => this.handleRequest(request));
    chrome.runtime.onConnect.addListener((port) => {
      if (port.name === RESEARCH_PORT_NAME) {
        this.handleResearchPort(port);
      }
    });
  }

  async handleRequest(request: ExtensionRequest): Promise<unknown> {
    if (request.type === 'CHECK_POST') {
      return this.checkPost(request);
    }
    if (request.type === 'CANCEL_POST') {
      this.runningChecks.get(request.postKey)?.abort();
      return null;
    }
    if (request.type === 'NOT_A_LEAK') {
      return this.saveNotALeak(request.postKey);
    }
    if (request.type === 'GET_HOME_SCREEN') {
      return this.getHomeScreenData(request.currentSite);
    }
    if (request.type === 'SAVE_API_KEY') {
      return this.saveApiKey(request.apiKey);
    }
    if (request.type === 'SET_ENABLED') {
      const settings = await this.settingsRepository.loadSettings();
      await this.settingsRepository.saveSettings(settings.withEnabled(request.enabled));
      return null;
    }
    if (request.type === 'SET_PAUSED') {
      const settings = await this.settingsRepository.loadSettings();
      await this.settingsRepository.saveSettings(settings.withPaused(request.site, request.paused));
      return null;
    }
    if (request.type === 'GET_TITLE') {
      const title = await this.titleRepository.findTitle(request.titleId);
      return title ? title.toData() : null;
    }
    if (request.type === 'SAVE_TITLE') {
      return this.saveTitle(request.profile);
    }
    if (request.type === 'REMOVE_TITLE') {
      await this.titleRepository.removeTitle(request.titleId);
      await this.verdictCache.clearAll();
      return null;
    }
    if (request.type === 'SEARCH_TITLES') {
      return this.titleSearch.search(request.query);
    }
    return null;
  }

  async checkPost(request: CheckPostRequest): Promise<VerdictData> {
    const post = Post.fromData(request.post);
    this.runningChecks.get(post.key)?.abort();
    const controller = new AbortController();
    this.runningChecks.set(post.key, controller);
    try {
      const verdict = await this.postChecker.checkPost(post, request.filterResult, request.priority, controller.signal);
      return verdict.toData();
    } finally {
      if (this.runningChecks.get(post.key) === controller) {
        this.runningChecks.delete(post.key);
      }
    }
  }

  async saveNotALeak(postKey: string): Promise<null> {
    const previousVerdict = await this.verdictCache.findVerdict(postKey);
    const previousData = previousVerdict ? previousVerdict.toData() : null;
    await this.feedbackRepository.addFeedback(Feedback.notALeak(postKey, previousData));
    await this.verdictCache.saveVerdict(Verdict.show(postKey, 'user'));
    return null;
  }

  async getHomeScreenData(currentSite: string | null): Promise<HomeScreenData> {
    const settings = await this.settingsRepository.loadSettings();
    const titles = await this.titleRepository.listTitles();
    const stats = await this.statsRepository.getTodayStats();
    const recentlyHidden = await this.recentlyHiddenRepository.listItems();
    const hasApiKey = await this.apiKeyRepository.hasApiKey();

    const titleSummaries: TitleSummary[] = [];
    for (const title of titles) {
      titleSummaries.push({
        id: title.id,
        name: title.name,
        year: title.data.year,
        spoilerCount: title.spoilerCount(),
        stillCount: title.data.referenceStills.length,
      });
    }

    return {
      hasApiKey,
      enabled: settings.enabled,
      pausedOnThisSite: currentSite ? settings.isPausedOn(currentSite) : false,
      currentSite,
      titles: titleSummaries,
      stats: stats.toData(),
      recentlyHidden,
      dailyLimit: FREE_DAILY_CHECKS,
    };
  }

  async saveApiKey(apiKey: string): Promise<SaveResult> {
    const trimmedKey = apiKey.trim();
    if (!looksLikeApiKey(trimmedKey)) {
      return { success: false, errors: ['That does not look like a Gemini key.'] };
    }
    try {
      await this.httpClient.requestJson(GEMINI_API_URL + '/models?pageSize=1', {
        headers: { 'x-goog-api-key': trimmedKey },
        extraAttempts: 1,
      });
    } catch (error) {
      if (error instanceof ApiError && error.isKeyProblem()) {
        return { success: false, errors: ['Google rejected this key. Check it and try again.'] };
      }
      return { success: false, errors: ['Could not reach Google: ' + getErrorMessage(error)] };
    }
    await this.apiKeyRepository.saveApiKey(trimmedKey);
    return { success: true, errors: [] };
  }

  async saveTitle(profileData: TitleProfileData): Promise<SaveResult> {
    const profile = new TitleProfile(profileData);
    const problems = profile.findProblems();
    if (problems.length > 0) {
      return { success: false, errors: problems };
    }
    await this.titleRepository.saveTitle(profile);
    await this.verdictCache.clearAll();
    return { success: true, errors: [] };
  }

  handleResearchPort(port: chrome.runtime.Port): void {
    let portIsOpen = true;
    port.onDisconnect.addListener(() => {
      portIsOpen = false;
    });

    const sendUpdate = (message: ResearchUpdateMessage) => {
      if (portIsOpen) {
        port.postMessage(message);
      }
    };

    port.onMessage.addListener((message: StartResearchMessage) => {
      if (message.type !== 'START_RESEARCH') {
        return;
      }
      this.titleResearch
        .researchTitle(message.pageTitle, (step) => sendUpdate({ type: 'PROGRESS', step }))
        .then((profile) => sendUpdate({ type: 'RESULT', profile }))
        .catch((error: unknown) => sendUpdate({ type: 'ERROR', message: describeResearchError(error) }));
    });
  }
}

function describeResearchError(error: unknown): string {
  if (error instanceof ApiError && error.canRetry) {
    return 'The AI is busy right now. Try again in a minute.';
  }
  return getErrorMessage(error);
}
