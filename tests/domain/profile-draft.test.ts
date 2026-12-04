import { describe, expect, it } from 'vitest';
import { cleanDraft } from '../../src/domain/services/profile-draft';
import { buildProfileQuestions, removeRejectedItems } from '../../src/domain/services/profile-questions';

describe('cleanDraft', () => {
  it('cleans what the AI wrote', () => {
    const draft = cleanDraft({
      officialTitle: '  Oppenheimer ',
      year: 2023,
      status: 'released',
      otherNames: ['Oppenheimer (film)', 'oppenheimer (film)', ''],
      hashtags: ['Oppenheimer', '#Barben heimer'],
      cast: ['J. Robert Oppenheimer (Cillian Murphy)'],
      spoilers: ['Something happens'],
      leakPhrases: ['O#ppenheimer free online'],
      spoilerPhrases: ['ending'],
    });
    expect(draft.officialTitle).toBe('Oppenheimer');
    expect(draft.otherNames).toEqual(['Oppenheimer (film)']);
    expect(draft.hashtags).toEqual(['#Oppenheimer', '#Barbenheimer']);
    expect(draft.leakPhrases).toEqual(['Oppenheimer free online']);
  });

  it('rejects an answer with missing or wrong fields', () => {
    expect(() => cleanDraft({ officialTitle: 'X', status: 'maybe' })).toThrow('release status');
    expect(() => cleanDraft({ officialTitle: '', status: 'released' })).toThrow('title name');
    expect(() => cleanDraft({ officialTitle: 'X', status: 'released', year: 'soon' })).toThrow('year');
    expect(() => cleanDraft({ officialTitle: 'X', status: 'released' })).toThrow('did not return "hashtags"');
  });
});

describe('profile questions', () => {
  const draft = cleanDraft({
    officialTitle: 'Avengers: Doomsday',
    year: 2026,
    status: 'upcoming',
    otherNames: ['Avengers 5'],
    hashtags: ['#AvengersDoomsday', '#MCU'],
    cast: [],
    spoilers: [],
    leakPhrases: [],
    spoilerPhrases: [],
  });

  it('asks one yes/no question per name and hashtag', () => {
    expect(Object.keys(buildProfileQuestions(draft))).toEqual(['otherNames_0', 'hashtags_0', 'hashtags_1']);
  });

  it('rejects a check with a missing answer', () => {
    expect(() => removeRejectedItems(draft, { otherNames_0: { choice: 'yes', probabilities: { yes: 0.9, no: 0.1 } } })).toThrow('#AvengersDoomsday');
  });

  it('drops items the Decisions API rejects', () => {
    const cleaned = removeRejectedItems(
      draft,
      {
        otherNames_0: { choice: 'yes', probabilities: { yes: 0.97, no: 0.03 } },
        hashtags_0: { choice: 'yes', probabilities: { yes: 0.95, no: 0.05 } },
        hashtags_1: { choice: 'no', probabilities: { yes: 0.12, no: 0.88 } },
      },
    );
    expect(cleaned.hashtags).toEqual(['#AvengersDoomsday']);
    expect(cleaned.otherNames).toEqual(['Avengers 5']);
  });
});
