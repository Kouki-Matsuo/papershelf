"use client";

// ① 文献一覧（検索付き）

import { useState } from "react";
import Link from "next/link";
import { FileText, Link2, Pencil, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DeletePaperButton } from "@/components/delete-paper-button";
import { Loading } from "@/components/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAuthorsForDisplay, formatDate } from "@/lib/format";
import { usePapers } from "@/lib/paper-store";
import { STORAGE_TYPE_LABELS, type Paper } from "@/lib/types";

/** 検索用に文字をそろえる（全角英数→半角、大文字→小文字） */
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/** タイトル・著者名・キーワードのどれかに検索語が含まれるか（スペース区切りで複数語＝すべて含む） */
function matches(paper: Paper, query: string): boolean {
  const target = normalize(
    [
      paper.title,
      ...paper.authors.map((a) =>
        a.kind === "organization" ? a.name : `${a.family} ${a.given}`,
      ),
      ...paper.keywords,
    ].join(" "),
  );
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => target.includes(word));
}

function StorageBadge({ paper }: { paper: Paper }) {
  if (paper.storage_type === "none") return null;
  const Icon = paper.storage_type === "pdf" ? FileText : Link2;
  return (
    <Badge variant="secondary" className="gap-1 font-normal">
      <Icon className="size-3" />
      {STORAGE_TYPE_LABELS[paper.storage_type]}
    </Badge>
  );
}

function PaperRow({ paper }: { paper: Paper }) {
  const noteHead = paper.notes.replace(/\s+/g, " ").slice(0, 100);

  return (
    <li className="group relative flex gap-4 px-5 py-5 transition-colors hover:bg-muted/50">
      <div className="min-w-0 flex-1">
        {/* タイトル全体をクリックすると詳細画面へ */}
        <Link
          href={`/papers/${paper.id}`}
          className="font-medium leading-snug text-foreground after:absolute after:inset-0 hover:text-primary"
        >
          {paper.title}
        </Link>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {formatAuthorsForDisplay(paper.authors, paper.language)}
          <span className="mx-2 text-border">|</span>
          {paper.publication_year ?? "発行年不明"}
          {paper.journal_name && (
            <>
              <span className="mx-2 text-border">|</span>
              {paper.journal_name}
            </>
          )}
        </p>
        {noteHead && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-foreground/70">
            {noteHead}
            {paper.notes.length > 100 && "…"}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StorageBadge paper={paper} />
          <span>登録日：{formatDate(paper.created_at)}</span>
        </div>
      </div>

      {/* 編集・削除ボタン（リンクより手前に表示） */}
      <div className="relative z-10 flex shrink-0 items-start gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="編集"
          nativeButton={false}
          render={<Link href={`/papers/${paper.id}/edit`} />}
        >
          <Pencil className="size-4 text-muted-foreground" />
        </Button>
        <DeletePaperButton id={paper.id} title={paper.title} iconOnly />
      </div>
    </li>
  );
}

export function PaperList() {
  const papers = usePapers();
  const [query, setQuery] = useState("");

  if (papers === null) return <Loading />;

  const shown = query.trim() ? papers.filter((p) => matches(p, query)) : papers;

  return (
    <>
      <PageHeader
        title="文献一覧"
        description={
          query.trim()
            ? `${papers.length}件中 ${shown.length}件が見つかりました`
            : `登録済みの論文：${papers.length}件`
        }
        actions={
          <Button nativeButton={false} render={<Link href="/papers/new" />} size="lg">
            <Plus className="size-4" />
            新規登録
          </Button>
        }
      />

      <div className="relative mb-6">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="タイトル・著者名・キーワードで検索"
          className="h-10 pl-9"
        />
      </div>

      {shown.length > 0 ? (
        <ul className="divide-y overflow-hidden rounded-lg border">
          {shown.map((paper) => (
            <PaperRow key={paper.id} paper={paper} />
          ))}
        </ul>
      ) : (
        <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed text-sm text-muted-foreground">
          {papers.length === 0 ? (
            <>
              <p>まだ論文が登録されていません</p>
              <Link href="/papers/new" className="text-primary underline-offset-4 hover:underline">
                最初の論文を登録する
              </Link>
            </>
          ) : (
            <p>「{query}」に一致する論文はありません</p>
          )}
        </div>
      )}
    </>
  );
}
