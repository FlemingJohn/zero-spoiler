import type { GeneratedJson, JsonGenerator } from '../../domain/ports/json-generator';
import type { HttpClient } from '../../infra/http-client';
import { GEMINI_API_URL } from '../../shared/constants';
import { IncompleteAiAnswerError } from '../../shared/errors';

interface GenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
}

export class GeminiClient implements JsonGenerator {
  httpClient: HttpClient;
  getApiKey: () => Promise<string>;
  modelName: string;

  constructor(httpClient: HttpClient, getApiKey: () => Promise<string>, modelName: string) {
    this.httpClient = httpClient;
    this.getApiKey = getApiKey;
    this.modelName = modelName;
  }

  async generateJson(prompt: string, schema: object): Promise<GeneratedJson> {
    const url = GEMINI_API_URL + '/models/' + this.modelName + ':generateContent';
    const response = (await this.httpClient.requestJson(url, {
      headers: { 'x-goog-api-key': await this.getApiKey() },
      body: {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema },
      },
    })) as GenerateContentResponse;

    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) {
      throw new IncompleteAiAnswerError('The AI returned no answer.');
    }

    let answerText = '';
    for (const part of parts) {
      if (!part.thought && part.text) {
        answerText += part.text;
      }
    }

    let value: unknown;
    try {
      value = JSON.parse(answerText);
    } catch {
      throw new IncompleteAiAnswerError('The AI did not return valid JSON.');
    }
    return { value, modelName: this.modelName };
  }
}
