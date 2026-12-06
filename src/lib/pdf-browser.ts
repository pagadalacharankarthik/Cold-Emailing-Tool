"use client";

export class ScannedPdfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScannedPdfError";
  }
}

interface TextItemLike {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
}

/**
 * Extracts text from a PDF File strictly in the browser using pdfjs-dist.
 * Throws ScannedPdfError when the PDF has no selectable text (scanned/empty).
 */
export async function extractTextFromPdfFile(file: File): Promise<string> {
  if (typeof window === "undefined") {
    throw new Error("PDF extraction can only run in the browser.");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new ScannedPdfError(
      "The selected PDF file is empty. Please choose a valid CV PDF or fill in the form manually."
    );
  }

  let pdfDocument;
  try {
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
    pdfDocument = await loadingTask.promise;
  } catch {
    throw new Error(
      "Could not read this PDF file. Please ensure it is not password-protected or corrupted."
    );
  }

  if (pdfDocument.numPages === 0) {
    throw new ScannedPdfError(
      "This PDF has zero pages. Please upload a valid CV or fill in your background manually."
    );
  }

  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum += 1) {
    const page = await pdfDocument.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = "";
    let lastY: number | null = null;

    for (const rawItem of content.items as TextItemLike[]) {
      const text = rawItem.str ?? "";
      const y = Array.isArray(rawItem.transform) ? rawItem.transform[5] : null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = text;
      } else {
        currentLine += currentLine && text && !currentLine.endsWith(" ") ? ` ${text}` : text;
      }

      if (rawItem.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = "";
      }
      if (y !== null) lastY = y;
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    pageTexts.push(lines.join("\n"));
  }

  const combined = pageTexts.join("\n").trim();
  const nonWhitespaceCount = combined.replace(/\s+/g, "").length;

  if (nonWhitespaceCount < 20) {
    throw new ScannedPdfError(
      "No selectable text was found in this PDF (it looks scanned or image-only). Please upload a text-based PDF or fill in your background manually below."
    );
  }

  return combined;
}
