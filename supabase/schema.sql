-- =====================================================================
-- PaperShelf データベース設定
-- Supabase の「SQL Editor」に全文を貼り付けて「Run」を押してください。
-- （何度実行しても壊れないように書いてあります）
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 論文テーブル
-- ---------------------------------------------------------------------
create table if not exists public.papers (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid()
                     references auth.users (id) on delete cascade,
  title            text not null check (char_length(title) > 0),
  authors          jsonb not null default '[]'::jsonb,   -- 著者の配列（順番を保持）
  publication_year integer check (publication_year between 1000 and 2100),
  document_type    text not null default 'journal_article'
                     check (document_type in ('journal_article', 'book', 'chapter', 'conference', 'thesis', 'web')),
  language         text not null default 'en' check (language in ('ja', 'en')),
  journal_name     text not null default '',  -- 雑誌名／書籍名／会議名／サイト名
  publisher        text not null default '',  -- 出版社／大学名
  volume           text not null default '',
  issue            text not null default '',
  pages            text not null default '',
  doi              text not null default '',  -- "10.xxxx/..." の形で保存
  url              text not null default '',
  keywords         text[] not null default '{}',
  storage_type     text not null default 'none' check (storage_type in ('pdf', 'url', 'none')),
  pdf_storage_path text,                       -- 例："{user_id}/{paper_id}.pdf"
  notes            text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- 一覧表示（ユーザーごと・新しい順）を速くする
create index if not exists papers_user_created_idx
  on public.papers (user_id, created_at desc);


-- ---------------------------------------------------------------------
-- 2. 更新日時（updated_at）を自動で更新する
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists papers_set_updated_at on public.papers;
create trigger papers_set_updated_at
  before update on public.papers
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 3. Row Level Security（RLS）
--    ログインしている本人のデータだけ読み書きできるようにする
-- ---------------------------------------------------------------------
alter table public.papers enable row level security;

drop policy if exists "本人の論文を読める" on public.papers;
create policy "本人の論文を読める" on public.papers
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "本人の論文を登録できる" on public.papers;
create policy "本人の論文を登録できる" on public.papers
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "本人の論文を更新できる" on public.papers;
create policy "本人の論文を更新できる" on public.papers
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "本人の論文を削除できる" on public.papers;
create policy "本人の論文を削除できる" on public.papers
  for delete to authenticated
  using ((select auth.uid()) = user_id);


-- ---------------------------------------------------------------------
-- 4. PDF の保存場所（Storage）
--    非公開バケット。ファイルは「{ユーザーID}/{論文ID}.pdf」に保存し、
--    自分のフォルダ（ユーザーID）の中だけ操作できるようにする
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers-pdf', 'papers-pdf', false, 52428800, array['application/pdf'])  -- 最大50MB
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "本人のPDFを読める" on storage.objects;
create policy "本人のPDFを読める" on storage.objects
  for select to authenticated
  using (bucket_id = 'papers-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "本人のPDFをアップロードできる" on storage.objects;
create policy "本人のPDFをアップロードできる" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'papers-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "本人のPDFを差し替えできる" on storage.objects;
create policy "本人のPDFを差し替えできる" on storage.objects
  for update to authenticated
  using (bucket_id = 'papers-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'papers-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "本人のPDFを削除できる" on storage.objects;
create policy "本人のPDFを削除できる" on storage.objects
  for delete to authenticated
  using (bucket_id = 'papers-pdf' and (storage.foldername(name))[1] = (select auth.uid())::text);
