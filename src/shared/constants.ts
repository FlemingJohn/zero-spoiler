export const STORAGE_KEYS = {
  apiKey: 'zeroSpoiler.apiKey',
  settings: 'zeroSpoiler.settings',
  titles: 'zeroSpoiler.titles',
  stats: 'zeroSpoiler.stats',
  recentlyHidden: 'zeroSpoiler.recentlyHidden',
  feedback: 'zeroSpoiler.feedback',
  verdictCache: 'zeroSpoiler.verdictCache',
};

export const PROFILE_WRITER_MODEL = 'gemini-3.5-flash-lite';
export const DECISIONS_MODEL = 'gemini-decision-1';

export const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta';
export const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php';
export const GET_API_KEY_URL = 'https://aistudio.google.com/apikey';

export const FREE_DAILY_CHECKS = 10000;
export const MAX_PARALLEL_CHECKS = 3;
export const LOOKAHEAD_PIXELS = 1500;
export const VERDICT_CACHE_DAYS = 7;
export const VERDICT_CACHE_MAX_ENTRIES = 3000;
export const WIKIPEDIA_MAX_CHARACTERS = 20000;
export const POST_TEXT_MAX_CHARACTERS = 1000;
export const POST_IMAGE_MAX_PIXELS = 768;
export const REFERENCE_IMAGE_MAX_PIXELS = 512;
export const MAX_IMAGES_PER_POST = 2;
export const MAX_REFERENCE_STILLS = 4;
export const MAX_PROMO_IMAGES = 2;
export const RECENTLY_HIDDEN_MAX = 20;
export const REQUEST_TIMEOUT_MS = 30000;
