import { TitleProfile, type TitleProfileData } from '../../domain/entities/title-profile';
import type { ResearchStep } from '../../shared/messages';
import type { ProfileChecker } from './profile-checker';
import type { ProfileWriter } from './profile-writer';
import type { WikipediaSource } from './wikipedia-source';

export class TitleResearch {
  wikipediaSource: WikipediaSource;
  profileWriter: ProfileWriter;
  profileChecker: ProfileChecker;

  constructor(wikipediaSource: WikipediaSource, profileWriter: ProfileWriter, profileChecker: ProfileChecker) {
    this.wikipediaSource = wikipediaSource;
    this.profileWriter = profileWriter;
    this.profileChecker = profileChecker;
  }

  async researchTitle(pageTitle: string, reportProgress: (step: ResearchStep) => void): Promise<TitleProfileData> {
    reportProgress('reading');
    const article = await this.wikipediaSource.readArticle(pageTitle);

    reportProgress('writing');
    const written = await this.profileWriter.writeProfile(article);

    reportProgress('checking');
    const checkedDraft = await this.profileChecker.checkDraft(written.draft, article.summary);

    reportProgress('done');
    const profile = TitleProfile.createEmpty().copyWith({
      name: checkedDraft.officialTitle,
      year: checkedDraft.year,
      status: checkedDraft.status,
      otherNames: checkedDraft.otherNames,
      hashtags: checkedDraft.hashtags,
      cast: checkedDraft.cast,
      aiSpoilers: checkedDraft.spoilers,
      leakPhrases: checkedDraft.leakPhrases,
      spoilerPhrases: checkedDraft.spoilerPhrases,
      wikipediaPage: article.pageTitle,
      writtenByModel: written.modelName,
    });
    return profile.toData();
  }
}
