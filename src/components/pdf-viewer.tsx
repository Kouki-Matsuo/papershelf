"use client";

// PDFビューア（PDF.js を使用。iPad・iPhone の Safari でも全ページを表示できる）
// ブラウザでしか動かないため、paper-detail.tsx から「サーバーでは描画しない」設定で読み込む
//
// iPhone はメモリが少ないため、全ページを一度に描くとページごと落ちてしまう。
// そこで「画面に見えているページとその前後」だけを描き、離れたページは消してメモリを空ける。

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

// PDF.js の処理担当（ワーカー）の場所。react-pdf の説明どおり、このファイル内で設定する
// iPhone・iPad の Safari でも動くよう、legacy 版を使う（next.config.ts の設定と合わせる）
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// 描画の細かさの上限（iPhone は画面が3倍の細かさだが、2倍で十分読める。メモリ使用量は約半分になる）
const MAX_PIXEL_RATIO = 2;
// A4 の縦横比（ページの実際の大きさが分かるまでの仮の高さに使う）
const A4_RATIO = 297 / 210;

function message(text: string) {
  return <p className="py-20 text-center text-sm text-muted-foreground">{text}</p>;
}

/** 画面の近くに来たときだけ描画される1ページ */
function LazyPage({
  pageNumber,
  width,
  scrollRoot,
}: {
  pageNumber: number;
  width: number;
  scrollRoot: HTMLElement | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [height, setHeight] = useState(width * A4_RATIO);

  useEffect(() => {
    const el = ref.current;
    if (!el || !scrollRoot) return;
    // 表示枠の上下 1画面分以内に入ったら描画、出たら消す
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      root: scrollRoot,
      rootMargin: "100% 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollRoot]);

  return (
    <div ref={ref} style={{ width, minHeight: height }} className="bg-white shadow-sm">
      {visible && (
        <Page
          pageNumber={pageNumber}
          width={width}
          devicePixelRatio={Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)}
          onLoadSuccess={(page) => setHeight(page.height)}
          loading={message(`${pageNumber}ページ目を読み込み中…`)}
        />
      )}
    </div>
  );
}

export default function PdfViewer({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  const [numPages, setNumPages] = useState(0);

  // 表示枠の幅に合わせてページの大きさを変える（iPad の縦横回転にも対応）
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setScrollRoot(el);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
              <LazyPage
                key={i}
                pageNumber={i + 1}
                width={Math.floor(width - 32)}
                scrollRoot={scrollRoot}
              />
            ))}
        </div>
      </Document>
    </div>
  );
}
