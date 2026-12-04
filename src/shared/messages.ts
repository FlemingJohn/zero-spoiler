import type { PostData } from '../domain/entities/post';
import type { TitleProfileData } from '../domain/entities/title-profile';
import type { DailyStatsData } from '../domain/entities/daily-stats';
import type { RecentlyHiddenItem } from '../domain/entities/recently-hidden-item';
import type { FilterResult } from '../domain/services/local-filter';

export interface TitleSearchResult {
  pageTitle: string;
  description: string;
}

export interface TitleSummary {
  id: string;
  name: string;
  year: number | null;
  spoilerCount: number;
  stillCount: number;
}

export interface HomeScreenData {
  hasApiKey: boolean;
  enabled: boolean;
  pausedOnThisSite: boolean;
  currentSite: string | null;
  titles: TitleSummary[];
  stats: DailyStatsData;
  recentlyHidden: RecentlyHiddenItem[];
  dailyLimit: number;
}

export interface SaveResult {
  success: boolean;
  errors: string[];
}

export interface CheckPostRequest {
  type: 'CHECK_POST';
  post: PostData;
  filterResult: FilterResult;
  priority: number;
}

export interface CancelPostRequest {
  type: 'CANCEL_POST';
  postKey: string;
}

export interface NotALeakRequest {
  type: 'NOT_A_LEAK';
  postKey: string;
}

export interface GetHomeScreenRequest {
  type: 'GET_HOME_SCREEN';
  currentSite: string | null;
}

export interface SaveApiKeyRequest {
  type: 'SAVE_API_KEY';
  apiKey: string;
}

export interface SetEnabledRequest {
  type: 'SET_ENABLED';
  enabled: boolean;
}

export interface SetPausedRequest {
  type: 'SET_PAUSED';
  site: string;
  paused: boolean;
}

export interface GetTitleRequest {
  type: 'GET_TITLE';
  titleId: string;
}

export interface SaveTitleRequest {
  type: 'SAVE_TITLE';
  profile: TitleProfileData;
}

export interface RemoveTitleRequest {
  type: 'REMOVE_TITLE';
  titleId: string;
}

export interface SearchTitlesRequest {
  type: 'SEARCH_TITLES';
  query: string;
}

export type ExtensionRequest =
  | CheckPostRequest
  | CancelPostRequest
  | NotALeakRequest
  | GetHomeScreenRequest
  | SaveApiKeyRequest
  | SetEnabledRequest
  | SetPausedRequest
  | GetTitleRequest
  | SaveTitleRequest
  | RemoveTitleRequest
  | SearchTitlesRequest;

export interface ExtensionResponse {
  success: boolean;
  value?: unknown;
  error?: string;
}

export const RESEARCH_PORT_NAME = 'zero-spoiler-research';

export type ResearchStep = 'reading' | 'writing' | 'checking' | 'done';

export interface StartResearchMessage {
  type: 'START_RESEARCH';
  pageTitle: string;
}

export interface ResearchProgressMessage {
  type: 'PROGRESS';
  step: ResearchStep;
}

export interface ResearchResultMessage {
  type: 'RESULT';
  profile: TitleProfileData;
}

export interface ResearchErrorMessage {
  type: 'ERROR';
  message: string;
}

export type ResearchUpdateMessage = ResearchProgressMessage | ResearchResultMessage | ResearchErrorMessage;
