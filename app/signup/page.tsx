import type { Metadata } from "next";
import SignupForm from "./SignupForm";
import { safeNext } from "@/lib/auth/safeNext";

export const metadata: Metadata = {
  title: "Create a free account",
  description: "Save your daily puzzle streaks, solve times and history across devices. Free.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(sp.next)} />;
}
