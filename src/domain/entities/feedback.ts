import type { VerdictData } from './verdict';

export interface FeedbackData {
  postKey: string;
  userSays: 'not-a-leak';
  previousVerdict: VerdictData | null;
  givenAt: number;
}

export class Feedback {
  data: FeedbackData;

  constructor(data: FeedbackData) {
    this.data = data;
  }

  static notALeak(postKey: string, previousVerdict: VerdictData | null): Feedback {
    return new Feedback({ postKey, userSays: 'not-a-leak', previousVerdict, givenAt: Date.now() });
  }

  toData(): FeedbackData {
    return { ...this.data };
  }
}
