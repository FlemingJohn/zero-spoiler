import type { AiAnswers } from '../entities/ai-answers';
import type { TitleProfile } from '../entities/title-profile';
import { Verdict, type TitleReference } from '../entities/verdict';

export interface DecisionRule {
  decide(postKey: string, answers: AiAnswers, titles: TitleProfile[]): Verdict;
}

export class LeaksAndSpoilersRule implements DecisionRule {
  decide(postKey: string, answers: AiAnswers, titles: TitleProfile[]): Verdict {
    if (!answers.isAboutProtectedTitle()) {
      return Verdict.show(postKey, 'ai');
    }

    const title = titles.find((candidate) => candidate.id === answers.chosenTitleId());
    if (!title) {
      throw new Error('The AI chose a title that is not protected: ' + answers.chosenTitleId());
    }
    const titleReference: TitleReference = { id: title.id, name: title.name };
    const titleProbability = answers.data.title.probability;

    if (answers.isLeak()) {
      const reason = answers.data.contentType.choice === 'piracy_link' ? 'piracy_link' : 'leaked_footage';
      const confidence = Math.min(titleProbability, answers.data.contentType.probability);
      return Verdict.hide(postKey, reason, titleReference, confidence);
    }

    if (answers.isSpoiler()) {
      let spoilerProbability = answers.data.plotReveal.probability;
      if (answers.data.contentType.choice === 'spoiler') {
        spoilerProbability = Math.max(spoilerProbability, answers.data.contentType.probability);
      }
      const confidence = Math.min(titleProbability, spoilerProbability);
      return Verdict.hide(postKey, 'spoiler', titleReference, confidence);
    }

    return Verdict.show(postKey, 'ai');
  }
}
