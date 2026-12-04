import type { HttpClient } from '../../infra/http-client';
import { WIKIPEDIA_API_URL, WIKIPEDIA_MAX_CHARACTERS } from '../../shared/constants';

export interface OtherLanguageTitle {
  language: string;
  title: string;
}

export interface ArticleText {
  pageTitle: string;
  summary: string;
  text: string;
  otherLanguageTitles: OtherLanguageTitle[];
}

interface WikipediaPageResponse {
  query?: {
    pages?: Array<{
      title: string;
      extract?: string;
      missing?: boolean;
      langlinks?: Array<{ lang: string; title: string }>;
    }>;
  };
}

const USEFUL_LANGUAGES = ['hi', 'ta', 'te', 'ml', 'kn', 'bn', 'mr', 'gu', 'pa', 'ur', 'ja', 'ko', 'zh', 'es', 'fr', 'de', 'pt', 'it', 'ru', 'ar', 'tr', 'id'];
const IMPORTANT_SECTIONS = ['plot', 'synopsis', 'premise', 'story', 'summary', 'cast', 'characters', 'episodes'];

export class WikipediaSource {
  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  async readArticle(pageTitle: string): Promise<ArticleText> {
    const url =
      WIKIPEDIA_API_URL +
      '?action=query&prop=extracts|langlinks&explaintext=1&redirects=1&lllimit=200&format=json&formatversion=2&origin=*' +
      '&titles=' + encodeURIComponent(pageTitle);
    const response = (await this.httpClient.requestJson(url, {
      headers: { 'Api-User-Agent': 'ZeroSpoiler/0.1' },
    })) as WikipediaPageResponse;

    const page = response.query?.pages?.[0];
    if (!page || page.missing || !page.extract) {
      throw new Error('Could not read "' + pageTitle + '" on Wikipedia.');
    }

    const otherLanguageTitles: OtherLanguageTitle[] = [];
    for (const link of page.langlinks ?? []) {
      if (USEFUL_LANGUAGES.includes(link.lang)) {
        otherLanguageTitles.push({ language: link.lang, title: link.title });
      }
    }

    return {
      pageTitle: page.title,
      summary: findFirstParagraph(page.extract),
      text: putImportantSectionsFirst(page.extract, WIKIPEDIA_MAX_CHARACTERS),
      otherLanguageTitles,
    };
  }
}

function findFirstParagraph(articleText: string): string {
  const lines = articleText.split('\n');
  for (const line of lines) {
    if (line.trim().length > 40) {
      return line.slice(0, 600);
    }
  }
  return '';
}

export function putImportantSectionsFirst(articleText: string, maxCharacters: number): string {
  const sections = articleText.split(/\n(?===+[^=\n]+==+)/);
  const introduction = sections[0] ?? '';
  const importantSections: string[] = [];
  const otherSections: string[] = [];

  for (const section of sections.slice(1)) {
    const heading = section.replace(/^=+\s*/, '').toLowerCase();
    let isImportant = false;
    for (const name of IMPORTANT_SECTIONS) {
      if (heading.startsWith(name)) {
        isImportant = true;
      }
    }
    if (isImportant) {
      importantSections.push(section.trim());
    } else {
      otherSections.push(section.trim());
    }
  }

  let result = introduction.trim();
  for (const section of [...importantSections, ...otherSections]) {
    if (result.length >= maxCharacters) {
      break;
    }
    result += '\n\n' + section;
  }
  return result.slice(0, maxCharacters);
}
