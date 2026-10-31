// 論文データの型定義
// Supabase の papers テーブル（supabase/schema.sql）と同じ形にしています。

/** 著者（個人 または 団体） */
export type Author =
  | { kind: "person"; family: string; given: string } // 例：family="Yamada", given="Taro"
  | { kind: "organization"; name: string }; // 例：name="World Health Organization"

/** 論文の種類 */
export type DocumentType =
  | "journal_article"
  | "book"
  | "chapter"
  | "conference"
  | "thesis"
  | "web";

/** 論文の言語（引用文の表記ルールが変わる） */
export type Language = "ja" | "en";

/** 保存形式 */
export type StorageType = "pdf" | "url" | "none";

export type Paper = {
  id: string;
  user_id: string; // 持ち主（ログインユーザー）
  title: string;
  authors: Author[];
  publication_year: number | null;
  document_type: DocumentType;
  language: Language;
  journal_name: string; // 雑誌名（書籍の章では「書籍名」、Webページでは「サイト名」として使う）
  publisher: string; // 出版社（学位論文では「大学名」として使う）
  volume: string;
  issue: string;
  pages: string;
  doi: string; // "10.xxxx/..." の形で保存する
  url: string;
  keywords: string[];
  storage_type: StorageType;
  pdf_storage_path: string | null;
  notes: string;
  created_at: string; // ISO 形式の日時
  updated_at: string;
};

/** 画面に表示する日本語ラベル */
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  journal_article: "雑誌論文",
  book: "書籍",
  chapter: "書籍の章",
  conference: "学会発表",
  thesis: "学位論文",
  web: "Webページ",
};

export const LANGUAGE_LABELS: Record<Language, string> = {
  ja: "日本語",
  en: "英語",
};

export const STORAGE_TYPE_LABELS: Record<StorageType, string> = {
  pdf: "PDF",
  url: "URL",
  none: "なし",
};

/** 登録・編集フォームから受け取る項目（id や日時は自動で付ける） */
export type PaperInput = Omit<
  Paper,
  "id" | "user_id" | "notes" | "pdf_storage_path" | "created_at" | "updated_at"
>;
