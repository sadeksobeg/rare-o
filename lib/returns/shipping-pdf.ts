/**
 * Minimal PDF builder for return shipping instructions.
 * Latin/Helvetica only (portable for carriers). Arabic body stays on the track UI.
 * No third-party PDF dependency.
 */

function pdfEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLines(text: string, max = 86): string[] {
  const out: string[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line) {
      out.push("");
      continue;
    }
    let rest = line;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(" ", max);
      if (cut < 40) cut = max;
      out.push(rest.slice(0, cut).trimEnd());
      rest = rest.slice(cut).trimStart();
    }
    if (rest) out.push(rest);
  }
  return out;
}

export type ShippingPdfInput = {
  returnReference: string;
  orderReference: string;
  productNameEn: string;
  bodyEn: string;
  packingNotesEn?: string;
  generatedAtIso?: string;
};

/** Build a single-page A4 PDF buffer (application/pdf). */
export function buildShippingInstructionsPdf(input: ShippingPdfInput): Buffer {
  const when = input.generatedAtIso || new Date().toISOString().slice(0, 10);
  const lines = [
    "RARE OUD — Return shipping instructions",
    "",
    `Return reference: ${input.returnReference}`,
    `Retail order: ${input.orderReference}`,
    `Piece: ${input.productNameEn}`,
    `Date: ${when}`,
    "",
    "Instructions",
    ...wrapLines(input.bodyEn),
    "",
  ];
  if (input.packingNotesEn?.trim()) {
    lines.push("Packing", ...wrapLines(input.packingNotesEn.trim()), "");
  }
  lines.push(
    "Tips",
    "- Use double packing and adequate insurance.",
    "- Keep the carrier receipt and tracking number.",
    "- Do not ship without the return reference on the label or packing slip.",
    "",
    "Arabic instructions appear on your return tracking page at rareoud.com."
  );

  const contentParts: string[] = ["BT", "/F1 11 Tf", "50 800 Td", "14 TL"];
  let first = true;
  for (const line of lines) {
    const safe = pdfEscape(line || " ");
    if (first) {
      contentParts.push(`(${safe}) Tj`);
      first = false;
    } else {
      contentParts.push("T*");
      contentParts.push(`(${safe}) Tj`);
    }
  }
  contentParts.push("ET");
  const stream = contentParts.join("\n");
  const streamBytes = Buffer.from(stream, "utf8");

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
  );
  objects.push(
    `4 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${stream}\nendstream\nendobj\n`
  );
  objects.push(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

export function shippingPdfFilename(returnReference: string): string {
  const safe = returnReference.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) || "return";
  return `rareoud-shipping-${safe}.pdf`;
}
