import { test } from "node:test";
import assert from "node:assert/strict";
import { jpegOrientation } from "./exif";

/** SOI, an APP0 to skip, then an APP1 whose only EXIF entry is the orientation. */
const jpeg = (value: number, little: boolean) => {
  const n16 = (n: number) => (little ? [n & 255, n >> 8] : [n >> 8, n & 255]);
  const n32 = (n: number) => (little ? [...n16(n), 0, 0] : [0, 0, ...n16(n)]);
  const tiff = [...(little ? [73, 73] : [77, 77]), ...n16(42), ...n32(8), ...n16(1), ...n16(0x0112), ...n16(3), ...n32(1), ...n16(value), 0, 0, ...n32(0)];
  const app1 = [69, 120, 105, 102, 0, 0, ...tiff];
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xe1, 0, app1.length + 2, ...app1, 0xff, 0xda]);
};

test("the orientation is read in both byte orders, after other segments", () => {
  assert.equal(jpegOrientation(jpeg(6, false)), 6);
  assert.equal(jpegOrientation(jpeg(8, true)), 8);
});

test("a JPEG without EXIF, a cut one and another file count as upright", () => {
  assert.equal(jpegOrientation(Uint8Array.of(0xff, 0xd8, 0xff, 0xda, 0, 2)), 1);
  assert.equal(jpegOrientation(jpeg(6, false).subarray(0, 24)), 1);
  assert.equal(jpegOrientation(Uint8Array.of(1, 2, 3)), 1);
});
