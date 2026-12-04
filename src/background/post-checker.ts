import type { Post } from '../domain/entities/post';
import type { TitleProfile } from '../domain/entities/title-profile';
import { Verdict } from '../domain/entities/verdict';
import type { DecisionInput, DecisionsGateway } from '../domain/ports/decisions-gateway';
import type { DecisionRule } from '../domain/rules/decision-rule';
import type { FilterResult } from '../domain/services/local-filter';
import { buildPostQuestions, readPostAnswers } from '../domain/services/post-questions';
import { MAX_REFERENCE_STILLS, POST_TEXT_MAX_CHARACTERS } from '../shared/constants';
import { CancelledError, getErrorMessage } from '../shared/errors';
import type { ImageDownloader } from './image-downloader';
import type { ApiKeyRepository } from './repositories/api-key-repository';
import type { RecentlyHiddenRepository } from './repositories/recently-hidden-repository';
import type { StatsRepository } from './repositories/stats-repository';
import type { TitleRepository } from './repositories/title-repository';
import type { RequestQueue } from './request-queue';
import type { VerdictCache } from './verdict-cache';

export interface PostCheckerParts {
  verdictCache: VerdictCache;
  titleRepository: TitleRepository;
  apiKeyRepository: ApiKeyRepository;
  statsRepository: StatsRepository;
  recentlyHiddenRepository: RecentlyHiddenRepository;
  imageDownloader: ImageDownloader;
  requestQueue: RequestQueue;
  decisions: DecisionsGateway;
  decisionRule: DecisionRule;
}

export class PostChecker {
  parts: PostCheckerParts;

  constructor(parts: PostCheckerParts) {
    this.parts = parts;
  }

  async checkPost(post: Post, filterResult: FilterResult, priority: number, cancelSignal: AbortSignal): Promise<Verdict> {
    const cachedVerdict = await this.parts.verdictCache.findVerdict(post.key);
    if (cachedVerdict) {
      return cachedVerdict.withSource('cache');
    }

    const titles = await this.parts.titleRepository.listTitles();
    if (titles.length === 0 || !filterResult.needsAiCheck) {
      return this.finish(post, Verdict.show(post.key, 'filter'));
    }

    const hasApiKey = await this.parts.apiKeyRepository.hasApiKey();
    if (!hasApiKey) {
      return Verdict.failed(post.key, 'Add your Gemini key in the Zero Spoiler popup.');
    }

    try {
      const input = await this.buildInput(post, filterResult, titles, cancelSignal);
      const questions = buildPostQuestions(titles);
      const answers = await this.parts.requestQueue.addJob(
        (jobCancelSignal) => this.parts.decisions.decide(input, questions, jobCancelSignal),
        priority,
        cancelSignal,
      );
      const verdict = this.parts.decisionRule.decide(post.key, readPostAnswers(answers), titles);
      await this.parts.verdictCache.saveVerdict(verdict);
      return this.finish(post, verdict);
    } catch (error) {
      if (error instanceof CancelledError || cancelSignal.aborted) {
        throw new CancelledError();
      }
      return Verdict.failed(post.key, getErrorMessage(error));
    }
  }

  async buildInput(post: Post, filterResult: FilterResult, titles: TitleProfile[], cancelSignal: AbortSignal): Promise<DecisionInput[]> {
    const titleDescriptions = titles.map((title) => title.describeForAi());
    const input: DecisionInput[] = [
      {
        type: 'text',
        text: JSON.stringify({
          site: post.site,
          post_text: post.shortText(POST_TEXT_MAX_CHARACTERS),
          protected_titles: titleDescriptions,
        }),
      },
    ];

    let postImages: DecisionInput[] = [];
    if (post.hasMedia()) {
      postImages = await this.parts.imageDownloader.downloadPostImages(post.imageUrls(), cancelSignal);
    }

    const textNamedNoTitle = filterResult.matchStrength === 'none';
    if (postImages.length > 0 && textNamedNoTitle) {
      this.addReferenceImages(input, titles);
    }

    postImages.forEach((image, index) => {
      input.push({ type: 'text', text: '\nImage ' + (index + 1) + ' of the post:' });
      input.push(image);
    });
    return input;
  }

  addReferenceImages(input: DecisionInput[], titles: TitleProfile[]): void {
    let stillsAdded = 0;
    for (const title of titles) {
      for (const still of title.data.referenceStills) {
        if (stillsAdded >= MAX_REFERENCE_STILLS) {
          break;
        }
        input.push({ type: 'text', text: '\nReference still from "' + title.name + '" (' + still.label + '):' });
        input.push({ type: 'image', base64: still.base64, mimeType: 'image/jpeg' });
        stillsAdded = stillsAdded + 1;
      }
      for (const promo of title.data.promoImages) {
        input.push({ type: 'text', text: '\nApproved official promo for "' + title.name + '" (posts showing this are official_promo):' });
        input.push({ type: 'image', base64: promo.base64, mimeType: 'image/jpeg' });
      }
    }
  }

  async finish(post: Post, verdict: Verdict): Promise<Verdict> {
    await this.parts.statsRepository.recordVerdict(verdict);
    if (verdict.shouldHide() && verdict.data.reason) {
      await this.parts.recentlyHiddenRepository.addItem({
        reason: verdict.data.reason,
        titleName: verdict.data.titleName,
        site: post.site,
        hiddenAt: Date.now(),
      });
    }
    return verdict;
  }
}
