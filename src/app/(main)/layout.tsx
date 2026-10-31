// ログイン後の画面の共通レイアウト（サイドバー付き）

import { AppShell } from "@/components/app-shell";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
