import type { Feedback, FeedbackData } from '../../domain/entities/feedback';
import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../../shared/constants';

const MAX_FEEDBACK_ITEMS = 1000;

export class FeedbackRepository {
  store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async listFeedback(): Promise<FeedbackData[]> {
    const storedFeedback = (await this.store.read(STORAGE_KEYS.feedback)) as FeedbackData[] | null;
    return storedFeedback ?? [];
  }

  async addFeedback(feedback: Feedback): Promise<void> {
    const allFeedback = await this.listFeedback();
    allFeedback.push(feedback.toData());
    await this.store.write(STORAGE_KEYS.feedback, allFeedback.slice(-MAX_FEEDBACK_ITEMS));
  }
}
