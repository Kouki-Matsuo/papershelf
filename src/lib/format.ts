// 画面表示用の文字列の整形

import type { Author, Language } from "./types";

/** 著者を画面表示用の文字列にする（例：Smith, John A.; Johnson, Emily／山田 太郎、鈴木 花子） */
export function formatAuthorsForDisplay(authors: Author[], language: Language): string {
  if (authors.length === 0) return "著者未登録";
  const names = authors.map((a) => {
    if (a.kind === "organization") return a.name;
    if (!a.given) return a.family;
    return language === "en" ? `${a.family}, ${a.given}` : `${a.family} ${a.given}`;
  });
  return names.join(language === "en" ? "; " : "、");
}

/** 日時を「2026年10月28日」の形にする */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
