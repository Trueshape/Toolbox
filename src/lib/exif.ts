/** The EXIF orientation of a JPEG: phones save portrait photos sideways and say here how to turn them. */

/** 1 (upright) to 8; 1 also when the file says nothing. */
export function jpegOrientation(b: Uint8Array): number {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
  try {
    // segments before the image data: marker, 2 bytes of length, content
    for (let pos = 2; b[pos] === 0xff && b[pos + 1] !== 0xda; pos += 2 + view.getUint16(pos + 2)) {
      if (b[pos + 1] !== 0xe1 || view.getUint32(pos + 4) !== 0x45786966) continue; // "Exif"
      const tiff = pos + 10;
      const little = view.getUint16(tiff) === 0x4949;
      const dir = tiff + view.getUint32(tiff + 4, little);
      for (let i = 0; i < view.getUint16(dir, little); i++) {
        const entry = dir + 2 + i * 12;
        if (view.getUint16(entry, little) !== 0x0112) continue;
        const value = view.getUint16(entry + 8, little);
        return value >= 1 && value <= 8 ? value : 1;
      }
    }
  } catch {
    // a cut or damaged header: the picture is used as it is
  }
  return 1;
}
