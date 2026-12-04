import { InstagramAdapter } from './instagram-adapter';
import type { SiteAdapter } from './site-adapter';
import { XAdapter } from './x-adapter';

export function pickSiteAdapter(hostname: string): SiteAdapter | null {
  if (hostname === 'x.com' || hostname.endsWith('.x.com') || hostname === 'twitter.com' || hostname.endsWith('.twitter.com')) {
    return new XAdapter();
  }
  if (hostname === 'instagram.com' || hostname.endsWith('.instagram.com')) {
    return new InstagramAdapter();
  }
  return null;
}
