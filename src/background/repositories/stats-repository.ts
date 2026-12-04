import { DailyStats, type DailyStatsData } from '../../domain/entities/daily-stats';
import type { Verdict } from '../../domain/entities/verdict';
import type { KeyValueStore } from '../../domain/ports/key-value-store';
import { STORAGE_KEYS } from '../../shared/constants';

export class StatsRepository {
  store: KeyValueStore;
  currentStats: DailyStats | null = null;
  saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  async getTodayStats(): Promise<DailyStats> {
    let storedData: DailyStatsData | null;
    if (this.currentStats) {
      storedData = this.currentStats.toData();
    } else {
      storedData = (await this.store.read(STORAGE_KEYS.stats)) as DailyStatsData | null;
    }
    this.currentStats = DailyStats.forToday(storedData);
    return this.currentStats;
  }

  async recordVerdict(verdict: Verdict): Promise<void> {
    const todayStats = await this.getTodayStats();
    this.currentStats = todayStats.addVerdict(verdict);
    this.scheduleSave();
  }

  scheduleSave(): void {
    if (this.saveTimer) {
      return;
    }
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      if (this.currentStats) {
        void this.store.write(STORAGE_KEYS.stats, this.currentStats.toData());
      }
    }, 1000);
  }
}
