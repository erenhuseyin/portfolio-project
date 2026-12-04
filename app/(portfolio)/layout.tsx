import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "../globals.css";
import "./site.css";
import SiteProvider from "@/components/site/site-provider";
import Topbar from "@/components/site/topbar";

const plexSans = IBM_Plex_Sans({
  // Variable font (wght 100–700): no weight list needed.
  // Only latin is preloaded; latin-ext (Turkish İ ş ğ) still loads on demand via unicode-range.
  subsets: ["latin"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  // Only latin is preloaded; latin-ext (Turkish İ ş ğ) still loads on demand via unicode-range.
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hüseyin Eren · Software Developer",
  description: "Software developer in payment systems and fintech, working across Java, frontend, design and AI.",
};

// Runs before paint: applies the saved theme (light unless the visitor chose dark) and language
// (English unless the visitor chose Turkish; the browser language is ignored on purpose).
const bootScript = `try{var d=document.documentElement;if(localStorage.getItem("site-theme")==="dark")d.classList.add("dark");if(localStorage.getItem("site-lang")==="tr")d.lang="tr"}catch(e){}`;

export default function PortfolioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`site ${plexSans.variable} ${plexMono.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        {/* Plain inline script on purpose: it must run before first paint to avoid a theme flash.
            next/script "beforeInteractive" only queues it for Next's runtime, which is too late.
            React logs a dev-only "script tag" warning for this; it is harmless. */}
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-screen">
        <SiteProvider>
          <Topbar />
          {children}
        </SiteProvider>
      </body>
    </html>
  );
}
