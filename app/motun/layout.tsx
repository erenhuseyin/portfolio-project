import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import "./motun.css";
import { Toaster } from "react-hot-toast";
import ThemeContextProvider from "@/context/theme-context";
import ThemeSwitch from "@/components/theme-switch";
import { createClient } from "@/lib/supabase/server";
import { getBoards, getAllFolders } from "@/lib/motun/queries";
import MotunTopbar from "@/components/motun/topbar";
import MobileNav from "@/components/motun/mobile-nav";
import CommandPalette from "@/components/motun/command-palette";
import type { Folder } from "@/lib/motun/types";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "motun",
  description: "Kişisel not ve planlama alanı",
  robots: { index: false, follow: false },
};

// viewport-fit=cover lets the bottom tab bar pad itself with env(safe-area-inset-bottom).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function MotunLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  // proxy.ts already verified the session (getClaims) for every /motun/:path* request,
  // so getSession() here just reads the cookie instead of another auth round-trip.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  // Boards and folders in parallel (folders used to wait for the board ids). Both are
  // React-cached, so pages below reuse them within the same render.
  const [boards, folders] = user ? await Promise.all([getBoards(), getAllFolders()]) : [[], []];
  const boardIds = new Set(boards.map((b) => b.id));
  const foldersByBoard: Record<string, Folder[]> = {};
  for (const folder of folders) {
    if (boardIds.has(folder.board_id)) (foldersByBoard[folder.board_id] ??= []).push(folder);
  }

  return (
    <html lang="tr" className="!scroll-smooth">
      <body
        className={`motun ${inter.className} min-h-screen bg-gray-50 text-gray-950 dark:bg-gray-900 dark:text-gray-50 dark:text-opacity-90`}
      >
        <ThemeContextProvider>
          {user ? (
            <>
              <MotunTopbar email={user.email ?? ""} boards={boards} foldersByBoard={foldersByBoard} />
              <main className="max-w-5xl mx-auto px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-24">
                {children}
              </main>
              <MobileNav boards={boards} />
              <CommandPalette />
            </>
          ) : (
            <>
              {children}
              <ThemeSwitch />
            </>
          )}
          <Toaster position="top-center" />
        </ThemeContextProvider>
      </body>
    </html>
  );
}
