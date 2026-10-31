import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // PDF.js の通常版は最新のブラウザ専用で、iPhone・iPad の Safari では動かない機能を使っている。
    // react-pdf が読み込む PDF.js を、古いブラウザ向けの補助機能入り（legacy 版）に差し替える。
    resolveAlias: {
      "pdfjs-dist": "pdfjs-dist/legacy/build/pdf.mjs",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
