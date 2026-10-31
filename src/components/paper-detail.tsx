"use client";

// ③ 論文詳細画面の本体

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, Pencil, Quote } from "lucide-react";
import { DeletePaperButton } from "@/components/delete-paper-button";
import { Loading } from "@/components/loading";
import { NotesEditor } from "@/components/notes-editor";
import { PaperNotFound } from "@/components/paper-not-found";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatAuthorsForDisplay, formatDate } from "@/lib/format";
import { getPdfUrl, usePapers } from "@/lib/paper-store";
import { DOCUMENT_TYPE_LABELS, LANGUAGE_LABELS } from "@/lib/types";

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">
        {children || <span className="text-muted-foreground/60">未入力</span>}
      </dd>
    </div>
  );
}

// PDFビューアはブラウザでのみ読み込む
const PdfViewer = dynamic(() => import("@/components/pdf-viewer"), {
  ssr: false,
  loading: () => <Loading />,
});

/** 登録済みPDFの閲覧エリア（一時的なURLを発行して表示する） */
function PdfSection({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPdfUrl(path)
      .then((u) => !cancelled && setUrl(u))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">PDF</h2>
        {url && (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<a href={url} target="_blank" rel="noopener noreferrer" />}
          >
            <ExternalLink className="size-3.5" />
            新しいタブで開く
          </Button>
        )}
      </div>
      {failed ? (
        <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-lg border bg-muted/40 text-sm text-muted-foreground">
          <FileText className="size-6" />
          PDFを読み込めませんでした。ページを再読み込みしてください
        </div>
      ) : url ? (
        <PdfViewer url={url} />
      ) : (
        <Loading />
      )}
    </section>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-base font-semibold">{children}</h2>;
}

export function PaperDetail({ id }: { id: string }) {
  const router = useRouter();
  const papers = usePapers();
  if (papers === null) return <Loading />;
  const paper = papers.find((p) => p.id === id);
  if (!paper) return <PaperNotFound />;

  const volumeIssue = [
    paper.volume && `${paper.volume}巻`,
    paper.issue && `${paper.issue}号`,
    paper.pages && `${paper.pages}ページ`,
  ]
    .filter(Boolean)
    .join("　");

  return (
    <div className="flex flex-col gap-10">
      {/* 見出し */}
      <div>
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          文献一覧に戻る
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-2">
              <Badge variant="secondary" className="font-normal">
                {DOCUMENT_TYPE_LABELS[paper.document_type]}
              </Badge>
              <Badge variant="outline" className="font-normal">
                {LANGUAGE_LABELS[paper.language]}
              </Badge>
            </div>
            <h1 className="text-2xl leading-snug font-semibold tracking-tight">
              {paper.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              登録日：{formatDate(paper.created_at)}　更新日：{formatDate(paper.updated_at)}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/cite?id=${paper.id}`} />}
            >
              <Quote className="size-4" />
              引用文を生成
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/papers/${paper.id}/edit`} />}
            >
              <Pencil className="size-4" />
              編集
            </Button>
            <DeletePaperButton id={paper.id} title={paper.title} onDeleted={() => router.push("/")} />
          </div>
        </div>
      </div>

      {/* 書誌情報 */}
      <section>
        <SectionTitle>書誌情報</SectionTitle>
        <dl className="divide-y rounded-lg border px-5">
          <InfoRow label="著者">{formatAuthorsForDisplay(paper.authors, paper.language)}</InfoRow>
          <InfoRow label="発行年">{paper.publication_year}</InfoRow>
          {(paper.journal_name || paper.document_type === "journal_article") && (
            <InfoRow label="掲載誌・書籍・サイト">{paper.journal_name}</InfoRow>
          )}
          {paper.publisher && <InfoRow label="出版社・大学">{paper.publisher}</InfoRow>}
          {(volumeIssue || paper.document_type === "journal_article") && (
            <InfoRow label="巻・号・ページ">{volumeIssue}</InfoRow>
          )}
          <InfoRow label="DOI">
            {paper.doi && (
              <a
                href={`https://doi.org/${paper.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                https://doi.org/{paper.doi}
              </a>
            )}
          </InfoRow>
          <InfoRow label="URL">
            {paper.url && (
              <a
                href={paper.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
              >
                {paper.url}
                <ExternalLink className="size-3" />
              </a>
            )}
          </InfoRow>
          <InfoRow label="キーワード">
            {paper.keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {paper.keywords.map((k) => (
                  <Badge key={k} variant="secondary" className="font-normal">
                    {k}
                  </Badge>
                ))}
              </div>
            )}
          </InfoRow>
        </dl>
      </section>

      {/* PDF閲覧 */}
      {paper.pdf_storage_path && <PdfSection key={paper.updated_at} path={paper.pdf_storage_path} />}

      {/* メモ */}
      <section>
        <SectionTitle>メモ</SectionTitle>
        <NotesEditor key={paper.id} paperId={paper.id} savedNotes={paper.notes} />
      </section>
    </div>
  );
}
