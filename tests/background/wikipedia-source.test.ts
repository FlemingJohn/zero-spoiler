import { describe, expect, it } from 'vitest';
import { putImportantSectionsFirst } from '../../src/background/research/wikipedia-source';

describe('putImportantSectionsFirst', () => {
  const article = [
    'Project Falcon is a 2026 film.',
    '== Production ==',
    'Filming began in 2024.',
    '== Plot ==',
    'Ravi learns the truth.',
    '== Cast ==',
    'Arjun Mehta as Ravi',
  ].join('\n');

  it('keeps the introduction, then plot and cast before other sections', () => {
    const result = putImportantSectionsFirst(article, 10000);
    expect(result.indexOf('Project Falcon is a 2026 film.')).toBe(0);
    expect(result.indexOf('== Plot ==')).toBeLessThan(result.indexOf('== Production =='));
    expect(result.indexOf('== Cast ==')).toBeLessThan(result.indexOf('== Production =='));
  });

  it('never returns more than the limit', () => {
    expect(putImportantSectionsFirst(article, 40).length).toBeLessThanOrEqual(40);
  });
});
