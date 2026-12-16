import type { Metadata } from "next";
import Link from "next/link";
import { getViewer } from "@/lib/viewer";
import { safeNext } from "@/lib/auth/safeNext";
import SiteHeader from "@/components/SiteHeader";
import TrackOnMount from "@/components/TrackOnMount";
import PlanButtons from "./PlanButtons";
import styles from "@/components/Content.module.css";
import own from "./premium.module.css";

export const metadata: Metadata = {
  title: "Capygames Premium — Unlock Every Past Puzzle",
  description: "Play every past daily Nonogram, Sudoku, Kakuro, Bridges and Nonomini. $2.99/month or $24/year. Today's puzzles stay free.",
  alternates: { canonical: "/premium" },
};

const ROWS: [string, boolean, boolean, boolean][] = [
  ["Today's puzzle in all 5 games", true, true, true],
  ["Streaks & best times saved across devices", false, true, true],
  ["Your solve history", false, true, true],
  ["Every past puzzle (the archive)", false, false, true],
  ["Support an independent, ad-free puzzle site", false, false, true],
];

export default async function PremiumPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  const from = safeNext(sp.from, "/archive");
  const sub = viewer.subscription;

  return (
    <main className={styles.main}>
      <SiteHeader viewer={viewer} />
      <TrackOnMount event="upgrade_viewed" props={{ tier: viewer.tier, from: sp.from ?? "direct" }} />
      <p className={styles.eyebrow}>Premium</p>
      <h1 className={styles.h1}>Never miss a puzzle</h1>
      <p className={styles.lede}>
        Today&apos;s puzzles are free for everyone, always. Premium opens the archive: every past day, in every game, whenever you want one more.
      </p>

      {sp.checkout === "success" && (
        <p className={own.banner} role="status">
          {viewer.tier === "premium"
            ? "You're Premium — thank you! The whole archive is open."
            : "Payment received — your Premium access is being switched on. Refresh in a few seconds."}
          {" "}<Link href={from}>Go to the archive →</Link>
        </p>
      )}
      {sp.checkout === "cancel" && <p className={own.bannerMuted} role="status">Checkout cancelled — nothing was charged.</p>}
      {sp.billing === "error" && <p className={own.bannerMuted} role="alert">We couldn&apos;t open billing. Please try again.</p>}

      <div className={styles.card}>
        <table className={own.table}>
          <thead>
            <tr><th scope="col"><span className="sr-only">Feature</span></th><th scope="col">Guest</th><th scope="col">Free account</th><th scope="col">Premium</th></tr>
          </thead>
          <tbody>
            {ROWS.map(([label, g, f, p]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {[g, f, p].map((v, i) => <td key={i} aria-label={v ? "Included" : "Not included"}>{v ? "✓" : "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={own.plans}>
        {viewer.tier === "premium" ? (
          <div className={styles.card} style={{ textAlign: "center" }}>
            <p style={{ marginBottom: 12 }}>
              You&apos;re Premium{sub?.current_period_end ? ` — ${sub.cancel_at_period_end ? "ends" : "renews"} ${sub.current_period_end.slice(0, 10)}` : ""}.
            </p>
            <a href="/account/billing" className={`${styles.btn} ${styles.btnGhost}`}>Manage subscription</a>
          </div>
        ) : (
          <PlanButtons signedIn={viewer.tier !== "guest"} />
        )}
      </div>

      <p className={styles.muted} style={{ marginTop: 16, textAlign: "center" }}>
        Cancel any time from your account menu. Payments are handled securely by Stripe.
      </p>
    </main>
  );
}
