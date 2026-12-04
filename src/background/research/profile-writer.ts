import type { JsonGenerator } from '../../domain/ports/json-generator';
import { cleanDraft, PROFILE_DRAFT_SCHEMA, type ProfileDraft } from '../../domain/services/profile-draft';
import type { ArticleText } from './wikipedia-source';

export interface WrittenProfile {
  draft: ProfileDraft;
  modelName: string;
}

export class ProfileWriter {
  jsonGenerator: JsonGenerator;

  constructor(jsonGenerator: JsonGenerator) {
    this.jsonGenerator = jsonGenerator;
  }

  async writeProfile(article: ArticleText): Promise<WrittenProfile> {
    const prompt = buildProfilePrompt(article);
    const generated = await this.jsonGenerator.generateJson(prompt, PROFILE_DRAFT_SCHEMA);
    return { draft: cleanDraft(generated.value), modelName: generated.modelName };
  }
}

export function buildProfilePrompt(article: ArticleText): string {
  const otherLanguageLines: string[] = [];
  for (const otherTitle of article.otherLanguageTitles) {
    otherLanguageLines.push(otherTitle.language + ': ' + otherTitle.title);
  }
  const otherLanguageText = otherLanguageLines.length > 0 ? otherLanguageLines.join('; ') : 'none';

  return [
    'You build spoiler-protection profiles for a browser extension that hides leaks and spoilers of a film or series on social media.',
    'Read the Wikipedia article about "' + article.pageTitle + '" and return JSON with:',
    '- officialTitle, year, status (released | upcoming | unknown)',
    '- otherNames: short names, abbreviations, production codenames and the other-language titles listed below',
    '- hashtags: hashtags used for THIS title only (not the franchise, genre or actors)',
    '- cast: up to 12 main roles as "Character (Actor)"',
    '- spoilers: up to 10 key plot reveals (twists, deaths, the ending, surprise appearances), one fact per item, written plainly; empty if the plot is not public',
    '- leakPhrases: up to 20 words and phrases people use when sharing pirated copies, in English and in the original languages of this title. Include piracy slang that works without the title (e.g. "camrip", "HDCAM", "full movie download", "link in bio") and phrases with the title.',
    '- spoilerPhrases: up to 20 short words and phrases people use when posting spoilers, in English and in the original languages of this title (e.g. "ending", "post-credit scene", "twist", "dies"). No actual plot facts here.',
    'Names, cast and spoilers must come only from the article. Do not invent facts about the title.',
    '',
    'Other-language titles: ' + otherLanguageText,
    '',
    'ARTICLE:',
    article.text,
  ].join('\n');
}
