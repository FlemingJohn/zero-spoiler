export type ReferenceImageRole = 'still' | 'promo';

export interface ReferenceImage {
  id: string;
  role: ReferenceImageRole;
  base64: string;
  label: string;
}

export function getImageSizeInKilobytes(image: ReferenceImage): number {
  const bytes = (image.base64.length * 3) / 4;
  return Math.round(bytes / 1024);
}
