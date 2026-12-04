import { Verdict, type VerdictData } from '../domain/entities/verdict';
import type { KeyValueStore } from '../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../shared/constants';

export class VerdictCache {
  store: KeyValueStore;
  maxAgeMilliseconds: number;
  maxEntries: number;
  verdictsByPostKey: Map<string, VerdictData> | null = null;
  saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(store: KeyValueStore, maxAgeMilliseconds: number, maxEntries: number) {
    this.store = store;
    this.maxAgeMilliseconds = maxAgeMilliseconds;
    this.maxEntries = maxEntries;
  }

  async findVerdict(postKey: string): Promise<Verdict | null> {
    const verdicts = await this.loadVerdicts();
    const verdictData = verdicts.get(postKey);
    if (!verdictData) {
      return null;
    }
    const verdict = new Verdict(verdictData);
    if (verdict.isOlderThan(this.maxAgeMilliseconds)) {
      verdicts.delete(postKey);
      return null;
    }
    return verdict;
  }

  async saveVerdict(verdict: Verdict): Promise<void> {
    const verdicts = await this.loadVerdicts();
    verdicts.delete(verdict.postKey);
    verdicts.set(verdict.postKey, verdict.toData());
    while (verdicts.size > this.maxEntries) {
      const oldestKey = verdicts.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      verdicts.delete(oldestKey);
    }
    this.scheduleSave();
  }

  async clearAll(): Promise<void> {
    const verdicts = await this.loadVerdicts();
    verdicts.clear();
    this.scheduleSave();
  }

  async loadVerdicts(): Promise<Map<string, VerdictData>> {
    if (this.verdictsByPostKey) {
      return this.verdictsByPostKey;
    }
    const storedEntries = (await this.store.read(STORAGE_KEYS.verdictCache)) as Array<[string, VerdictData]> | null;
    if (!this.verdictsByPostKey) {
      this.verdictsByPostKey = new Map(storedEntries ?? []);
    }
    return this.verdictsByPostKey;
  }

  scheduleSave(): void {
    if (this.saveTimer) {
      return;
    }
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      if (this.verdictsByPostKey) {
        void this.store.write(STORAGE_KEYS.verdictCache, Array.from(this.verdictsByPostKey.entries()));
      }
    }, 1000);
  }
}
