"use client";

// ② 論文登録フォーム（新規登録と編集の両方で使う）
// 入力内容をチェックしてから保存します。

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileUp, Link2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { normalizeDoi } from "@/lib/apa";
import { createPaper, updatePaper } from "@/lib/paper-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DOCUMENT_TYPE_LABELS,
  LANGUAGE_LABELS,
  type Author,
  type DocumentType,
  type Language,
  type Paper,
  type PaperInput,
} from "@/lib/types";

const EMPTY_PERSON: Author = { kind: "person", family: "", given: "" };

// ---- 小さな部品 ----

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-5 sm:p-6">
      <h2 className="mb-5 text-base font-semibold">{title}</h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-xs text-destructive">必須</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

// ---- 著者入力欄（複数対応） ----

function AuthorsField({
  authors,
  onChange,
  error,
}: {
  authors: Author[];
  onChange: (authors: Author[]) => void;
  error?: string;
}) {
  const update = (index: number, author: Author) =>
    onChange(authors.map((a, i) => (i === index ? author : a)));
  const remove = (index: number) => onChange(authors.filter((_, i) => i !== index));

  return (
    <Field label="著者名" required error={error} hint="論文に記載された順番で入力してください。">
      <div className="flex flex-col gap-2">
        {authors.map((author, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-right text-xs text-muted-foreground">
              {i + 1}
            </span>
            <Select
              value={author.kind}
              items={{ person: "個人", organization: "団体" }}
              onValueChange={(kind) =>
                update(
                  i,
                  kind === "organization"
                    ? { kind: "organization", name: "" }
                    : { ...EMPTY_PERSON },
                )
              }
            >
              <SelectTrigger className="h-9 w-20 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="person">個人</SelectItem>
                <SelectItem value="organization">団体</SelectItem>
              </SelectContent>
            </Select>
            {author.kind === "person" ? (
              <>
                <Input
                  aria-label={`著者${i + 1}の姓`}
                  placeholder="姓（例：Yamada／山田）"
                  value={author.family}
                  onChange={(e) => update(i, { ...author, family: e.target.value })}
                  className="h-9"
                />
                <Input
                  aria-label={`著者${i + 1}の名`}
                  placeholder="名（例：Taro／太郎）"
                  value={author.given}
                  onChange={(e) => update(i, { ...author, given: e.target.value })}
                  className="h-9"
                />
              </>
            ) : (
              <Input
                aria-label={`著者${i + 1}の団体名`}
                placeholder="団体名（例：World Health Organization）"
                value={author.name}
                onChange={(e) => update(i, { ...author, name: e.target.value })}
                className="h-9"
              />
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="この著者を削除"
              disabled={authors.length === 1}
              onClick={() => remove(i)}
            >
              <X className="size-4 text-muted-foreground" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => onChange([...authors, { ...EMPTY_PERSON }])}
        >
          <Plus className="size-4" />
          著者を追加
        </Button>
      </div>
    </Field>
  );
}

// ---- 保存方法（URL／PDF） ----

function StorageField({
  storage,
  onChange,
  existingPdf,
  file,
  onFileChange,
  error,
}: {
  storage: "url" | "pdf";
  onChange: (s: "url" | "pdf") => void;
  existingPdf: boolean;
  file: File | null;
  onFileChange: (file: File | null) => void;
  error?: string;
}) {
  const options = [
    { value: "url" as const, label: "URLで保存", icon: Link2 },
    { value: "pdf" as const, label: "PDFをアップロード", icon: FileUp },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {options.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={storage === value}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm transition-colors",
              storage === value
                ? "border-primary bg-accent font-medium text-accent-foreground"
                : "hover:bg-muted",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {storage === "url" ? (
        <p className="text-sm text-muted-foreground">
          基本情報に入力したURLから論文を開きます。
          {existingPdf && (
            <span className="mt-1 block text-destructive">
              保存すると、登録済みのPDFは削除されます。
            </span>
          )}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <label
            htmlFor="pdf"
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors hover:bg-muted/50",
              error && "border-destructive/60",
            )}
          >
            <FileUp className="size-6 text-muted-foreground" />
            <span className="text-sm font-medium break-all">
              {file?.name ?? (existingPdf ? "PDFを差し替える（任意）" : "PDFファイルを選択")}
            </span>
            <span className="text-xs text-muted-foreground">
              {existingPdf && !file
                ? "PDFは登録済みです。差し替える場合のみ選択してください（最大50MB）"
                : "クリックしてファイルを選んでください（最大50MB）"}
            </span>
            <input
              id="pdf"
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
            />
          </label>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      )}
    </>
  );
}

// ---- 論文の種類ごとに表示する入力欄 ----

/** 掲載雑誌名欄のラベル（null の種類では欄を表示しない） */
const CONTAINER_LABELS: Record<DocumentType, string | null> = {
  journal_article: "掲載雑誌名",
  book: null,
  chapter: "書籍名",
  conference: "論文集・会議名",
  thesis: null,
  web: "サイト名",
};

/** 出版社欄のラベル（null の種類では欄を表示しない） */
const PUBLISHER_LABELS: Record<DocumentType, string | null> = {
  journal_article: null,
  book: "出版社",
  chapter: "出版社",
  conference: null,
  thesis: "大学名",
  web: null,
};

const SHOW_VOLUME_ISSUE: DocumentType[] = ["journal_article"];
const SHOW_PAGES: DocumentType[] = ["journal_article", "chapter", "conference"];

/** タイトルに日本語（ひらがな・カタカナ・漢字）が含まれていれば日本語と判定 */
function detectLanguage(title: string): Language {
  return /[\u3040-\u30ff\u4e00-\u9fff]/.test(title) ? "ja" : "en";
}

// ---- フォーム本体 ----

type FormState = {
  title: string;
  authors: Author[];
  year: string;
  document_type: DocumentType;
  language: Language;
  journal_name: string;
  publisher: string;
  volume: string;
  issue: string;
  pages: string;
  doi: string;
  url: string;
  keywords: string;
  storage: "url" | "pdf";
};

type Errors = Partial<Record<"title" | "authors" | "year" | "doi" | "url" | "pdf", string>>;

const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB

function initialState(paper?: Paper): FormState {
  return {
    title: paper?.title ?? "",
    authors: paper?.authors.length ? paper.authors : [{ ...EMPTY_PERSON }],
    year: paper?.publication_year?.toString() ?? "",
    document_type: paper?.document_type ?? "journal_article",
    language: paper?.language ?? "en",
    journal_name: paper?.journal_name ?? "",
    publisher: paper?.publisher ?? "",
    volume: paper?.volume ?? "",
    issue: paper?.issue ?? "",
    pages: paper?.pages ?? "",
    doi: paper?.doi ?? "",
    url: paper?.url ?? "",
    keywords: paper?.keywords.join("、") ?? "",
    storage: paper?.storage_type === "pdf" ? "pdf" : "url",
  };
}

/** 入力内容をチェックし、問題があればエラーメッセージを返す */
function validate(form: FormState, pdfFile: File | null, hasExistingPdf: boolean): Errors {
  const errors: Errors = {};
  if (!form.title.trim()) errors.title = "論文タイトルを入力してください";
  const hasAuthor = form.authors.some((a) =>
    a.kind === "organization" ? a.name.trim() : a.family.trim(),
  );
  if (!hasAuthor) errors.authors = "著者を1名以上入力してください（姓または団体名）";
  if (form.year.trim() && !/^\d{4}$/.test(form.year.trim())) {
    errors.year = "発行年は4桁の数字で入力してください（例：2024）";
  }
  const doi = normalizeDoi(form.doi);
  if (doi && !doi.startsWith("10.")) {
    errors.doi = "DOIは「10.」から始まる形式で入力してください";
  }
  const url = form.url.trim();
  if (url && !/^https?:\/\//.test(url)) {
    errors.url = "URLは http:// または https:// から入力してください";
  } else if (form.storage === "url" && !url) {
    errors.url = "「URLで保存」を選んだ場合はURLを入力してください";
  }
  if (form.storage === "pdf") {
    if (!pdfFile && !hasExistingPdf) errors.pdf = "PDFファイルを選択してください";
    else if (pdfFile && pdfFile.type !== "application/pdf") errors.pdf = "PDFファイルを選択してください";
    else if (pdfFile && pdfFile.size > MAX_PDF_SIZE) errors.pdf = "PDFファイルは50MB以下にしてください";
  }
  return errors;
}

/** フォームの内容を保存用のデータに変換する（表示していない欄は空にする） */
function toPaperInput(form: FormState): PaperInput {
  const type = form.document_type;
  return {
    title: form.title.trim(),
    authors: form.authors
      .filter((a) => (a.kind === "organization" ? a.name.trim() : a.family.trim()))
      .map((a) =>
        a.kind === "organization"
          ? { kind: "organization", name: a.name.trim() }
          : { kind: "person", family: a.family.trim(), given: a.given.trim() },
      ),
    publication_year: form.year.trim() ? Number(form.year.trim()) : null,
    document_type: type,
    language: form.language,
    journal_name: CONTAINER_LABELS[type] ? form.journal_name.trim() : "",
    publisher: PUBLISHER_LABELS[type] ? form.publisher.trim() : "",
    volume: SHOW_VOLUME_ISSUE.includes(type) ? form.volume.trim() : "",
    issue: SHOW_VOLUME_ISSUE.includes(type) ? form.issue.trim() : "",
    pages: SHOW_PAGES.includes(type) ? form.pages.trim() : "",
    doi: normalizeDoi(form.doi),
    url: form.url.trim(),
    keywords: form.keywords
      .split(/[、,，]/)
      .map((k) => k.trim())
      .filter(Boolean),
    storage_type: form.storage,
  };
}

export function PaperForm({ paper }: { paper?: Paper }) {
  const router = useRouter();
  const isEdit = Boolean(paper);
  const [form, setForm] = useState<FormState>(() => initialState(paper));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const hasExistingPdf = Boolean(paper?.pdf_storage_path);
  // 新規登録で言語を手動で選んでいない間は、タイトルから自動判定する
  const languageTouched = useRef(isEdit);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleTitleChange = (title: string) => {
    setForm((f) => ({
      ...f,
      title,
      language: languageTouched.current ? f.language : detectLanguage(title),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(form, pdfFile, hasExistingPdf);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("入力内容を確認してください");
      // 最初のエラー欄までスクロールして入力できる状態にする
      setTimeout(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    setSaving(true);
    try {
      const input = toPaperInput(form);
      if (paper) {
        await updatePaper(paper.id, input, pdfFile);
        toast.success("変更を保存しました");
        router.push(`/papers/${paper.id}`);
      } else {
        const created = await createPaper(input, pdfFile);
        toast.success("論文を登録しました");
        router.push(`/papers/${created.id}`);
      }
    } catch {
      toast.error("保存に失敗しました。もう一度お試しください");
      setSaving(false);
    }
  };

  const type = form.document_type;
  const containerLabel = CONTAINER_LABELS[type];
  const publisherLabel = PUBLISHER_LABELS[type];
  const showVolumeIssue = SHOW_VOLUME_ISSUE.includes(type);
  const showPages = SHOW_PAGES.includes(type);
  const cancelHref = paper ? `/papers/${paper.id}` : "/";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <Section title="基本情報">
        <Field label="論文タイトル" htmlFor="title" required error={errors.title}>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="論文のタイトル"
            aria-invalid={Boolean(errors.title)}
          />
        </Field>

        <AuthorsField
          authors={form.authors}
          onChange={(authors) => set("authors", authors)}
          error={errors.authors}
        />

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="発行年" htmlFor="year" error={errors.year}>
            <Input
              id="year"
              inputMode="numeric"
              placeholder="例：2024"
              value={form.year}
              onChange={(e) => set("year", e.target.value)}
              aria-invalid={Boolean(errors.year)}
            />
          </Field>
          <Field label="論文の種類">
            <Select
              value={form.document_type}
              items={DOCUMENT_TYPE_LABELS}
              onValueChange={(v) => set("document_type", v as DocumentType)}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="言語">
            <Select
              value={form.language}
              items={LANGUAGE_LABELS}
              onValueChange={(v) => {
                languageTouched.current = true;
                set("language", v as Language);
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        {containerLabel && (
          <Field label={containerLabel} htmlFor="journal">
            <Input
              id="journal"
              value={form.journal_name}
              onChange={(e) => set("journal_name", e.target.value)}
            />
          </Field>
        )}

        {publisherLabel && (
          <Field label={publisherLabel} htmlFor="publisher">
            <Input
              id="publisher"
              value={form.publisher}
              onChange={(e) => set("publisher", e.target.value)}
            />
          </Field>
        )}

        {(showVolumeIssue || showPages) && (
          <div className="grid grid-cols-3 gap-5">
            {showVolumeIssue && (
              <>
                <Field label="巻" htmlFor="volume">
                  <Input
                    id="volume"
                    value={form.volume}
                    onChange={(e) => set("volume", e.target.value)}
                    placeholder="例：12"
                  />
                </Field>
                <Field label="号" htmlFor="issue">
                  <Input
                    id="issue"
                    value={form.issue}
                    onChange={(e) => set("issue", e.target.value)}
                    placeholder="例：3"
                  />
                </Field>
              </>
            )}
            {showPages && (
              <Field label="ページ" htmlFor="pages">
                <Input
                  id="pages"
                  value={form.pages}
                  onChange={(e) => set("pages", e.target.value)}
                  placeholder="例：45-67"
                />
              </Field>
            )}
          </div>
        )}

        <Field
          label="DOI"
          htmlFor="doi"
          error={errors.doi}
          hint="「10.」から始まる文字列、または https://doi.org/ から始まるURLを入力できます。"
        >
          <Input
            id="doi"
            value={form.doi}
            onChange={(e) => set("doi", e.target.value)}
            placeholder="例：10.1037/xxxx"
            aria-invalid={Boolean(errors.doi)}
          />
        </Field>

        <Field label="URL" htmlFor="url" error={errors.url}>
          <Input
            id="url"
            type="url"
            value={form.url}
            onChange={(e) => set("url", e.target.value)}
            placeholder="https://"
            aria-invalid={Boolean(errors.url)}
          />
        </Field>

        <Field
          label="キーワード"
          htmlFor="keywords"
          hint="複数ある場合は「、」または「,」で区切ってください。検索に使われます。"
        >
          <Input
            id="keywords"
            value={form.keywords}
            onChange={(e) => set("keywords", e.target.value)}
            placeholder="例：睡眠、ワーキングメモリ"
          />
        </Field>
      </Section>

      <Section title="保存方法">
        <StorageField
          storage={form.storage}
          onChange={(storage) => set("storage", storage)}
          existingPdf={hasExistingPdf}
          file={pdfFile}
          onFileChange={setPdfFile}
          error={errors.pdf}
        />
      </Section>

      <div className="flex justify-end gap-3">
        <Button variant="outline" size="lg" nativeButton={false} render={<Link href={cancelHref} />}>
          キャンセル
        </Button>
        <Button type="submit" size="lg" className="px-6" disabled={saving}>
          {saving ? "保存中…" : isEdit ? "変更を保存" : "登録する"}
        </Button>
      </div>
    </form>
  );
}
