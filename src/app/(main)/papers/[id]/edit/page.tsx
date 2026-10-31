// ② 論文登録画面（編集）

import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PaperEdit } from "@/components/paper-edit";

export default function EditPaperPage(props: PageProps<"/papers/[id]/edit">) {
  return (
    <Suspense fallback={<Loading />}>
      <EditPaperContent params={props.params} />
    </Suspense>
  );
}

async function EditPaperContent({
  params,
}: {
  params: PageProps<"/papers/[id]/edit">["params"];
}) {
  const { id } = await params;
  return <PaperEdit id={id} />;
}
