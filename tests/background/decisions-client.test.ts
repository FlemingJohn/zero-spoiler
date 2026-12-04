import { describe, expect, it } from 'vitest';
import { DecisionsClient } from '../../src/background/ai/decisions-client';
import { HttpClient, type HttpRequestOptions } from '../../src/infra/http-client';

class RecordingHttpClient extends HttpClient {
  lastUrl = '';
  lastOptions: HttpRequestOptions = {};
  reply: unknown;

  constructor(reply: unknown) {
    super();
    this.reply = reply;
  }

  override async requestJson(url: string, options: HttpRequestOptions = {}): Promise<unknown> {
    this.lastUrl = url;
    this.lastOptions = options;
    return this.reply;
  }
}

const QUESTIONS = {
  leak: { instructions: 'Pirated?', options: { yes: 'Yes it is', no: 'No it is not' } },
};

describe('DecisionsClient', () => {
  it('sends choice questions in the Decisions API format and reads the choices back', async () => {
    const http = new RecordingHttpClient({
      answers: { leak: { type: 'choice', choice: 'yes', probabilities: { yes: 0.97, no: 0.03 }, confidence: 0.97 } },
    });
    const client = new DecisionsClient(http, async () => 'test-key', 'gemini-decision-1');

    const answers = await client.decide(
      [
        { type: 'text', text: 'Falcon full movie download' },
        { type: 'image', base64: 'AAAA', mimeType: 'image/jpeg' },
      ],
      QUESTIONS,
    );

    expect(http.lastUrl).toBe('https://generativelanguage.googleapis.com/v1beta/decisions');
    expect(http.lastOptions.headers).toEqual({ 'x-goog-api-key': 'test-key' });
    expect(http.lastOptions.body).toEqual({
      model: 'gemini-decision-1',
      input: [
        { type: 'text', text: 'Falcon full movie download' },
        { type: 'image', data: 'AAAA', mime_type: 'image/jpeg', resolution: 'low' },
      ],
      questions: { leak: { type: 'choice', instructions: 'Pirated?', criteria: { yes: 'Yes it is', no: 'No it is not' } } },
    });
    expect(answers['leak']).toEqual({ choice: 'yes', probabilities: { yes: 0.97, no: 0.03 } });
  });

  it('rejects a reply that leaves a question unanswered', async () => {
    const client = new DecisionsClient(new RecordingHttpClient({ answers: {} }), async () => 'test-key', 'gemini-decision-1');
    await expect(client.decide([{ type: 'text', text: 'x' }], QUESTIONS)).rejects.toThrow('did not answer "leak"');
  });
});
