import type { Post } from '../entities/post';
import type { MatchStrength, TitleProfile } from '../entities/title-profile';
import { textContainsName } from './name-matching';

export interface FilterResult {
  matchStrength: MatchStrength;
  matchedTitleIds: string[];
  hasLeakWords: boolean;
  hasSpoilerHints: boolean;
  needsAiCheck: boolean;
  hideWhileChecking: boolean;
}

export class LocalFilter {
  titles: TitleProfile[];

  constructor(titles: TitleProfile[]) {
    this.titles = titles;
  }

  check(post: Post): FilterResult {
    let matchStrength: MatchStrength = 'none';
    const matchedTitleIds: string[] = [];
    let hasLeakWords = false;
    let hasSpoilerHints = false;

    for (const title of this.titles) {
      const strength = title.matchText(post.text);
      if (strength !== 'none') {
        matchedTitleIds.push(title.id);
      }
      if (strength === 'strong') {
        matchStrength = 'strong';
      } else if (strength === 'weak' && matchStrength === 'none') {
        matchStrength = 'weak';
      }
      if (containsAnyPhrase(post.text, title.data.leakPhrases)) {
        hasLeakWords = true;
      }
      if (containsAnyPhrase(post.text, title.data.spoilerPhrases)) {
        hasSpoilerHints = true;
      }
    }

    const needsAiCheck = this.titles.length > 0 && (matchStrength !== 'none' || hasLeakWords || hasSpoilerHints || post.hasMedia());
    return {
      matchStrength,
      matchedTitleIds,
      hasLeakWords,
      hasSpoilerHints,
      needsAiCheck,
      hideWhileChecking: needsAiCheck,
    };
  }
}

function containsAnyPhrase(text: string, phrases: string[]): boolean {
  for (const phrase of phrases) {
    if (textContainsName(text, phrase)) {
      return true;
    }
  }
  return false;
}
