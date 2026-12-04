import { describe, expect, it } from 'vitest';
import { MediaItem } from '../../src/domain/entities/media-item';
import { Post } from '../../src/domain/entities/post';
import { LocalFilter } from '../../src/domain/services/local-filter';
import { createFalconTitle } from '../helpers';

function textPost(text: string): Post {
  return Post.create('x.com', text, [], null);
}

describe('LocalFilter', () => {
  const filter = new LocalFilter([createFalconTitle()]);

  it('skips unrelated text posts without asking the AI', () => {
    const result = filter.check(textPost('Best biryani in Hyderabad'));
    expect(result.needsAiCheck).toBe(false);
    expect(result.hideWhileChecking).toBe(false);
  });

  it('hides posts that name the title while the AI checks them', () => {
    const result = filter.check(textPost('Project Falcon ending was wild'));
    expect(result.matchStrength).toBe('strong');
    expect(result.matchedTitleIds).toEqual(['title_falcon']);
    expect(result.needsAiCheck).toBe(true);
    expect(result.hideWhileChecking).toBe(true);
  });

  it('checks posts with generic leak words', () => {
    const result = filter.check(textPost('full movie download, link in bio'));
    expect(result.hasLeakWords).toBe(true);
    expect(result.needsAiCheck).toBe(true);
  });

  it('checks posts that hint at a spoiler without naming the title', () => {
    const result = filter.check(textPost('did not expect that ending, the final scene was insane'));
    expect(result.hasSpoilerHints).toBe(true);
    expect(result.needsAiCheck).toBe(true);
  });

  it('checks every post with an image', () => {
    const post = Post.create('x.com', '', [new MediaItem('image', 'https://pbs.twimg.com/media/a.jpg')], null);
    expect(filter.check(post).needsAiCheck).toBe(true);
  });

  it('does nothing when no titles are protected', () => {
    const emptyFilter = new LocalFilter([]);
    expect(emptyFilter.check(textPost('Project Falcon leak')).needsAiCheck).toBe(false);
  });
});

describe('LocalFilter word lists', () => {
  it('uses only the words stored with each title', () => {
    const filter = new LocalFilter([createFalconTitle()]);
    expect(filter.check(Post.create('x.com', 'new torrent is up', [], null)).needsAiCheck).toBe(false);
    expect(filter.check(Post.create('x.com', 'new camrip is up', [], null)).hasLeakWords).toBe(true);
  });
});
