import { Settings, type SettingsData } from '../../domain/entities/settings';
import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../../shared/constants';

export class SettingsRepository {
  store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async loadSettings(): Promise<Settings> {
    const storedData = (await this.store.read(STORAGE_KEYS.settings)) as Partial<SettingsData> | null;
    return Settings.fromStoredData(storedData);
  }

  async saveSettings(settings: Settings): Promise<void> {
    await this.store.write(STORAGE_KEYS.settings, settings.toData());
  }
}
