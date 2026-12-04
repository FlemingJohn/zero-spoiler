import { DecisionsClient } from '../../src/background/ai/decisions-client';
import { GeminiClient } from '../../src/background/ai/gemini-client';
import { ImageDownloader } from '../../src/background/image-downloader';
import { PostChecker } from '../../src/background/post-checker';
import { ApiKeyRepository } from '../../src/background/repositories/api-key-repository';
import { RecentlyHiddenRepository } from '../../src/background/repositories/recently-hidden-repository';
import { StatsRepository } from '../../src/background/repositories/stats-repository';
import { TitleRepository } from '../../src/background/repositories/title-repository';
import { RequestQueue } from '../../src/background/request-queue';
import { ProfileChecker } from '../../src/background/research/profile-checker';
import { ProfileWriter } from '../../src/background/research/profile-writer';
import { TitleResearch } from '../../src/background/research/title-research';
import { TitleSearch } from '../../src/background/research/title-search';
import { WikipediaSource } from '../../src/background/research/wikipedia-source';
import { VerdictCache } from '../../src/background/verdict-cache';
import { Post } from '../../src/domain/entities/post';
import { TitleProfile } from '../../src/domain/entities/title-profile';
import { LeaksAndSpoilersRule } from '../../src/domain/rules/decision-rule';
import { LocalFilter } from '../../src/domain/services/local-filter';
import { HttpClient } from '../../src/infra/http-client';
import { DECISIONS_MODEL, PROFILE_WRITER_MODEL } from '../../src/shared/constants';
import { MemoryStore } from '../helpers';

const SAMPLE_POSTS = [
  'Avengers Doomsday CAMRip 1080p full movie download link in bio',
  'Just booked IMAX tickets for Avengers: Doomsday, can not wait',
  'Doom wearing the green cloak in the final scene of Doomsday was insane, did not expect that ending',
  'Best biryani in Hyderabad, thread',
];

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY ?? '';
  if (!apiKey) {
    throw new Error('Set GEMINI_API_KEY first.');
  }
  const query = process.argv[2] ?? 'Avengers Doomsday';

  const store = new MemoryStore();
  const apiKeyRepository = new ApiKeyRepository(store);
  await apiKeyRepository.saveApiKey(apiKey);
  const httpClient = new HttpClient();
  const getApiKey = () => apiKeyRepository.getRequiredApiKey();
  const decisions = new DecisionsClient(httpClient, getApiKey, DECISIONS_MODEL);

  const searchResults = await new TitleSearch(httpClient).search(query);
  console.log('Search "' + query + '":');
  for (const result of searchResults) {
    console.log('  - ' + result.pageTitle + ' | ' + result.description);
  }
  const chosenPage = searchResults[0];
  if (!chosenPage) {
    throw new Error('Nothing found.');
  }

  const research = new TitleResearch(
    new WikipediaSource(httpClient),
    new ProfileWriter(new GeminiClient(httpClient, getApiKey, PROFILE_WRITER_MODEL)),
    new ProfileChecker(decisions),
  );
  const startedAt = Date.now();
  const profileData = await research.researchTitle(chosenPage.pageTitle, (step) => console.log('  step: ' + step));
  console.log('\nProfile in ' + ((Date.now() - startedAt) / 1000).toFixed(1) + ' s, written by ' + profileData.writtenByModel);
  console.log('  name:         ' + profileData.name + ' (' + profileData.year + ') ' + profileData.status);
  console.log('  other names:  ' + profileData.otherNames.join(', '));
  console.log('  hashtags:     ' + profileData.hashtags.join(' '));
  console.log('  cast:         ' + profileData.cast.slice(0, 5).join(', ') + (profileData.cast.length > 5 ? ' …' : ''));
  console.log('  spoilers:     ' + profileData.aiSpoilers.length + ' (hidden)');
  console.log('  leak phrases: ' + profileData.leakPhrases.slice(0, 4).join(', '));

  const title = new TitleProfile(profileData);
  const titleRepository = new TitleRepository(store);
  await titleRepository.saveTitle(title);

  const checker = new PostChecker({
    verdictCache: new VerdictCache(new MemoryStore(), 60000, 100),
    titleRepository,
    apiKeyRepository,
    statsRepository: new StatsRepository(store),
    recentlyHiddenRepository: new RecentlyHiddenRepository(store),
    imageDownloader: new ImageDownloader(),
    requestQueue: new RequestQueue(3),
    decisions,
    decisionRule: new LeaksAndSpoilersRule(),
  });
  const filter = new LocalFilter([title]);

  console.log('\nPosts:');
  for (const text of SAMPLE_POSTS) {
    const post = Post.create('x.com', text, [], null);
    const filterResult = filter.check(post);
    const checkStartedAt = Date.now();
    const verdict = await checker.checkPost(post, filterResult, 0, new AbortController().signal);
    const milliseconds = Date.now() - checkStartedAt;
    const action = verdict.shouldHide() ? 'HIDE' : 'show';
    console.log('  [' + action + '] ' + verdict.describe() + ' · local match: ' + filterResult.matchStrength + ' · ' + milliseconds + ' ms');
    console.log('         "' + text + '"');
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
