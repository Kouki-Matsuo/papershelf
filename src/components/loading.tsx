// データ読み込み中に表示する簡単なプレースホルダー

export function Loading() {
  return (
    <div className="flex h-60 items-center justify-center text-sm text-muted-foreground">
      読み込み中…
    </div>
  );
}
