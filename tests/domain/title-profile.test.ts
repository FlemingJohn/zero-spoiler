import { describe, expect, it } from 'vitest';
import { TitleProfile } from '../../src/domain/entities/title-profile';
import { createFalconTitle } from '../helpers';

describe('TitleProfile', () => {
  it('treats the title, other names and hashtags as strong names', () => {
    const names = createFalconTitle().strongNames();
    expect(names).toContain('Project Falcon');
    expect(names).toContain('#FalconMovie');
    expect(names).toContain('FalconMovie');
  });

  it('treats characters and actors as weak names', () => {
    const names = createFalconTitle().weakNames();
    expect(names).toContain('Ravi');
    expect(names).toContain('Arjun Mehta');
  });

  it('rates how strongly a text points at the title', () => {
    const title = createFalconTitle();
    expect(title.matchText('Booked tickets for Project Falcon')).toBe('strong');
    expect(title.matchText('#FalconMovie was great')).toBe('strong');
    expect(title.matchText('Asha deserved better')).toBe('weak');
    expect(title.matchText('Best biryani in town')).toBe('none');
  });

  it('counts AI and user spoilers together', () => {
    const title = createFalconTitle().copyWith({ userSpoilers: ['Asha dies at the dam'] });
    expect(title.spoilerCount()).toBe(2);
    expect(title.allSpoilers()).toContain('Asha dies at the dam');
  });

  it('reports a missing title as a problem', () => {
    expect(TitleProfile.createEmpty().findProblems()).toContain('Add a title.');
    expect(createFalconTitle().findProblems()).toEqual([]);
  });

  it('keeps its id when copied with changes', () => {
    const title = createFalconTitle();
    expect(title.copyWith({ id: 'other', name: 'New name' }).id).toBe(title.id);
  });
});
