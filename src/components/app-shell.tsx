"use client";

// 画面全体の枠組み
// ・PC（幅1024px以上）：左に固定サイドバー
// ・iPad縦向きなど（幅1024px未満）：上部バー＋メニューボタンでサイドバーを開く

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FilePlus2, Library, LogOut, Menu, Quote } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { getSupabase } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/", label: "文献一覧", icon: Library },
  { href: "/papers/new", label: "新規登録", icon: FilePlus2 },
  { href: "/cite", label: "引用文生成", icon: Quote },
];

function isActive(pathname: string, href: string) {
  if (href === "/") {
    // 一覧と論文詳細（/papers/…）は「文献一覧」を選択中にする
    return pathname === "/" || (pathname.startsWith("/papers/") && pathname !== "/papers/new");
  }
  return pathname.startsWith(href);
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 px-2">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <BookOpen className="size-4" />
      </span>
      <span className="text-base font-semibold tracking-tight">PaperShelf</span>
    </Link>
  );
}

// 現在のURLを読み取り、選択中のメニューを強調表示する
function ActiveNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} onNavigate={onNavigate} />;
}

// URLが分かるまでの一瞬は、強調表示なしのメニューを表示する
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavList pathname="" />}>
      <ActiveNavLinks onNavigate={onNavigate} />
    </Suspense>
  );
}

function NavList({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
            isActive(pathname, href)
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
              : "text-sidebar-foreground hover:bg-sidebar-accent/60",
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function LogoutButton() {
  const logout = async () => {
    await getSupabase().auth.signOut();
    // 画面を完全に読み込み直して、前のアカウントのデータがメモリに残らないようにする（意図的）
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  };
  return (
    <button
      type="button"
      onClick={logout}
      className="mt-auto flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60"
    >
      <LogOut className="size-4" />
      ログアウト
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* PC用サイドバー */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 border-r bg-sidebar px-3 py-5 lg:flex">
        <Logo />
        <NavLinks />
        <LogoutButton />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* iPad・狭い画面用の上部バー */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label="メニューを開く"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <Logo />
        </header>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="w-64 gap-8 bg-sidebar px-3 py-5">
            <SheetTitle className="sr-only">メニュー</SheetTitle>
            <Logo />
            <NavLinks onNavigate={() => setMenuOpen(false)} />
            <LogoutButton />
          </SheetContent>
        </Sheet>

        <main className="flex-1 px-4 py-6 sm:px-8 lg:px-12 lg:py-10">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
