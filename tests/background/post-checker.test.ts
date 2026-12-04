import { describe, expect, it } from 'vitest';
import { ImageDownloader } from '../../src/background/image-downloader';
import { PostChecker } from '../../src/background/post-checker';
import { ApiKeyRepository } from '../../src/background/repositories/api-key-repository';
import { RecentlyHiddenRepository } from '../../src/background/repositories/recently-hidden-repository';
import { StatsRepository } from '../../src/background/repositories/stats-repository';
import { TitleRepository } from '../../src/background/repositories/title-repository';
import { RequestQueue } from '../../src/background/request-queue';
import { VerdictCache } from '../../src/background/verdict-cache';
import { Post } from '../../src/domain/entities/post';
import type { Answer, DecisionInput, DecisionsGateway, Question } from '../../src/domain/ports/decisions-gateway';
import { LeaksAndSpoilersRule } from '../../src/domain/rules/decision-rule';
import { LocalFilter } from '../../src/domain/services/local-filter';
import { createFalconTitle, MemoryStore } from '../helpers';

class FakeDecisions implements DecisionsGateway {
  calls = 0;
  shouldFail = false;
  answers: Record<string, Answer>;

  constructor(answers: Record<string, Answer>) {
    this.answers = answers;
  }

  async decide(_input: DecisionInput[], _questions: Record<string, Question>): Promise<Record<string, Answer>> {
    this.calls = this.calls + 1;
    if (this.shouldFail) {
      throw new Error('AI is down');
    }
    return this.answers;
  }
}

const SPOILER_ANSWERS: Record<string, Answer> = {
  which_title: { choice: 'title_falcon', probabilities: { title_falcon: 0.99, none: 0.01 } },
  content_type: { choice: 'spoiler', probabilities: { spoiler: 1 } },
  plot_reveal: { choice: 'reveals_plot', probabilities: { reveals_plot: 0.86, no_plot_reveal: 0.14 } },
};

async function createChecker(decisions: DecisionsGateway, withApiKey: boolean) {
  const store = new MemoryStore();
  const titleRepository = new TitleRepository(store);
  await titleRepository.saveTitle(createFalconTitle());
  const apiKeyRepository = new ApiKeyRepository(store);
  if (withApiKey) {
    await apiKeyRepository.saveApiKey('test-key-123456789012345');
  }
  const checker = new PostChecker({
    verdictCache: new VerdictCache(new MemoryStore(), 60000, 100),
    titleRepository,
    apiKeyRepository,
    statsRepository: new StatsRepository(store),
    recentlyHiddenRepository: new RecentlyHiddenRepository(store),
    imageDownloader: new ImageDownloader(),
    requestQueue: new RequestQueue(2),
    decisions,
    decisionRule: new LeaksAndSpoilersRule(),
  });
  return { checker, titleRepository };
}

describe('PostChecker', () => {
  const filter = new LocalFilter([createFalconTitle()]);
  const spoilerPost = Post.create('x.com', 'bro the dad was behind everything #FalconMovie', [], null);

  it('hides a spoiler and remembers the verdict', async () => {
    const decisions = new FakeDecisions(SPOILER_ANSWERS);
    const { checker } = await createChecker(decisions, true);
    const signal = new AbortController().signal;

    const first = await checker.checkPost(spoilerPost, filter.check(spoilerPost), 0, signal);
    expect(first.shouldHide()).toBe(true);
    expect(first.data.reason).toBe('spoiler');

    const second = await checker.checkPost(spoilerPost, filter.check(spoilerPost), 0, signal);
    expect(second.data.source).toBe('cache');
    expect(decisions.calls).toBe(1);
  });

  it('shows unrelated text posts without calling the AI', async () => {
    const decisions = new FakeDecisions(SPOILER_ANSWERS);
    const { checker } = await createChecker(decisions, true);
    const post = Post.create('x.com', 'Best biryani in town', [], null);

    const verdict = await checker.checkPost(post, filter.check(post), 0, new AbortController().signal);
    expect(verdict.shouldHide()).toBe(false);
    expect(decisions.calls).toBe(0);
  });

  it('reports a failure instead of guessing when the AI fails', async () => {
    const decisions = new FakeDecisions(SPOILER_ANSWERS);
    decisions.shouldFail = true;
    const { checker } = await createChecker(decisions, true);
    const signal = new AbortController().signal;

    const verdict = await checker.checkPost(spoilerPost, filter.check(spoilerPost), 0, signal);
    expect(verdict.hasFailed()).toBe(true);
    expect(verdict.describe()).toBe('AI is down');

    decisions.shouldFail = false;
    const retried = await checker.checkPost(spoilerPost, filter.check(spoilerPost), 0, signal);
    expect(retried.shouldHide()).toBe(true);
    expect(decisions.calls).toBe(2);
  });

  it('reports a failure without an API key and does not call the AI', async () => {
    const decisions = new FakeDecisions(SPOILER_ANSWERS);
    const { checker } = await createChecker(decisions, false);

    const verdict = await checker.checkPost(spoilerPost, filter.check(spoilerPost), 0, new AbortController().signal);
    expect(verdict.hasFailed()).toBe(true);
    expect(decisions.calls).toBe(0);
  });
});
