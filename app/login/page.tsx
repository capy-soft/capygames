import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import { safeNext } from "@/lib/auth/safeNext";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  auth: "That sign-in link didn't work. Please try again.",
  link: "That email link has expired or was already used. Sign in, or request a new link.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return <LoginForm next={safeNext(sp.next)} initialError={sp.error ? ERRORS[sp.error] ?? ERRORS.auth : null} />;
}
