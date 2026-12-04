import type { Verdict } from './verdict';

export interface DailyStatsData {
  date: string;
  checked: number;
  hidden: number;
  aiChecks: number;
}

export class DailyStats {
  data: DailyStatsData;

  constructor(data: DailyStatsData) {
    this.data = data;
  }

  static forToday(storedData: DailyStatsData | null): DailyStats {
    const today = getTodayText();
    if (storedData && storedData.date === today) {
      return new DailyStats(storedData);
    }
    return new DailyStats({ date: today, checked: 0, hidden: 0, aiChecks: 0 });
  }

  addVerdict(verdict: Verdict): DailyStats {
    const updated = { ...this.data };
    updated.checked = updated.checked + 1;
    if (verdict.shouldHide()) {
      updated.hidden = updated.hidden + 1;
    }
    if (verdict.data.source === 'ai') {
      updated.aiChecks = updated.aiChecks + 1;
    }
    return new DailyStats(updated);
  }

  toData(): DailyStatsData {
    return { ...this.data };
  }
}

export function getTodayText(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}
