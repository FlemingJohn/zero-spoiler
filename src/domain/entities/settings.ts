export interface SettingsData {
  enabled: boolean;
  pausedSites: string[];
}

export class Settings {
  data: SettingsData;

  constructor(data: SettingsData) {
    this.data = data;
  }

  static createDefault(): Settings {
    return new Settings({ enabled: true, pausedSites: [] });
  }

  static fromStoredData(storedData: Partial<SettingsData> | null): Settings {
    const defaults = Settings.createDefault().data;
    if (!storedData) {
      return new Settings(defaults);
    }
    return new Settings({
      enabled: storedData.enabled ?? defaults.enabled,
      pausedSites: storedData.pausedSites ?? defaults.pausedSites,
    });
  }

  get enabled(): boolean {
    return this.data.enabled;
  }

  isPausedOn(site: string): boolean {
    return this.data.pausedSites.includes(normalizeSite(site));
  }

  isActiveOn(site: string): boolean {
    return this.data.enabled && !this.isPausedOn(site);
  }

  withEnabled(enabled: boolean): Settings {
    return new Settings({ ...this.data, enabled });
  }

  withPaused(site: string, paused: boolean): Settings {
    const normalizedSite = normalizeSite(site);
    const otherSites = this.data.pausedSites.filter((pausedSite) => pausedSite !== normalizedSite);
    if (paused) {
      otherSites.push(normalizedSite);
    }
    return new Settings({ ...this.data, pausedSites: otherSites });
  }

  toData(): SettingsData {
    return { enabled: this.data.enabled, pausedSites: [...this.data.pausedSites] };
  }
}

export function normalizeSite(site: string): string {
  let result = site.replace(/^www\./, '');
  if (result === 'twitter.com') {
    result = 'x.com';
  }
  return result;
}

export function looksLikeApiKey(apiKey: string): boolean {
  return /^[A-Za-z0-9_-]{20,}$/.test(apiKey.trim());
}
