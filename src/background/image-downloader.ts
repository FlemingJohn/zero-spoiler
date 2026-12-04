import type { ImageInput } from '../domain/ports/decisions-gateway';
import { MAX_IMAGES_PER_POST, POST_IMAGE_MAX_PIXELS } from '../shared/constants';
import { resizeImageToJpeg } from '../shared/image';

const IMAGE_DOWNLOAD_TIMEOUT_MS = 10000;

export class ImageDownloader {
  async downloadPostImages(imageUrls: string[], cancelSignal: AbortSignal): Promise<ImageInput[]> {
    const urlsToDownload = imageUrls.slice(0, MAX_IMAGES_PER_POST);
    const downloads = urlsToDownload.map((imageUrl) => this.downloadImage(imageUrl, cancelSignal));
    return Promise.all(downloads);
  }

  async downloadImage(imageUrl: string, cancelSignal: AbortSignal): Promise<ImageInput> {
    const signal = AbortSignal.any([cancelSignal, AbortSignal.timeout(IMAGE_DOWNLOAD_TIMEOUT_MS)]);
    const response = await fetch(imageUrl, { signal });
    if (!response.ok) {
      throw new Error('Could not download the post image (' + response.status + ').');
    }
    const resized = await resizeImageToJpeg(await response.blob(), POST_IMAGE_MAX_PIXELS);
    return { type: 'image', base64: resized.base64, mimeType: 'image/jpeg' };
  }
}
