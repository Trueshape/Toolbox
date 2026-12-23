import { test } from "node:test";
import assert from "node:assert/strict";
import { computeAge } from "./age";
import { decode } from "./codiceFiscale";
import { sourceSampleRate } from "./audioRate";

test("born on 29 February: on 28 February of a common year it is the birthday", () => {
  const age = computeAge(new Date(2000, 1, 29), new Date(2027, 1, 28));
  assert.equal(age.years, 27);
  assert.equal(age.daysToBirthday, 0);
});

test("codice fiscale: a day the month does not have is refused", () => {
  assert.ok("error" in decode("RSSMRA80B31H501U"), "31 February");
  assert.ok("error" in decode("RSSMRA80D31H501U"), "31 April");
  assert.ok(!("error" in decode("RSSMRA80B29H501U")), "29 February 1980");
});

test("the sample rate of WAV and FLAC files is read from their header", () => {
  const chars = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
  const wav = Uint8Array.from([...chars("RIFF"), 0, 0, 0, 0, ...chars("WAVE"), ...chars("fmt "), 16, 0, 0, 0, 1, 0, 2, 0, 0x44, 0xac, 0, 0, 0, 0, 0, 0, 4, 0, 16, 0]);
  assert.equal(sourceSampleRate(wav), 44100);
  const flac = new Uint8Array(42);
  flac.set(chars("fLaC"));
  flac.set([0x17, 0x70, 0x00], 18); // 96000 Hz in the top 20 bits
  assert.equal(sourceSampleRate(flac), 96000);
  assert.equal(sourceSampleRate(Uint8Array.of(0xff, 0xfb, 0x90, 0)), null);
});
