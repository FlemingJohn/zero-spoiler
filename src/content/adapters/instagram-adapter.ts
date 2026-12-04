import { MediaItem } from '../../domain/entities/media-item';
import { Post } from '../../domain/entities/post';
import { SiteAdapter, type FoundPost } from './site-adapter';

const MINIMUM_IMAGE_WIDTH = 150;

export class InstagramAdapter extends SiteAdapter {
  siteName = 'instagram.com';
  postSelector = 'article';

  readPost(postElement: Element): FoundPost | null {
    const captionBox = postElement.querySelector<HTMLElement>('h1');
    const text = captionBox ? captionBox.innerText : '';

    const media: MediaItem[] = [];
    const mediaBoxes: HTMLElement[] = [];

    postElement.querySelectorAll('img').forEach((image) => {
      if (!isPostImage(image)) {
        return;
      }
      const imageBox = image.parentElement;
      if (imageBox) {
        media.push(new MediaItem('image', image.currentSrc || image.src));
        mediaBoxes.push(imageBox);
      }
    });

    postElement.querySelectorAll('video').forEach((video) => {
      const videoBox = video.parentElement;
      if (!videoBox) {
        return;
      }
      if (video.poster) {
        media.push(new MediaItem('video', video.poster));
      }
      mediaBoxes.push(videoBox);
    });

    if (text === '' && media.length === 0) {
      return null;
    }

    const post = Post.create(this.siteName, text, media, findPostId(postElement));
    return { post, mediaBoxes, textBox: captionBox };
  }
}

function isPostImage(image: HTMLImageElement): boolean {
  const source = image.currentSrc || image.src;
  const comesFromInstagram = source.includes('cdninstagram') || source.includes('fbcdn');
  const isProfilePicture = (image.alt ?? '').toLowerCase().includes('profile picture');
  const isLargeEnough = image.width >= MINIMUM_IMAGE_WIDTH || image.naturalWidth >= MINIMUM_IMAGE_WIDTH;
  return comesFromInstagram && !isProfilePicture && isLargeEnough;
}

function findPostId(postElement: Element): string | null {
  const link = postElement.querySelector('a[href*="/p/"], a[href*="/reel/"]');
  if (!link) {
    return null;
  }
  const match = (link.getAttribute('href') ?? '').match(/\/(p|reel)\/([^/]+)/);
  return match && match[2] ? 'post-' + match[2] : null;
}
