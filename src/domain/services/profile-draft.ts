import { IncompleteAiAnswerError } from '../../shared/errors';
import type { TitleStatus } from '../entities/title-profile';

export interface ProfileDraft {
  officialTitle: string;
  year: number | null;
  status: TitleStatus;
  otherNames: string[];
  hashtags: string[];
  cast: string[];
  spoilers: string[];
  leakPhrases: string[];
  spoilerPhrases: string[];
}

export const PROFILE_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    officialTitle: { type: 'string' },
    year: { type: 'integer' },
    status: { type: 'string', enum: ['released', 'upcoming', 'unknown'] },
    otherNames: { type: 'array', items: { type: 'string' }, description: 'Short names, other-language titles, codenames' },
    hashtags: { type: 'array', items: { type: 'string' }, description: 'Hashtags used only for this title' },
    cast: { type: 'array', items: { type: 'string' }, description: 'Up to 12, as "Character (Actor)"' },
    spoilers: { type: 'array', items: { type: 'string' }, description: 'Up to 10 key plot reveals; empty if the plot is not public' },
    leakPhrases: {
      type: 'array',
      items: { type: 'string' },
      description: 'Words and phrases people use when sharing pirated copies, in English and the original languages of this title',
    },
    spoilerPhrases: {
      type: 'array',
      items: { type: 'string' },
      description: 'Short words and phrases people use when posting spoilers, in English and the original languages of this title',
    },
  },
  required: ['officialTitle', 'status', 'otherNames', 'hashtags', 'cast', 'spoilers', 'leakPhrases', 'spoilerPhrases'],
};

export function cleanDraft(rawValue: unknown): ProfileDraft {
  if (!rawValue || typeof rawValue !== 'object') {
    throw new IncompleteAiAnswerError('The AI did not return a profile.');
  }
  const raw = rawValue as Record<string, unknown>;

  const officialTitle = typeof raw.officialTitle === 'string' ? cleanText(raw.officialTitle) : '';
  if (officialTitle === '') {
    throw new IncompleteAiAnswerError('The AI did not return the title name.');
  }

  if (raw.status !== 'released' && raw.status !== 'upcoming' && raw.status !== 'unknown') {
    throw new IncompleteAiAnswerError('The AI did not return the release status.');
  }

  let year: number | null = null;
  if (raw.year !== undefined) {
    if (typeof raw.year !== 'number' || raw.year < 1880 || raw.year > 2100) {
      throw new IncompleteAiAnswerError('The AI returned an invalid year.');
    }
    year = raw.year;
  }

  const hashtags: string[] = [];
  for (const word of readList(raw, 'hashtags', 12)) {
    const hashtag = toHashtag(word);
    if (hashtag.length > 2) {
      hashtags.push(hashtag);
    }
  }

  return {
    officialTitle,
    year,
    status: raw.status,
    otherNames: readList(raw, 'otherNames', 12),
    hashtags: removeDuplicates(hashtags),
    cast: readList(raw, 'cast', 12),
    spoilers: readList(raw, 'spoilers', 10),
    leakPhrases: readList(raw, 'leakPhrases', 20),
    spoilerPhrases: readList(raw, 'spoilerPhrases', 20),
  };
}

function readList(raw: Record<string, unknown>, fieldName: string, maxItems: number): string[] {
  const value = raw[fieldName];
  if (!Array.isArray(value)) {
    throw new IncompleteAiAnswerError('The AI did not return "' + fieldName + '".');
  }
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      throw new IncompleteAiAnswerError('The AI returned something that is not text in "' + fieldName + '".');
    }
    cleaned.push(cleanText(item));
  }
  return removeDuplicates(cleaned).slice(0, maxItems);
}

function cleanText(text: string): string {
  let result = '';
  for (let index = 0; index < text.length; index++) {
    const character = text.charAt(index);
    const previousCharacter = text.charAt(index - 1);
    const isHashInsideWord = character === '#' && previousCharacter !== '' && previousCharacter !== ' ';
    if (!isHashInsideWord) {
      result += character;
    }
  }
  return result.replace(/\s+/g, ' ').trim();
}

function toHashtag(word: string): string {
  const withoutHash = word.replace(/^#+/, '');
  const onlyLettersAndDigits = withoutHash.replace(/[^\p{L}\p{N}_]/gu, '');
  return '#' + onlyLettersAndDigits;
}

function removeDuplicates(items: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const lowerItem = item.toLowerCase();
    if (item === '' || seen.has(lowerItem)) {
      continue;
    }
    seen.add(lowerItem);
    result.push(item);
  }
  return result;
}
