// ④ APA引用文生成画面

import { Suspense } from "react";
import { CitationGenerator } from "@/components/citation-generator";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";

export default function CitePage(props: PageProps<"/cite">) {
  return (
    <>
      <PageHeader
        title="APA引用文生成"
        description="論文を選ぶと、APA第7版の参考文献リストと本文中引用を作成します。"
      />
      <Suspense fallback={<Loading />}>
        <CitePageContent searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function CitePageContent({
  searchParams,
}: {
  searchParams: PageProps<"/cite">["searchParams"];
}) {
  // 論文詳細画面の「引用文を生成」から来た場合は、その論文を最初から選択しておく
  const { id } = await searchParams;
  const initialSelectedIds = typeof id === "string" ? [id] : [];

  return <CitationGenerator initialSelectedIds={initialSelectedIds} />;
}
