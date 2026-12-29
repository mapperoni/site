import type { Raster } from "./types.ts";

// Read dimensions before asking the browser to allocate a bitmap. Limit the
// metadata prefix too, so an oversized EXIF block cannot exhaust the worker.
export function imageSize(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const invalid = new Error(
    "Choose a PNG or JPEG with a readable header. Try re-saving the image without metadata.",
  );
  if (
    bytes.length >= 24 &&
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a &&
    view.getUint32(12) === 0x49484452
  )
    return [view.getUint32(16), view.getUint32(20)];
  if (bytes[0] === 255 && bytes[1] === 216) {
    let pos = 2;
    while (pos + 8 < bytes.length && bytes[pos] === 255) {
      if (bytes[pos + 1] === 255) {
        pos++;
        continue;
      }
      const marker = bytes[pos + 1],
        length = view.getUint16(pos + 2);
      if (length < 2 || marker === 218 || marker === 217) break;
      if ([192, 193, 194].includes(marker) && length >= 8)
        return [view.getUint16(pos + 7), view.getUint16(pos + 5)];
      pos += 2 + length;
    }
  }
  throw invalid;
}

export async function readImage(file: Blob): Promise<Raster> {
  const [w, h] = imageSize(
    new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer()),
  );
  if (!w || !h || w * h > 20_000_000 || Math.max(w, h) > 16384)
    throw new Error(
      "Resize the image to at most 20 million pixels and 16,384 pixels per side.",
    );
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  try {
    if (width * height !== w * h)
      throw new Error("Inconsistent image dimensions. Re-save as PNG.");
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    if (!ctx)
      throw new Error(
        "Image processing needs a browser with OffscreenCanvas support.",
      );
    ctx.drawImage(bitmap, 0, 0);
    return {
      width,
      height,
      bands: 4,
      alpha: 3,
      bits: 8,
      sampleFormat: 1,
      photometric: 2,
      mask: false,
      warnings: [],
      compression: "Image",
      data: new Uint8Array(ctx.getImageData(0, 0, width, height).data.buffer),
    };
  } finally {
    bitmap.close();
  }
}
