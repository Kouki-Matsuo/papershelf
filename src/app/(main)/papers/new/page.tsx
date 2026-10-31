// ② 論文登録画面（新規）

import { PageHeader } from "@/components/page-header";
import { PaperForm } from "@/components/paper-form";

export default function NewPaperPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="論文を登録" description="論文の書誌情報と保存方法を入力してください。" />
      <PaperForm />
    </div>
  );
}
