"use client";

// 論文データの保存・読み込みをまとめたファイル（Supabase に保存）
// ・他のユーザーのデータは、Supabase 側の RLS により読み書きできない
// ・アプリに戻ってきたとき（タブ切り替え・iPadのロック解除など）に最新データを読み込み直す
//   → Windows と iPad の間で内容がそろう

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getSupabase } from "./supabase/client";
import type { Paper, PaperInput } from "./types";

const PDF_BUCKET = "papers-pdf";

// ---- 読み込んだデータを画面と共有するしくみ ----

const listeners = new Set<() => void>();
let papers: Paper[] | null = null; // null = まだ読み込んでいない
let loading = false;

function setPapers(next: Paper[]) {
  papers = next;
  listeners.forEach((notify) => notify());
}

async function loadPapers() {
  if (loading) return;
  loading = true;
  const { data, error } = await getSupabase()
    .from("papers")
    .select("*")
    .order("created_at", { ascending: false });
  loading = false;
  if (error) {
    toast.error("論文の読み込みに失敗しました。通信状況を確認してください");
    return;
  }
  setPapers(data as Paper[]);
}

function onVisible() {
  if (document.visibilityState === "visible") loadPapers();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    if (papers === null) loadPapers();
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

/**
 * 論文一覧を取得する（新しく登録した順）。
 * 読み込み前は null を返すので、画面側では「読み込み中」を表示する。
 */
export function usePapers(): Paper[] | null {
  return useSyncExternalStore(
    subscribe,
    () => papers,
    () => null,
  );
}

function replaceInCache(updated: Paper) {
  setPapers((papers ?? []).map((p) => (p.id === updated.id ? updated : p)));
}

// ---- PDF ----

async function uploadPdf(paper: Paper, file: File): Promise<Paper> {
  const supabase = getSupabase();
  // 保存場所は「ユーザーID/論文ID.pdf」（自分のフォルダにしか保存できない設定）
  const path = `${paper.user_id}/${paper.id}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(PDF_BUCKET)
    .upload(path, file, { upsert: true, contentType: "application/pdf" });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("papers")
    .update({ pdf_storage_path: path, storage_type: "pdf" })
    .eq("id", paper.id)
    .select()
    .single();
  if (error) throw error;
  return data as Paper;
}

async function removePdf(path: string) {
  const { error } = await getSupabase().storage.from(PDF_BUCKET).remove([path]);
  if (error) console.error("PDFの削除に失敗しました", error);
}

/** PDF を表示するための一時的なURL（1時間で無効になる）を作る */
export async function getPdfUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(PDF_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

// ---- 登録・更新・削除 ----

export async function createPaper(input: PaperInput, pdfFile?: File | null): Promise<Paper> {
  const { data, error } = await getSupabase().from("papers").insert(input).select().single();
  if (error) throw error;
  let paper = data as Paper;
  setPapers([paper, ...(papers ?? [])]);

  if (pdfFile) {
    try {
      paper = await uploadPdf(paper, pdfFile);
      replaceInCache(paper);
    } catch (e) {
      // 論文情報は保存済みなので、PDFだけ失敗したことを伝える
      toast.error("PDFのアップロードに失敗しました。編集画面からもう一度お試しください");
      console.error(e);
    }
  }
  return paper;
}

export async function updatePaper(
  id: string,
  input: PaperInput,
  pdfFile?: File | null,
): Promise<void> {
  const current = papers?.find((p) => p.id === id);
  // 「URLで保存」に変更した場合は、登録済みのPDFを削除する
  const dropPdf = input.storage_type !== "pdf" && current?.pdf_storage_path;
  if (dropPdf) await removePdf(current.pdf_storage_path!);

  const { data, error } = await getSupabase()
    .from("papers")
    .update(dropPdf ? { ...input, pdf_storage_path: null } : input)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  let paper = data as Paper;
  if (pdfFile) paper = await uploadPdf(paper, pdfFile);
  replaceInCache(paper);
}

export async function updateNotes(id: string, notes: string): Promise<void> {
  const { data, error } = await getSupabase()
    .from("papers")
    .update({ notes })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  replaceInCache(data as Paper);
}

export async function deletePaper(id: string): Promise<void> {
  const current = papers?.find((p) => p.id === id);
  const { error } = await getSupabase().from("papers").delete().eq("id", id);
  if (error) throw error;
  if (current?.pdf_storage_path) await removePdf(current.pdf_storage_path);
  setPapers((papers ?? []).filter((p) => p.id !== id));
}
