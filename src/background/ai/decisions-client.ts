import type { Answer, DecisionInput, DecisionsGateway, Question } from '../../domain/ports/decisions-gateway';
import type { HttpClient } from '../../infra/http-client';
import { GEMINI_API_URL } from '../../shared/constants';
import { IncompleteAiAnswerError } from '../../shared/errors';

interface ApiAnswer {
  type: string;
  choice?: string;
  probabilities?: Record<string, number>;
}

export class DecisionsClient implements DecisionsGateway {
  httpClient: HttpClient;
  getApiKey: () => Promise<string>;
  modelName: string;

  constructor(httpClient: HttpClient, getApiKey: () => Promise<string>, modelName: string) {
    this.httpClient = httpClient;
    this.getApiKey = getApiKey;
    this.modelName = modelName;
  }

  async decide(input: DecisionInput[], questions: Record<string, Question>, cancelSignal?: AbortSignal): Promise<Record<string, Answer>> {
    const apiInput = input.map(convertInputForApi);

    const apiQuestions: Record<string, object> = {};
    for (const [questionName, question] of Object.entries(questions)) {
      apiQuestions[questionName] = { type: 'choice', instructions: question.instructions, criteria: question.options };
    }

    const response = (await this.httpClient.requestJson(GEMINI_API_URL + '/decisions', {
      headers: { 'x-goog-api-key': await this.getApiKey() },
      body: { model: this.modelName, input: apiInput, questions: apiQuestions },
      cancelSignal,
    })) as { answers?: Record<string, ApiAnswer> };

    if (!response.answers) {
      throw new IncompleteAiAnswerError('The Decisions API returned no answers.');
    }

    const answers: Record<string, Answer> = {};
    for (const questionName of Object.keys(questions)) {
      const apiAnswer = response.answers[questionName];
      if (!apiAnswer || apiAnswer.type !== 'choice' || apiAnswer.choice === undefined || apiAnswer.probabilities === undefined) {
        throw new IncompleteAiAnswerError('The Decisions API did not answer "' + questionName + '".');
      }
      answers[questionName] = { choice: apiAnswer.choice, probabilities: apiAnswer.probabilities };
    }
    return answers;
  }
}

function convertInputForApi(input: DecisionInput): object {
  if (input.type === 'text') {
    return { type: 'text', text: input.text };
  }
  return { type: 'image', data: input.base64, mime_type: input.mimeType, resolution: 'low' };
}
