import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TAGS, detectFormat, readTags, writeTags } from "./audioTags";
import type { Tags } from "./audioTags";

const sample: Tags = { title: "Canzone è bella", artist: "Mario Rossi", album: "Il disco", genre: "Pop", year: "1999", track: "3", lyrics: "Prima riga\nSeconda riga" };
const audio = Uint8Array.from([0xff, 0xfb, 0x90, 0x00, 1, 2, 3, 4]);

test("MP3: tags survive a round trip, and writing again replaces them", () => {
  const once = writeTags(audio, "mp3", sample);
  assert.equal(detectFormat(once), "mp3");
  assert.deepEqual(readTags(once, "mp3"), sample);
  const twice = writeTags(once, "mp3", { ...sample, title: "Nuovo" });
  assert.equal(readTags(twice, "mp3").title, "Nuovo");
  // the audio after the tag is untouched and not duplicated
  assert.deepEqual(twice.slice(twice.length - audio.length), audio);
});

test("MP3: empty fields leave no frame and no tag", () => {
  const out = writeTags(audio, "mp3", EMPTY_TAGS);
  assert.deepEqual(out, audio);
  assert.deepEqual(readTags(out, "mp3"), EMPTY_TAGS);
});

test("FLAC: comments survive a round trip, STREAMINFO stays first, audio is kept", () => {
  const streaminfo = new Uint8Array(34);
  const header = Uint8Array.of(0x80, 0, 0, 34); // last block, type 0 (STREAMINFO)
  const frame = Uint8Array.from([0xff, 0xf8, 9, 9, 9]);
  const flac = new Uint8Array([...Array.from("fLaC", (c) => c.charCodeAt(0)), ...header, ...streaminfo, ...frame]);
  assert.equal(detectFormat(flac), "flac");
  const out = writeTags(flac, "flac", sample);
  assert.deepEqual(readTags(out, "flac"), sample);
  assert.equal(out[4] & 0x7f, 0); // STREAMINFO still first
  assert.deepEqual(out.slice(out.length - frame.length), frame);
  // writing again keeps a single comment block
  const again = writeTags(out, "flac", { ...EMPTY_TAGS, title: "Solo titolo" });
  assert.deepEqual(readTags(again, "flac"), { ...EMPTY_TAGS, title: "Solo titolo" });
  assert.deepEqual(again.slice(again.length - frame.length), frame);
});

test("WAV: tags survive a round trip and the data chunk is kept (lyrics are not stored)", () => {
  const data = Uint8Array.from([1, 0, 2, 0]);
  const fmt = Uint8Array.from([1, 0, 1, 0, 0x40, 0x1f, 0, 0, 0x80, 0x3e, 0, 0, 2, 0, 16, 0]);
  const chunk = (id: string, body: Uint8Array) => new Uint8Array([...Array.from(id, (c) => c.charCodeAt(0)), body.length & 255, body.length >> 8, 0, 0, ...body]);
  const body = new Uint8Array([...Array.from("WAVE", (c) => c.charCodeAt(0)), ...chunk("fmt ", fmt), ...chunk("data", data)]);
  const wav = new Uint8Array([...Array.from("RIFF", (c) => c.charCodeAt(0)), body.length & 255, body.length >> 8, 0, 0, ...body]);
  assert.equal(detectFormat(wav), "wav");
  const out = writeTags(wav, "wav", { ...sample, lyrics: "" });
  const got = readTags(out, "wav");
  assert.equal(got.title, sample.title);
  assert.equal(got.track, "3");
  assert.equal(got.lyrics, "");
  // RIFF size matches the file
  const riffSize = out[4] | (out[5] << 8) | (out[6] << 16) | (out[7] << 24);
  assert.equal(riffSize, out.length - 8);
});

test("MP3: a very long Latin-1 text frame is read without a stack overflow", () => {
  const text = "a".repeat(200_000);
  const size = 1 + text.length;
  const frame = [...Array.from("TIT2", (c) => c.charCodeAt(0)), (size >>> 24) & 255, (size >>> 16) & 255, (size >>> 8) & 255, size & 255, 0, 0, 0, ...Array.from(text, (c) => c.charCodeAt(0))];
  const tagSize = frame.length;
  const syncsafe = [(tagSize >> 21) & 127, (tagSize >> 14) & 127, (tagSize >> 7) & 127, tagSize & 127];
  const mp3 = Uint8Array.from([...Array.from("ID3", (c) => c.charCodeAt(0)), 3, 0, 0, ...syncsafe, ...frame, ...audio]);
  assert.equal(readTags(mp3, "mp3").title, text);
});

const chars = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const be = (n: number, size: number) => Array.from({ length: size }, (_, i) => (n >>> (8 * (size - 1 - i))) & 255);
const sync = (n: number) => [(n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127];
const id3 = (version: number, flags: number, body: number[]) => Uint8Array.from([...chars("ID3"), version, 0, flags, ...sync(body.length), ...body, ...audio]);
const frame = (id: string, body: number[], version = 3) => [...chars(id), ...(version === 4 ? sync(body.length) : be(body.length, 4)), 0, 0, ...body];
const latin = (s: string) => [0, ...chars(s)];
const has = (b: Uint8Array, part: number[]) => Buffer.from(b).includes(Buffer.from(part));

test("MP3: cover art and other frames survive a save, in ID3v2.3 and v2.4", () => {
  for (const version of [3, 4]) {
    const cover = frame("APIC", [0, ...chars("image/png"), 0, 3, 0, 0xff, 0x00, 0xe0, 7, 7], version);
    const other = frame("TPE2", latin("Band"), version);
    const out = writeTags(id3(version, 0, [...frame("TIT2", latin("Old"), version), ...cover, ...other, 0, 0, 0, 0]), "mp3", sample);
    assert.equal(out[3], version);
    assert.ok(has(out, cover), `cover kept (v2.${version})`);
    assert.ok(has(out, other), `album artist kept (v2.${version})`);
    assert.ok(!has(out, chars("Old")));
    assert.deepEqual(readTags(out, "mp3"), sample);
    assert.deepEqual(out.slice(out.length - audio.length), audio);
  }
});

test("MP3: an ID3v2.2 tag is read and its cover survives as APIC", () => {
  const old = (id: string, body: number[]) => [...chars(id), ...be(body.length, 3), ...body];
  const file = id3(2, 0, [...old("TT2", latin("Old title")), ...old("PIC", [0, ...chars("PNG"), 3, 0, 9, 8, 7]), ...old("TP2", latin("Band"))]);
  assert.equal(readTags(file, "mp3").title, "Old title");
  const out = writeTags(file, "mp3", { ...EMPTY_TAGS, title: "New" });
  assert.equal(out[3], 3);
  assert.ok(has(out, frame("APIC", [0, ...chars("image/png"), 0, 3, 0, 9, 8, 7])));
  assert.ok(has(out, frame("TPE2", latin("Band"))));
});

test("MP3: an extended header and tag-wide unsynchronisation are undone before reading", () => {
  const cover = frame("APIC", [1, 0xff, 0xe0, 2]);
  const plain = [...be(6, 4), 0, 0, 0, 0, 0, 0, ...frame("TIT2", latin("T")), ...cover];
  const unsynced = plain.flatMap((v, i) => (v === 0xff && (plain[i + 1] === 0 || plain[i + 1] >= 0xe0) ? [v, 0] : [v]));
  const file = id3(3, 0xc0, unsynced);
  assert.equal(readTags(file, "mp3").title, "T");
  assert.ok(has(writeTags(file, "mp3", sample), cover));
});

test("FLAC: comments the tool does not edit survive a save", () => {
  const comment = (s: string) => [s.length, 0, 0, 0, ...chars(s)];
  const block = [...comment("vendor"), 3, 0, 0, 0, ...comment("TITLE=Old"), ...comment("ALBUMARTIST=Band"), ...comment("COMMENT=hello")];
  const flac = Uint8Array.from([...chars("fLaC"), 0, 0, 0, 34, ...new Array(34).fill(0), 0x84, 0, 0, block.length, ...block, 0xff, 0xf8]);
  const out = writeTags(flac, "flac", sample);
  assert.ok(has(out, comment("ALBUMARTIST=Band")));
  assert.ok(has(out, comment("COMMENT=hello")));
  assert.deepEqual(readTags(out, "flac"), sample);
});

test("WAV: INFO entries the tool does not edit survive a save", () => {
  const sub = (id: string, value: string) => [...chars(id), value.length + 1, 0, 0, 0, ...chars(value), 0, ...((value.length + 1) & 1 ? [0] : [])];
  const info = [...chars("INFO"), ...sub("INAM", "Old"), ...sub("ICMT", "hello")];
  const body = [...chars("WAVE"), ...chars("LIST"), info.length, 0, 0, 0, ...info];
  const out = writeTags(Uint8Array.from([...chars("RIFF"), body.length, 0, 0, 0, ...body]), "wav", sample);
  assert.ok(has(out, sub("ICMT", "hello")));
  assert.equal(readTags(out, "wav").title, sample.title);
});
