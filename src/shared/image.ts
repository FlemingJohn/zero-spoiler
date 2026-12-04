export interface ResizedImage {
  base64: string;
  width: number;
  height: number;
}

export async function resizeImageToJpeg(imageBlob: Blob, maxPixels: number): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(imageBlob);
  const largestSide = Math.max(bitmap.width, bitmap.height);
  const scale = Math.min(1, maxPixels / largestSide);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Canvas is not available.');
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const jpegBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
  const base64 = await convertBlobToBase64(jpegBlob);
  return { base64, width, height };
}

export async function convertBlobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binaryText = '';
  const chunkSize = 32768;
  for (let start = 0; start < bytes.length; start += chunkSize) {
    const chunk = bytes.subarray(start, start + chunkSize);
    binaryText += String.fromCharCode(...chunk);
  }
  return btoa(binaryText);
}
