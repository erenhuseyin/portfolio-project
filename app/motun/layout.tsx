import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { Toaster } from "react-hot-toast";
import ThemeContextProvider from "@/context/theme-context";
import ThemeSwitch from "@/components/theme-switch";
import { createClient } from "@/lib/supabase/server";
import MotunTopbar from "@/components/motun/topbar";
import CommandPalette from "@/components/motun/command-palette";
import type { Board, Folder } from "@/lib/motun/types";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "motun",
  description: "Kişisel not ve planlama alanı",
  robots: { index: false, follow: false },
};

export default async function MotunLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  // proxy.ts already validated the session with Supabase Auth (network call) for every
  // /motun/:path* request, so getSession() here just reads the already-verified cookie
  // instead of paying for a second auth round-trip on every navigation.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  let boards: Board[] = [];
  const foldersByBoard: Record<string, Folder[]> = {};
  if (user) {
    const { data } = await supabase
      .from("boards")
      .select("*")
      .is("deleted_at", null)
      .order("title", { ascending: true });
    boards = (data ?? []) as Board[];

    if (boards.length > 0) {
      const { data: folderRows } = await supabase
        .from("folders")
        .select("*")
        .in(
          "board_id",
          boards.map((b) => b.id)
        )
        .is("deleted_at", null)
        .order("position", { ascending: true });

      for (const folder of (folderRows ?? []) as Folder[]) {
        (foldersByBoard[folder.board_id] ??= []).push(folder);
      }
    }
  }

  return (
    <html lang="tr" className="!scroll-smooth">
      <body
        className={`${inter.className} min-h-screen bg-gray-50 text-gray-950 dark:bg-gray-900 dark:text-gray-50 dark:text-opacity-90`}
      >
        <ThemeContextProvider>
          {user ? (
            <>
              <MotunTopbar email={user.email ?? ""} boards={boards} foldersByBoard={foldersByBoard} />
              <main className="max-w-5xl mx-auto px-4 pb-24 pt-6">{children}</main>
              <CommandPalette />
            </>
          ) : (
            children
          )}
          <ThemeSwitch />
          <Toaster position="top-right" />
        </ThemeContextProvider>
      </body>
    </html>
  );
}
