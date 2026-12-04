import type { RecentlyHiddenItem } from '../../domain/entities/recently-hidden-item';
import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { RECENTLY_HIDDEN_MAX, STORAGE_KEYS } from '../../shared/constants';

export class RecentlyHiddenRepository {
  store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async listItems(): Promise<RecentlyHiddenItem[]> {
    const storedItems = (await this.store.read(STORAGE_KEYS.recentlyHidden)) as RecentlyHiddenItem[] | null;
    return storedItems ?? [];
  }

  async addItem(item: RecentlyHiddenItem): Promise<void> {
    const items = await this.listItems();
    items.unshift(item);
    await this.store.write(STORAGE_KEYS.recentlyHidden, items.slice(0, RECENTLY_HIDDEN_MAX));
  }
}
