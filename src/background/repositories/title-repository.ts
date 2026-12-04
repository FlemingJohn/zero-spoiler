import { TitleProfile, type TitleProfileData } from '../../domain/entities/title-profile';
import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../../shared/constants';

export class TitleRepository {
  store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async listTitles(): Promise<TitleProfile[]> {
    const storedTitles = (await this.store.read(STORAGE_KEYS.titles)) as TitleProfileData[] | null;
    if (!storedTitles) {
      return [];
    }
    return storedTitles.map((titleData) => new TitleProfile(titleData));
  }

  async findTitle(titleId: string): Promise<TitleProfile | null> {
    const titles = await this.listTitles();
    for (const title of titles) {
      if (title.id === titleId) {
        return title;
      }
    }
    return null;
  }

  async saveTitle(profile: TitleProfile): Promise<void> {
    const titles = await this.listTitles();
    const otherTitles = titles.filter((title) => title.id !== profile.id);
    otherTitles.push(profile);
    await this.writeTitles(otherTitles);
  }

  async removeTitle(titleId: string): Promise<void> {
    const titles = await this.listTitles();
    const remainingTitles = titles.filter((title) => title.id !== titleId);
    await this.writeTitles(remainingTitles);
  }

  async writeTitles(titles: TitleProfile[]): Promise<void> {
    const titlesData = titles.map((title) => title.toData());
    await this.store.write(STORAGE_KEYS.titles, titlesData);
  }
}
