import type { Metadata, Viewport } from "next";
import { Zen_Maru_Gothic, Zen_Kaku_Gothic_New } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import TimeZoneSync from "@/components/TimeZoneSync";

const zenMaru = Zen_Maru_Gothic({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--maru",
  display: "swap",
});

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--kaku",
  display: "swap",
});

const DESCRIPTION =
  "Daily Nonogram, Sudoku, Kakuro, Bridges and Nonomini puzzles. Play in your browser and track your times and streaks.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Capygames — Daily Nonogram, Sudoku, Kakuro & Bridges Puzzles",
    template: "%s · Capygames",
  },
  description: DESCRIPTION,
  keywords: ["daily nonogram", "daily sudoku", "kakuro online", "hashiwokakero", "bridges puzzle", "picross", "daily puzzle", "logic puzzles", "free puzzle games"],
  applicationName: "Capygames",
  authors: [{ name: "Capysoft" }],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "Capygames",
    title: "Capygames — Daily Logic Puzzles",
    description: DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Capygames — Daily Logic Puzzles",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#F2922B",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${zenMaru.variable} ${zenKaku.variable}`} suppressHydrationWarning>
      <head>
        {/* Anti-FOUC: apply stored theme before first paint */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('capygames-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);}catch(e){}` }} />
      </head>
      <body>
        {children}
        <TimeZoneSync />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
