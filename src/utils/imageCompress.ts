const MAX_DIMENSION_PX = 1600;
const COMPRESSION_QUALITY = 0.82;
const SKIP_BELOW_BYTES = 180 * 1024;

/**
 * Compresses camera photos client-side before upload so mobile shots fit easily
 * under the 5 MB Storage limit. Falls back cleanly to the original file if
 * canvas/ImageBitmap APIs are unavailable (e.g., older browsers or test DOMs).
 */
export async function compressPropertyImage(file: File): Promise<File> {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !file.type.startsWith('image/') ||
    file.size <= SKIP_BELOW_BYTES
  ) {
    return file;
  }

  let source: ImageBitmap | HTMLImageElement | null = null;
  let width = 0;
  let height = 0;
  let objectUrl: string | null = null;

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl!;
      });
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
    }

    if (!width || !height) return file;

    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(source, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', COMPRESSION_QUALITY);
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'property-photo';
    return new File([blob], `${baseName}.webp`, {
      type: blob.type || 'image/webp',
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    if (source && 'close' in source && typeof source.close === 'function') {
      source.close();
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
