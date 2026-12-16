import type { Metadata } from "next";
import SignupForm from "./SignupForm";
import { safeNext } from "@/lib/auth/safeNext";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Save your times and streaks on Capygames.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(sp.next)} />;
}
