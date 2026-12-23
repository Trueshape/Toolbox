/** The sample rate written in a WAV or FLAC header, so decoding does not resample to the device's rate; null for other files. */
export function sourceSampleRate(b: Uint8Array): number | null {
  const ascii = (at: number, len: number) => String.fromCharCode(...b.subarray(at, at + len));
  let rate = 0;
  if (ascii(0, 4) === "fLaC") rate = (b[18] << 12) | (b[19] << 4) | (b[20] >> 4);
  else if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE") {
    for (let pos = 12; pos + 16 <= b.length; ) {
      const size = (b[pos + 4] | (b[pos + 5] << 8) | (b[pos + 6] << 16) | (b[pos + 7] << 24)) >>> 0;
      if (ascii(pos, 4) === "fmt ") {
        rate = b[pos + 12] | (b[pos + 13] << 8) | (b[pos + 14] << 16);
        break;
      }
      pos += 8 + size + (size & 1);
    }
  }
  // outside this range the browser cannot work at that rate
  return rate >= 8000 && rate <= 192000 ? rate : null;
}
