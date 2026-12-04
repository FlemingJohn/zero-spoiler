import { MAX_PROMO_IMAGES, MAX_REFERENCE_STILLS } from '../../shared/constants';
import { createId } from '../../shared/hash';
import { textContainsName, usesNonLatinScript } from '../services/name-matching';
import type { ReferenceImage } from './reference-image';

export type TitleStatus = 'released' | 'upcoming' | 'unknown';
export type MatchStrength = 'strong' | 'weak' | 'none';

export interface TitleProfileData {
  id: string;
  name: string;
  year: number | null;
  status: TitleStatus;
  otherNames: string[];
  hashtags: string[];
  cast: string[];
  aiSpoilers: string[];
  userSpoilers: string[];
  leakPhrases: string[];
  spoilerPhrases: string[];
  referenceStills: ReferenceImage[];
  promoImages: ReferenceImage[];
  wikipediaPage: string | null;
  writtenByModel: string | null;
  createdOn: string;
}

export class TitleProfile {
  data: TitleProfileData;

  constructor(data: TitleProfileData) {
    this.data = data;
  }

  static createEmpty(): TitleProfile {
    return new TitleProfile({
      id: createId('title'),
      name: '',
      year: null,
      status: 'unknown',
      otherNames: [],
      hashtags: [],
      cast: [],
      aiSpoilers: [],
      userSpoilers: [],
      leakPhrases: [],
      spoilerPhrases: [],
      referenceStills: [],
      promoImages: [],
      wikipediaPage: null,
      writtenByModel: null,
      createdOn: new Date().toISOString().slice(0, 10),
    });
  }

  get id(): string {
    return this.data.id;
  }

  get name(): string {
    return this.data.name;
  }

  allSpoilers(): string[] {
    return [...this.data.aiSpoilers, ...this.data.userSpoilers];
  }

  spoilerCount(): number {
    return this.data.aiSpoilers.length + this.data.userSpoilers.length;
  }

  strongNames(): string[] {
    const names: string[] = [this.data.name, ...this.data.otherNames];
    for (const hashtag of this.data.hashtags) {
      const wordWithoutHash = hashtag.replace(/^#/, '');
      names.push('#' + wordWithoutHash);
      if (wordWithoutHash.length >= 5) {
        names.push(wordWithoutHash);
      }
    }
    return keepUsefulNames(names);
  }

  weakNames(): string[] {
    const names: string[] = [];
    for (const castEntry of this.data.cast) {
      const parts = castEntry.split(/[()/,]/);
      for (const part of parts) {
        names.push(part.trim());
      }
    }
    return keepUsefulNames(names);
  }

  matchText(text: string): MatchStrength {
    for (const name of this.strongNames()) {
      if (textContainsName(text, name)) {
        return 'strong';
      }
    }
    for (const name of this.weakNames()) {
      if (textContainsName(text, name)) {
        return 'weak';
      }
    }
    return 'none';
  }

  describeForAi(): object {
    return {
      id: this.data.id,
      title: this.data.name,
      year: this.data.year,
      other_names: [...this.data.otherNames, ...this.data.hashtags],
      characters_and_cast: this.data.cast,
      secret_spoilers: this.allSpoilers(),
    };
  }

  findProblems(): string[] {
    const problems: string[] = [];
    if (this.data.name.trim() === '') {
      problems.push('Add a title.');
    } else if (this.strongNames().length === 0) {
      problems.push('Title is too short to match.');
    }
    if (this.data.referenceStills.length > MAX_REFERENCE_STILLS) {
      problems.push('Use up to ' + MAX_REFERENCE_STILLS + ' reference stills.');
    }
    if (this.data.promoImages.length > MAX_PROMO_IMAGES) {
      problems.push('Use up to ' + MAX_PROMO_IMAGES + ' promo images.');
    }
    return problems;
  }

  copyWith(changes: Partial<TitleProfileData>): TitleProfile {
    return new TitleProfile({ ...this.data, ...changes, id: this.data.id });
  }

  toData(): TitleProfileData {
    return structuredClone(this.data);
  }
}

function keepUsefulNames(names: string[]): string[] {
  const result: string[] = [];
  const alreadyAdded = new Set<string>();
  for (const rawName of names) {
    const name = rawName.trim();
    const minimumLength = usesNonLatinScript(name) ? 2 : 3;
    if (name.length < minimumLength) {
      continue;
    }
    const lowerName = name.toLowerCase();
    if (alreadyAdded.has(lowerName)) {
      continue;
    }
    alreadyAdded.add(lowerName);
    result.push(name);
  }
  return result;
}
