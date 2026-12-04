import { describe, expect, it } from 'vitest';
import { textContainsName } from '../../src/domain/services/name-matching';

describe('textContainsName', () => {
  it('matches a whole word regardless of case', () => {
    expect(textContainsName('Just watched PROJECT FALCON!', 'Project Falcon')).toBe(true);
  });

  it('does not match inside a longer word', () => {
    expect(textContainsName('falconry is a hobby', 'Falcon')).toBe(false);
  });

  it('matches hashtags only as the full tag', () => {
    expect(textContainsName('so good #FalconMovie', '#FalconMovie')).toBe(true);
    expect(textContainsName('so good #FalconMovieNight', '#FalconMovie')).toBe(false);
  });

  it('matches names written in other scripts', () => {
    expect(textContainsName('कल प्रोजेक्ट फाल्कन देखी', 'प्रोजेक्ट फाल्कन')).toBe(true);
  });

  it('ignores punctuation in names and text', () => {
    expect(textContainsName('Avengers Doomsday CAMRip', 'Avengers: Doomsday')).toBe(true);
    expect(textContainsName('loved Falcon (2026)!!', 'Falcon 2026')).toBe(true);
  });

  it('returns false for an empty name', () => {
    expect(textContainsName('anything', '  ')).toBe(false);
  });
});
