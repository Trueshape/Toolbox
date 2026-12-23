import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, PDFName, PDFString, PDFDict } from "pdf-lib";
import { readPdfProps } from "./pdfProps";

test("a date in a non-standard format does not lose the other properties", async () => {
  const doc = await PDFDocument.create();
  doc.setTitle("Contratto");
  doc.setAuthor("Mario");
  const info = doc.context.lookup(doc.context.trailerInfo.Info, PDFDict);
  info.set(PDFName.of("CreationDate"), PDFString.of("yesterday"));
  const read = readPdfProps(doc);
  assert.equal(read.props.title, "Contratto");
  assert.equal(read.props.author, "Mario");
  assert.equal(read.props.created, "");
  assert.equal(read.dates.created, undefined);
});
