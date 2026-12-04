import { normalizeSite } from '../domain/entities/settings';

const SUPPORTED_SITES = ['x.com', 'instagram.com'];

export async function findCurrentSite(): Promise<string | null> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs[0];
  if (!activeTab || !activeTab.url) {
    return null;
  }
  const site = normalizeSite(new URL(activeTab.url).hostname);
  if (SUPPORTED_SITES.includes(site)) {
    return site;
  }
  return null;
}
