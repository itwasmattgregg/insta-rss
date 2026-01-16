import imageCompression from 'browser-image-compression';
import type { ImageProcessOptions, ProcessedImage } from '../types';

/**
 * Process an image file: resize, compress, and strip EXIF
 */
export async function processImage(
  file: File,
  options: ImageProcessOptions = {}
): Promise<ProcessedImage> {
  const {
    maxWidth = 1080,
    maxHeight = 1080,
    quality = 0.8,
    format = 'image/jpeg',
  } = options;

  // Use browser-image-compression which handles resizing, compression, and EXIF stripping
  const compressedFile = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: Math.max(maxWidth, maxHeight),
    useWebWorker: true,
    fileType: format,
    initialQuality: quality,
    exifOrientation: 1, // Strip EXIF orientation
    preserveExif: false, // Don't preserve EXIF data
  });

  // Get image dimensions
  const img = await createImageBitmap(compressedFile);
  const width = img.width;
  const height = img.height;
  img.close();

  // Generate unique filename: timestamp-hash.jpg
  const timestamp = Date.now();
  const hash = await generateHash(file.name + timestamp);
  const extension = format.split('/')[1] || 'jpg';
  const filename = `${timestamp}-${hash}.${extension}`;

  return {
    file: compressedFile,
    filename,
    width,
    height,
    size: compressedFile.size,
  };
}

/**
 * Generate a simple hash from a string
 */
async function generateHash(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').substring(0, 8);
}

/**
 * Convert a file to base64 data URL (for preview)
 */
export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}