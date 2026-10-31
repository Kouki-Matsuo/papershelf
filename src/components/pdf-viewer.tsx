"use client";

// PDFビューア（PDF.js を使用。iPad の Safari でも全ページを表示できる）
// ブラウザでしか動かないため、paper-detail.tsx から「サーバーでは描画しない」設定で読み込む

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

// PDF.js の処理担当（ワーカー）の場所。react-pdf の説明どおり、このファイル内で設定する
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export default function PdfViewer({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [numPages, setNumPages] = useState(0);

  // 表示枠の幅に合わせてページの大きさを変える（iPad の縦横回転にも対応）
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const message = (text: string) => (
    <p className="py-20 text-center text-sm text-muted-foreground">{text}</p>
  );

  return (
    <div
      ref={containerRef}
      className="max-h-[80vh] overflow-y-auto rounded-lg border bg-muted/40 p-3 sm:p-4"
    >
      <Document
        file={url}
        onLoadSuccess={({ numPages }) => setNumPages(numPages)}
        loading={message("PDFを読み込み中…")}
        error={message("PDFを表示できませんでした。「新しいタブで開く」をお試しください")}
      >
        <div className="flex flex-col items-center gap-3">
          {width > 0 &&
            Array.from({ length: numPages }, (_, i) => (
              <Page
                key={i}
                pageNumber={i + 1}
                width={width - 32}
                className="shadow-sm"
                loading={message(`${i + 1}ページ目を読み込み中…`)}
              />
            ))}
        </div>
      </Document>
    </div>
  );
}
