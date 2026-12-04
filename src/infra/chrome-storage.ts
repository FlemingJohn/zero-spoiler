import type { KeyValueStore } from '../domain/ports/key-value-store';

export type StorageArea = 'local' | 'session';

export class ChromeStorage implements KeyValueStore {
  areaName: StorageArea;

  constructor(areaName: StorageArea) {
    this.areaName = areaName;
  }

  getArea(): chrome.storage.StorageArea {
    if (this.areaName === 'session') {
      return chrome.storage.session;
    }
    return chrome.storage.local;
  }

  async read(key: string): Promise<unknown> {
    const stored = await this.getArea().get(key);
    return stored[key] ?? null;
  }

  async write(key: string, value: unknown): Promise<void> {
    await this.getArea().set({ [key]: value });
  }

  async delete(key: string): Promise<void> {
    await this.getArea().remove(key);
  }

  watch(key: string, onChange: (newValue: unknown) => void): void {
    chrome.storage.onChanged.addListener((changes, changedAreaName) => {
      if (changedAreaName !== this.areaName) {
        return;
      }
      const change = changes[key];
      if (change) {
        onChange(change.newValue ?? null);
      }
    });
  }
}
