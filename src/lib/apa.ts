// APA第7版の引用文を作るファイル
// ・英語文献：APA第7版の書式
// ・日本語文献：日本語表記（著者は「・」区切り、3名以上は「他」）
// 入力されていない情報は推測で補わず、「不足している情報」として返します。

import type { Author, Paper } from "./types";

/** 引用文の一部分（italic: true の部分は斜体で表示・コピーする） */
export type Part = { text: string; italic?: boolean };

export type Citation = {
  reference: Part[]; // 参考文献リストの1項目
  parenthetical: string; // 括弧形式 例：(Yamada, 2024)
  narrative: string; // 文章中形式 例：Yamada (2024)
  missing: string[]; // 不足している情報（引用文に必要）
  optional: string[]; // あれば入力したい情報（論文によっては存在しない）
  notes: string[]; // 手動で確認・追記が必要な点
};

// ---- 文字の整形 ----

/** DOI を "10.xxxx/..." の形にそろえる（URL形式や "doi:" 付きでも受け付ける） */
export function normalizeDoi(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
}

/** ページ範囲のハイフンを APA 指定の「–」（enダッシュ）にする */
function formatPages(pages: string): string {
  return pages.trim().replace(/\s*[-‐−―ー～~]\s*/g, "–");
}

/** 名から頭文字を作る 例："John A." → "J. A."、"Jean-Paul" → "J.-P." */
function initials(given: string): string {
  return given
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split("-")
        .filter(Boolean)
        .map((part) => `${part[0]}.`)
        .join("-"),
    )
    .join(" ");
}

/** 文の終わりにピリオドを付ける（すでに ? ! . などで終わっていれば付けない） */
function withPeriod(text: string): string {
  return /[.?!。？！]$/.test(text) ? text : `${text}.`;
}

function hasName(a: Author): boolean {
  return a.kind === "organization" ? a.name.trim() !== "" : a.family.trim() !== "";
}

// ---- 著者の表記 ----

/** 参考文献リスト用の著者名 */
function referenceName(a: Author, isJa: boolean): string {
  if (a.kind === "organization") return a.name.trim();
  const family = a.family.trim();
  const given = a.given.trim();
  if (!given) return family;
  return isJa ? `${family} ${given}` : `${family}, ${initials(given)}`;
}

/** 参考文献リスト用の著者一覧（21名以上は APA の省略ルールを適用） */
function referenceAuthors(authors: Author[], isJa: boolean): string {
  const names = authors.map((a) => referenceName(a, isJa));
  if (isJa) {
    if (names.length >= 21) return `${names.slice(0, 19).join("・")}・…・${names.at(-1)}`;
    return names.join("・");
  }
  if (names.length === 1) return names[0];
  if (names.length >= 21) return `${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}`;
  return `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}`;
}

/** 本文中引用用の著者名（姓または団体名） */
function citeName(a: Author): string {
  return a.kind === "organization" ? a.name.trim() : a.family.trim();
}

function inTextAuthors(authors: Author[], isJa: boolean, narrative: boolean): string {
  const names = authors.map(citeName);
  if (names.length === 1) return names[0];
  if (names.length === 2) {
    if (isJa) return `${names[0]}・${names[1]}`;
    return narrative ? `${names[0]} and ${names[1]}` : `${names[0]} & ${names[1]}`;
  }
  return isJa ? `${names[0]}他` : `${names[0]} et al.`;
}

// ---- 不足情報のチェック ----

function checkMissing(
  paper: Paper,
  authors: Author[],
): { missing: string[]; optional: string[] } {
  const missing: string[] = [];
  const optional: string[] = [];
  const empty = (s: string) => s.trim() === "";
  const hasLink = !empty(paper.doi) || !empty(paper.url);

  if (empty(paper.title)) missing.push("論文タイトル");
  if (authors.length === 0) missing.push("著者名");
  if (paper.publication_year === null) missing.push("発行年（「n.d.」と表記されます）");

  switch (paper.document_type) {
    case "journal_article":
      if (empty(paper.journal_name)) missing.push("掲載雑誌名");
      if (empty(paper.volume)) missing.push("巻数");
      if (empty(paper.issue)) optional.push("号数");
      if (empty(paper.pages)) missing.push("ページ番号（または論文番号）");
      if (empty(paper.doi)) optional.push("DOI");
      break;
    case "book":
      if (empty(paper.publisher)) missing.push("出版社");
      if (empty(paper.doi)) optional.push("DOI");
      break;
    case "chapter":
      if (empty(paper.journal_name)) missing.push("書籍名");
      if (empty(paper.publisher)) missing.push("出版社");
      if (empty(paper.pages)) missing.push("ページ番号");
      break;
    case "conference":
      if (empty(paper.journal_name)) missing.push("論文集・会議名");
      if (empty(paper.pages)) optional.push("ページ番号");
      if (empty(paper.doi)) optional.push("DOI");
      break;
    case "thesis":
      if (empty(paper.publisher)) missing.push("大学名");
      if (!hasLink) optional.push("URL");
      break;
    case "web":
      // サイト名は著者と同じなら省略できるので「あれば」扱い
      if (empty(paper.journal_name)) optional.push("サイト名（著者と異なる場合）");
      if (empty(paper.url)) missing.push("URL");
      break;
  }
  return { missing, optional };
}

function checkNotes(paper: Paper): string[] {
  const isJa = paper.language === "ja";
  switch (paper.document_type) {
    case "chapter":
      return [
        isJa
          ? "編者は自動では入りません。書籍名の前に「編者名（編）」を追記してください。"
          : "編者は自動では入りません。「In」の後に「E. Editor (Ed.),」の形で追記してください。",
      ];
    case "thesis":
      return [
        isJa
          ? "博士論文か修士論文かを、大学名の後に追記してください（例：○○大学 博士論文）。"
          : "[ ] 内の大学名の前に「Doctoral dissertation, 」または「Master's thesis, 」を追記してください。",
      ];
    default:
      return [];
  }
}

// ---- 参考文献リストの組み立て ----

function buildReference(paper: Paper, authors: Author[], year: string): Part[] {
  const isJa = paper.language === "ja";
  const title = paper.title.trim();
  const container = paper.journal_name.trim();
  const publisher = paper.publisher.trim();
  const volume = paper.volume.trim();
  const issue = paper.issue.trim();
  const pages = formatPages(paper.pages);
  const doi = normalizeDoi(paper.doi);
  const link = doi ? `https://doi.org/${doi}` : paper.url.trim();

  const parts: Part[] = [];
  const add = (text: string, italic = false) => text && parts.push({ text, italic });

  // 著者と発行年
  if (authors.length > 0) {
    const names = referenceAuthors(authors, isJa);
    add(isJa ? `${names} (${year}). ` : `${withPeriod(names)} (${year}). `);
  } else {
    add(`(${year}). `);
  }

  if (isJa) {
    // 日本語：タイトル　掲載誌, 巻(号), ページ.  （斜体は使わない）
    switch (paper.document_type) {
      case "journal_article":
      case "conference": {
        add(title);
        let detail = container;
        if (paper.document_type === "journal_article") {
          if (volume) detail += `, ${volume}${issue ? `(${issue})` : ""}`;
          if (pages) detail += `, ${pages}`;
        } else if (pages) {
          detail += ` (pp. ${pages})`;
        }
        if (detail) add(`　${detail}`);
        add(".");
        break;
      }
      case "book":
        add(title);
        if (publisher) add(`　${publisher}`);
        add(".");
        break;
      case "chapter":
        add(title);
        if (container) add(`　${container}${pages ? ` (pp. ${pages})` : ""}`);
        if (publisher) add(`　${publisher}`);
        add(".");
        break;
      case "thesis":
        add(title);
        if (publisher) add(`　${publisher}`);
        add(".");
        break;
      case "web":
        add(title);
        if (container) add(`　${container}`);
        add(".");
        break;
    }
  } else {
    // 英語：APA第7版
    switch (paper.document_type) {
      case "journal_article":
        add(`${withPeriod(title)} `);
        if (container) {
          add(container, true);
          if (volume) {
            add(", ");
            add(volume, true);
            if (issue) add(`(${issue})`);
          }
          if (pages) add(`, ${pages}`);
          add(".");
        }
        break;
      case "book":
        add(withPeriod(title), true);
        if (publisher) add(` ${withPeriod(publisher)}`);
        break;
      case "chapter":
      case "conference":
        add(`${withPeriod(title)} `);
        if (container) {
          add("In ");
          add(container, true);
          if (pages) add(` (pp. ${pages})`);
          add(".");
        }
        if (publisher) add(` ${withPeriod(publisher)}`);
        break;
      case "thesis":
        add(title, true);
        add(publisher ? ` [${publisher}].` : ".");
        break;
      case "web":
        add(withPeriod(title), true);
        // サイト名が著者（団体名）と同じ場合は省略する（APAのルール）
        if (container && !authors.some((a) => citeName(a) === container)) {
          add(` ${withPeriod(container)}`);
        }
        break;
    }
  }

  if (link) add(` ${link}`);
  return parts;
}

// ---- 外部から使う関数 ----

export function generateCitation(paper: Paper): Citation {
  const isJa = paper.language === "ja";
  const authors = paper.authors.filter(hasName);
  const year = paper.publication_year?.toString() ?? "n.d.";

  // 著者がいない場合、本文中引用ではタイトルを代わりに使う（APAのルール）
  const parenNames = authors.length > 0 ? inTextAuthors(authors, isJa, false) : paper.title.trim();
  const narrNames = authors.length > 0 ? inTextAuthors(authors, isJa, true) : paper.title.trim();

  return {
    reference: buildReference(paper, authors, year),
    parenthetical: `(${parenNames}, ${year})`,
    narrative: `${narrNames} (${year})`,
    ...checkMissing(paper, authors),
    notes: checkNotes(paper),
  };
}

/** 参考文献リストの並び順：日本語文献 → 英語文献（著者名のアルファベット順） */
export function sortForReferenceList(papers: Paper[]): Paper[] {
  const sortKey = (p: Paper) => {
    const first = p.authors.find(hasName);
    return `${first ? citeName(first) : p.title} ${p.publication_year ?? 0}`.toLowerCase();
  };
  const ja = papers.filter((p) => p.language === "ja");
  const en = papers
    .filter((p) => p.language === "en")
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b), "en"));
  return [...ja, ...en];
}

/** 引用文をコピー用の文字列にする */
export function partsToText(parts: Part[]): string {
  return parts.map((p) => p.text).join("");
}

export function partsToHtml(parts: Part[]): string {
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return parts.map((p) => (p.italic ? `<i>${escape(p.text)}</i>` : escape(p.text))).join("");
}
