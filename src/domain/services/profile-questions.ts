import { IncompleteAiAnswerError } from '../../shared/errors';
import type { Answer, Question } from '../ports/decisions-gateway';
import type { ProfileDraft } from './profile-draft';

const KEEP = 'yes';
const DROP = 'no';

export function buildProfileQuestions(draft: ProfileDraft): Record<string, Question> {
  let film = '"' + draft.officialTitle + '"';
  if (draft.year) {
    film += ' (' + draft.year + ')';
  }

  const questions: Record<string, Question> = {};

  draft.otherNames.forEach((otherName, index) => {
    questions['otherNames_' + index] = createYesNoQuestion('Do people use "' + otherName + '" to refer to the film or series ' + film + '?');
  });

  draft.hashtags.forEach((hashtag, index) => {
    questions['hashtags_' + index] = createYesNoQuestion(
      'Is the hashtag ' + hashtag + ' used mostly for posts about ' + film +
        ' specifically, rather than a broader franchise, genre, actor or topic?',
    );
  });

  draft.spoilers.forEach((spoiler, index) => {
    questions['spoilers_' + index] = createYesNoQuestion(
      'Is this a real plot reveal of ' + film +
        ' (twist, death, ending, surprise), and not something already shown in its trailers or marketing? "' + spoiler + '"',
    );
  });

  return questions;
}

export function removeRejectedItems(draft: ProfileDraft, answers: Record<string, Answer>): ProfileDraft {
  return {
    ...draft,
    otherNames: keepAcceptedItems(draft.otherNames, 'otherNames', answers),
    hashtags: keepAcceptedItems(draft.hashtags, 'hashtags', answers),
    spoilers: keepAcceptedItems(draft.spoilers, 'spoilers', answers),
  };
}

function createYesNoQuestion(instructions: string): Question {
  return { instructions, options: { [KEEP]: 'Yes', [DROP]: 'No' } };
}

function keepAcceptedItems(items: string[], fieldName: string, answers: Record<string, Answer>): string[] {
  const kept: string[] = [];
  items.forEach((item, index) => {
    const answer = answers[fieldName + '_' + index];
    if (!answer) {
      throw new IncompleteAiAnswerError('The check did not answer for "' + item + '".');
    }
    if (answer.choice === KEEP) {
      kept.push(item);
    }
  });
  return kept;
}
