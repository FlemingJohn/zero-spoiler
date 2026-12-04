import { IncompleteAiAnswerError } from '../../shared/errors';
import { AiAnswers, NO_PLOT_REVEAL, NOT_ABOUT_ANY_TITLE, REVEALS_PLOT, type ChosenOption } from '../entities/ai-answers';
import type { TitleProfile } from '../entities/title-profile';
import type { Answer, Question } from '../ports/decisions-gateway';

const CONTENT_TYPE_OPTIONS: Record<string, string> = {
  leaked_footage: 'Shares leaked or pirated footage: frames or clips of the film itself, cam or screen recordings, unreleased scenes',
  piracy_link: 'Offers or points to downloads or streams of the full film: links, torrents, "link in bio", Telegram or Drive links',
  spoiler: 'Reveals plot points, twists, deaths or the ending',
  official_promo: 'Official trailer, poster, press still or studio marketing',
  discussion: 'Hype, reviews, news or opinions without spoilers or leaked footage',
  unrelated: 'Not about a film or series',
};

export function buildPostQuestions(titles: TitleProfile[]): Record<string, Question> {
  const titleOptions: Record<string, string> = {};
  for (const title of titles) {
    let description = 'The post is about "' + title.name + '"';
    if (title.data.year) {
      description += ' (' + title.data.year + ')';
    }
    titleOptions[title.id] = description;
  }
  titleOptions[NOT_ABOUT_ANY_TITLE] = 'The post is not about any protected title';

  return {
    which_title: {
      instructions:
        'Which of the protected titles is this social media post about? Use titles, other names, hashtags, characters, cast, plot details and the reference stills given in the input.',
      options: titleOptions,
    },
    content_type: {
      instructions: 'What kind of content is this social media post?',
      options: { ...CONTENT_TYPE_OPTIONS },
    },
    plot_reveal: {
      instructions:
        'Does the post reveal, in any wording, any secret spoiler listed for a protected title, or another major plot reveal of a protected title (twist, death, ending)?',
      options: {
        [REVEALS_PLOT]: 'Yes: the post reveals or clearly hints at a plot reveal of a protected title',
        [NO_PLOT_REVEAL]: 'No: the post reveals no plot reveal of a protected title',
      },
    },
  };
}

export function readPostAnswers(answers: Record<string, Answer>): AiAnswers {
  return new AiAnswers({
    title: readChosenOption(answers, 'which_title'),
    contentType: readChosenOption(answers, 'content_type'),
    plotReveal: readChosenOption(answers, 'plot_reveal'),
  });
}

function readChosenOption(answers: Record<string, Answer>, questionName: string): ChosenOption {
  const answer = answers[questionName];
  if (!answer) {
    throw new IncompleteAiAnswerError('The AI did not answer "' + questionName + '".');
  }
  const probability = answer.probabilities[answer.choice];
  if (probability === undefined) {
    throw new IncompleteAiAnswerError('The AI answer for "' + questionName + '" has no probability for its choice.');
  }
  return { choice: answer.choice, probability };
}
