import type { HideReason } from './verdict';

export interface RecentlyHiddenItem {
  reason: HideReason;
  titleName: string | null;
  site: string;
  hiddenAt: number;
}

export function describeTimeAgo(timestamp: number): string {
  const minutes = Math.round((Date.now() - timestamp) / 60000);
  if (minutes < 1) {
    return 'just now';
  }
  if (minutes < 60) {
    return minutes + ' min ago';
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return hours + ' h ago';
  }
  const days = Math.round(hours / 24);
  return days + ' d ago';
}
