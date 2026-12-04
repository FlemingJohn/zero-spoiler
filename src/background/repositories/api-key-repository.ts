import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../../shared/constants';
import { MissingApiKeyError } from '../../shared/errors';

export class ApiKeyRepository {
  store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async getApiKey(): Promise<string> {
    const storedKey = await this.store.read(STORAGE_KEYS.apiKey);
    if (typeof storedKey === 'string') {
      return storedKey;
    }
    return '';
  }

  async getRequiredApiKey(): Promise<string> {
    const apiKey = await this.getApiKey();
    if (apiKey === '') {
      throw new MissingApiKeyError();
    }
    return apiKey;
  }

  async hasApiKey(): Promise<boolean> {
    const apiKey = await this.getApiKey();
    return apiKey !== '';
  }

  async saveApiKey(apiKey: string): Promise<void> {
    await this.store.write(STORAGE_KEYS.apiKey, apiKey.trim());
  }
}
