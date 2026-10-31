// ③ 論文詳細画面

import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PaperDetail } from "@/components/paper-detail";

export default function PaperDetailPage(props: PageProps<"/papers/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PaperDetailContent params={props.params} />
    </Suspense>
  );
}

async function PaperDetailContent({
  params,
}: {
  params: PageProps<"/papers/[id]">["params"];
}) {
  const { id } = await params;
  return <PaperDetail id={id} />;
}
