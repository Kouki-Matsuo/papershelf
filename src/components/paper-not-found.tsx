// 論文が見つからないときの表示（削除済み・URL間違いなど）

import Link from "next/link";

export function PaperNotFound() {
  return (
    <div className="flex h-60 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <p>この論文は見つかりませんでした。削除された可能性があります。</p>
      <Link href="/" className="text-primary underline-offset-4 hover:underline">
        文献一覧に戻る
      </Link>
    </div>
  );
}
