"use client";

// ② 論文編集画面の本体（登録済みのデータを読み込んでフォームに渡す）

import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { PaperForm } from "@/components/paper-form";
import { PaperNotFound } from "@/components/paper-not-found";
import { usePapers } from "@/lib/paper-store";

export function PaperEdit({ id }: { id: string }) {
  const papers = usePapers();
  if (papers === null) return <Loading />;
  const paper = papers.find((p) => p.id === id);
  if (!paper) return <PaperNotFound />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="論文を編集" description={paper.title} />
      <PaperForm key={paper.id} paper={paper} />
    </div>
  );
}
