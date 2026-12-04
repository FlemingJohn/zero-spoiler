import type { DecisionsGateway } from '../../domain/ports/decisions-gateway';
import type { ProfileDraft } from '../../domain/services/profile-draft';
import { buildProfileQuestions, removeRejectedItems } from '../../domain/services/profile-questions';

export class ProfileChecker {
  decisions: DecisionsGateway;

  constructor(decisions: DecisionsGateway) {
    this.decisions = decisions;
  }

  async checkDraft(draft: ProfileDraft, articleSummary: string): Promise<ProfileDraft> {
    const questions = buildProfileQuestions(draft);
    if (Object.keys(questions).length === 0) {
      return draft;
    }

    let context = 'Film or series: ' + draft.officialTitle;
    if (draft.year) {
      context += ' (' + draft.year + ')';
    }
    context += '. ' + articleSummary;

    const answers = await this.decisions.decide([{ type: 'text', text: context }], questions);
    return removeRejectedItems(draft, answers);
  }
}
