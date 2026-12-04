import { TitleProfile } from '../src/domain/entities/title-profile';
import type { KeyValueStore } from '../src/domain/ports/key-value-store';

export class MemoryStore implements KeyValueStore {
  values = new Map<string, unknown>();

  async read(key: string): Promise<unknown> {
    return this.values.get(key) ?? null;
  }

  async write(key: string, value: unknown): Promise<void> {
    this.values.set(key, structuredClone(value));
  }

  async delete(key: string): Promise<void> {
    this.values.delete(key);
  }
}

export function createFalconTitle(): TitleProfile {
  return new TitleProfile({
    ...TitleProfile.createEmpty().data,
    id: 'title_falcon',
    name: 'Project Falcon',
    year: 2026,
    otherNames: ['Falcon 2026', 'प्रोजेक्ट फाल्कन'],
    hashtags: ['#FalconMovie'],
    cast: ['Ravi (Arjun Mehta)', 'Asha (Nila Rao)'],
    aiSpoilers: ['Commander Dev is the real villain'],
    leakPhrases: ['Falcon HDCAM', 'camrip', 'full movie download', 'link in bio'],
    spoilerPhrases: ['ending', 'final scene', 'twist'],
  });
}

