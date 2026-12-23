/** Reads the document properties of a PDF for the properties form. */
import type { PDFDocument } from "pdf-lib";

export interface Props {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  created: string;
  modified: string;
}
export const EMPTY: Props = { title: "", author: "", subject: "", keywords: "", creator: "", producer: "", created: "", modified: "" };
const isoDay = (d?: Date) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");
/** pdf-lib throws on a value it cannot parse (often a date): that one field stays empty, the others are read. */
const safe = <T>(read: () => T): T | undefined => {
  try {
    return read();
  } catch {
    return undefined;
  }
};

export function readPdfProps(doc: PDFDocument): { props: Props; dates: { created?: Date; modified?: Date } } {
  const created = safe(() => doc.getCreationDate());
  const modified = safe(() => doc.getModificationDate());
  return {
    dates: { created, modified },
    props: {
      title: safe(() => doc.getTitle()) ?? "",
      author: safe(() => doc.getAuthor()) ?? "",
      subject: safe(() => doc.getSubject()) ?? "",
      keywords: safe(() => doc.getKeywords()) ?? "",
      creator: safe(() => doc.getCreator()) ?? "",
      producer: safe(() => doc.getProducer()) ?? "",
      created: isoDay(created),
      modified: isoDay(modified),
    },
  };
}
