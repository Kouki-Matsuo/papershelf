"use client";

// 論文の削除ボタン（確認ダイアログ付き）

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePaper } from "@/lib/paper-store";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function DeletePaperButton({
  id,
  title,
  iconOnly = false,
  onDeleted,
}: {
  id: string;
  title: string;
  iconOnly?: boolean;
  onDeleted?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          iconOnly ? (
            <Button variant="ghost" size="icon" aria-label="削除" />
          ) : (
            <Button variant="outline" />
          )
        }
      >
        <Trash2 className={iconOnly ? "size-4 text-muted-foreground" : "size-4"} />
        {!iconOnly && "削除"}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>この論文を削除しますか？</AlertDialogTitle>
          <AlertDialogDescription>
            「{title}」を削除します。メモやPDFも一緒に削除され、元に戻せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>キャンセル</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={async () => {
              setOpen(false);
              try {
                await deletePaper(id);
                onDeleted?.();
                toast.success("論文を削除しました");
              } catch {
                toast.error("削除に失敗しました。もう一度お試しください");
              }
            }}
          >
            削除する
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
