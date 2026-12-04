export type MediaKind = 'image' | 'video';

export interface MediaItemData {
  kind: MediaKind;
  imageUrl: string;
}

export class MediaItem {
  kind: MediaKind;
  imageUrl: string;

  constructor(kind: MediaKind, imageUrl: string) {
    this.kind = kind;
    this.imageUrl = imageUrl;
  }

  static fromData(data: MediaItemData): MediaItem {
    return new MediaItem(data.kind, data.imageUrl);
  }

  isVideo(): boolean {
    return this.kind === 'video';
  }

  toData(): MediaItemData {
    return { kind: this.kind, imageUrl: this.imageUrl };
  }
}
