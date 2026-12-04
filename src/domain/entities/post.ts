import { hashText } from '../../shared/hash';
import { MediaItem, type MediaItemData } from './media-item';

export interface PostData {
  key: string;
  site: string;
  text: string;
  media: MediaItemData[];
}

export class Post {
  key: string;
  site: string;
  text: string;
  media: MediaItem[];

  constructor(key: string, site: string, text: string, media: MediaItem[]) {
    this.key = key;
    this.site = site;
    this.text = text;
    this.media = media;
  }

  static create(site: string, text: string, media: MediaItem[], postId: string | null): Post {
    const cleanText = text.replace(/\s+/g, ' ').trim();
    let identity = postId;
    if (!identity) {
      const imageUrls = media.map((item) => item.imageUrl).join('|');
      identity = cleanText + '|' + imageUrls;
    }
    const key = hashText(site + '|' + identity);
    return new Post(key, site, cleanText, media);
  }

  static fromData(data: PostData): Post {
    const media = data.media.map((item) => MediaItem.fromData(item));
    return new Post(data.key, data.site, data.text, media);
  }

  hasMedia(): boolean {
    return this.media.length > 0;
  }

  shortText(maxCharacters: number): string {
    if (this.text.length <= maxCharacters) {
      return this.text;
    }
    return this.text.slice(0, maxCharacters) + '…';
  }

  imageUrls(): string[] {
    return this.media.map((item) => item.imageUrl);
  }

  toData(): PostData {
    return {
      key: this.key,
      site: this.site,
      text: this.text,
      media: this.media.map((item) => item.toData()),
    };
  }
}
