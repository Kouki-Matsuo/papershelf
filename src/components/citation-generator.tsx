"use client";

// ④ APA引用文生成画面の本体
// 左：論文を選ぶ　右：生成結果（参考文献リスト・本文中引用・不足情報）

import { useState } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { CopyButton } from "@/components/copy-button";
import { Loading } from "@/components/loading";
import {
  generateCitation,
  partsToHtml,
  partsToText,
  sortForReferenceList,
  type Part,
} from "@/lib/apa";
import { formatAuthorsForDisplay } from "@/lib/format";
import { usePapers } from "@/lib/paper-store";
import type { Paper } from "@/lib/types";

/** 斜体部分を含む引用文を表示する */
function RichText({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) => (p.italic ? <i key={i}>{p.text}</i> : <span key={i}>{p.text}</span>))}
    </>
  );
}

function InTextBox({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <CopyButton text={text} />
      </div>
      <p className="rounded-md border bg-muted/40 px-4 py-2.5 text-sm">{text}</p>
    </div>
  );
}

function ReferenceList({ papers }: { papers: Paper[] }) {
  const entries = sortForReferenceList(papers).map((p) => ({
    id: p.id,
    parts: generateCitation(p).reference,
  }));
  const allText = entries.map((e) => partsToText(e.parts)).join("\n");
  const allHtml = entries.map((e) => `<p>${partsToHtml(e.parts)}</p>`).join("");

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">参考文献リスト</h2>
        <CopyButton text={allText} html={allHtml} label="すべてコピー" />
      </div>
      <ul className="divide-y rounded-lg border">
        {entries.map((e) => (
          <li key={e.id} className="flex items-start gap-2 py-3 pr-2 pl-4">
            {/* APAの「ぶら下げインデント」（2行目以降を字下げ） */}
            <p className="flex-1 pl-8 -indent-8 text-sm leading-relaxed break-words">
              <RichText parts={e.parts} />
            </p>
            <CopyButton text={partsToText(e.parts)} html={partsToHtml(e.parts)} />
          </li>
        ))}
      </ul>
      {papers.some((p) => p.language === "ja") && papers.some((p) => p.language === "en") && (
        <p className="mt-2 text-xs text-muted-foreground">
          日本語文献は選択した順に先頭へ、英語文献は著者名のアルファベット順に並べています。必要に応じて並べ替えてください。
        </p>
      )}
    </div>
  );
}

function PaperCitationCard({ paper }: { paper: Paper }) {
  const c = generateCitation(paper);

  return (
    <div className="rounded-lg border p-5">
      <p className="mb-4 line-clamp-1 text-sm font-medium">{paper.title}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <InTextBox label="括弧形式" text={c.parenthetical} />
        <InTextBox label="文章中形式" text={c.narrative} />
      </div>

      {c.missing.length > 0 && (
        <div className="mt-4 flex gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">不足している情報</p>
            <p className="mt-0.5">{c.missing.join("、")}</p>
          </div>
        </div>
      )}
      {(c.optional.length > 0 || c.notes.length > 0) && (
        <div className="mt-3 flex gap-2 rounded-md bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          <div className="flex flex-col gap-1">
            {c.optional.length > 0 && <p>あれば入力してください：{c.optional.join("、")}</p>}
            {c.notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CitationGenerator({ initialSelectedIds }: { initialSelectedIds: string[] }) {
  const papers = usePapers();
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);

  if (papers === null) return <Loading />;

  // 選択した順に並べる
  const selected = selectedIds
    .map((id) => papers.find((p) => p.id === id))
    .filter((p): p is Paper => Boolean(p));

  const toggle = (id: string) =>
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      {/* 論文の選択 */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">論文を選択</h2>
        {papers.length === 0 ? (
          <p className="rounded-lg border p-4 text-sm text-muted-foreground">
            まだ論文が登録されていません
          </p>
        ) : (
          <ul className="flex max-h-[70vh] flex-col gap-1 overflow-y-auto rounded-lg border p-2">
            {papers.map((paper) => {
              const checked = selectedIds.includes(paper.id);
              return (
                <li key={paper.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-md px-3 py-2.5 transition-colors",
                      checked ? "bg-accent" : "hover:bg-muted",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggle(paper.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm">{paper.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {formatAuthorsForDisplay(paper.authors, paper.language)}（
                        {paper.publication_year ?? "発行年不明"}）
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 生成結果 */}
      <section className="flex min-w-0 flex-col gap-8">
        {selected.length === 0 ? (
          <div className="flex h-60 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            左の一覧から論文を選択してください
          </div>
        ) : (
          <>
            <ReferenceList papers={selected} />
            <div>
              <h2 className="mb-3 text-base font-semibold">本文中引用</h2>
              <div className="flex flex-col gap-4">
                {selected.map((paper) => (
                  <PaperCitationCard key={paper.id} paper={paper} />
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
