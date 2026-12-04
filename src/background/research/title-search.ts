import type { HttpClient } from '../../infra/http-client';
import { WIKIPEDIA_API_URL } from '../../shared/constants';
import type { TitleSearchResult } from '../../shared/messages';

interface WikipediaSearchResponse {
  query?: {
    pages?: Array<{ title: string; index?: number; description?: string }>;
  };
}

const SCREEN_WORDS = ['film', 'movie', 'series', 'show', 'season', 'anime', 'drama', 'miniseries', 'sitcom', 'documentary'];

export class TitleSearch {
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async search(query: string): Promise<TitleSearchResult[]> {
    const trimmedQuery = query.trim();
    if (trimmedQuery.length < 2) {
      return [];
    }

    const url =
      WIKIPEDIA_API_URL +
      '?action=query&generator=search&gsrlimit=8&prop=description&format=json&formatversion=2&origin=*' +
      '&gsrsearch=' + encodeURIComponent(trimmedQuery);
    const response = (await this.httpClient.requestJson(url, {
      headers: { 'Api-User-Agent': 'ZeroSpoiler/0.1' },
    })) as WikipediaSearchResponse;

    const pages = response.query?.pages ?? [];
    pages.sort((first, second) => (first.index ?? 99) - (second.index ?? 99));

    const filmsAndSeries: TitleSearchResult[] = [];
    const otherPages: TitleSearchResult[] = [];
    for (const page of pages) {
      const result = { pageTitle: page.title, description: page.description ?? '' };
      if (isAboutFilmOrSeries(page.title + ' ' + result.description)) {
        filmsAndSeries.push(result);
      } else {
        otherPages.push(result);
      }
    }
    return [...filmsAndSeries, ...otherPages].slice(0, 5);
  }
}

function isAboutFilmOrSeries(text: string): boolean {
  const lowerText = text.toLowerCase();
  for (const word of SCREEN_WORDS) {
    if (lowerText.includes(word)) {
      return true;
    }
  }
  return false;
}
