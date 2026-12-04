import { MediaItem } from '../../domain/entities/media-item';
import { Post } from '../../domain/entities/post';
import { SiteAdapter, type FoundPost } from './site-adapter';

export class XAdapter extends SiteAdapter {
  siteName = 'x.com';
  postSelector = 'article[data-testid="tweet"]';

  readPost(postElement: Element): FoundPost | null {
    const textBox = postElement.querySelector<HTMLElement>('[data-testid="tweetText"]');
    const text = textBox ? textBox.innerText : '';

    const media: MediaItem[] = [];
    const mediaBoxes: HTMLElement[] = [];

    postElement.querySelectorAll<HTMLElement>('[data-testid="tweetPhoto"]').forEach((photoBox) => {
      const image = photoBox.querySelector('img');
      if (image && image.src) {
        media.push(new MediaItem('image', useSmallImageSize(image.src)));
        mediaBoxes.push(photoBox);
      }
    });

    postElement.querySelectorAll<HTMLElement>('[data-testid="videoPlayer"]').forEach((videoBox) => {
      const video = videoBox.querySelector('video');
      if (video && video.poster) {
        media.push(new MediaItem('video', video.poster));
      }
      mediaBoxes.push(videoBox);
    });

    postElement.querySelectorAll<HTMLImageElement>('[data-testid="card.wrapper"] img').forEach((cardImage) => {
      const cardBox = cardImage.parentElement;
      if (cardBox && cardImage.src) {
        media.push(new MediaItem('image', cardImage.src));
        mediaBoxes.push(cardBox);
      }
    });

    if (text === '' && media.length === 0) {
      return null;
    }

    const post = Post.create(this.siteName, text, media, findStatusId(postElement));
    return { post, mediaBoxes, textBox };
  }
}

function findStatusId(postElement: Element): string | null {
  const timeElement = postElement.querySelector('a[href*="/status/"] time');
  const link = timeElement ? timeElement.closest('a') : null;
  if (!link) {
    return null;
  }
  const match = (link.getAttribute('href') ?? '').match(/\/status\/(\d+)/);
  return match && match[1] ? 'status-' + match[1] : null;
}

function useSmallImageSize(imageUrl: string): string {
  const url = new URL(imageUrl);
  if (url.hostname === 'pbs.twimg.com' && url.searchParams.has('name')) {
    url.searchParams.set('name', 'small');
  }
  return url.toString();
}
