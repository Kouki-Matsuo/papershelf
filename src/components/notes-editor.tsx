"use client";

// 論文詳細画面のメモ欄（長文対応）

import { useState } from "react";
import { toast } from "sonner";
import { updateNotes } from "@/lib/paper-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function NotesEditor({
  paperId,
  savedNotes,
}: {
  paperId: string;
  savedNotes: string;
}) {
  const [notes, setNotes] = useState(savedNotes);
  const changed = notes !== savedNotes;

  const save = async () => {
    try {
      await updateNotes(paperId, notes);
      toast.success("メモを保存しました");
    } catch {
      toast.error("メモの保存に失敗しました");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={"研究目的、研究方法、主な結果、考察、自分の研究との関連など、自由に記録できます。"}
        className="min-h-80 resize-y p-4 text-[15px] leading-relaxed"
      />
      <div className="flex items-center justify-end gap-3">
        <span className="text-xs text-muted-foreground">
          {changed && "未保存の変更があります　"}
          {notes.length.toLocaleString()} 文字
        </span>
        <Button
          disabled={!changed}
          onClick={save}
        >
          メモを保存
        </Button>
      </div>
    </div>
  );
}
