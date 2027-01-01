"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { signIn, signUp } from "@/lib/account";

type Mode = "signin" | "signup";

const AuthForm = ({ mode }: { mode: Mode }) => {
  const router = useRouter();
  // Where to go after signing in: a page inside this site only.
  const asked = useSearchParams().get("next") ?? "";
  const next =
    asked.startsWith("/") && !asked.startsWith("//") ? asked : "/room";
  const carry = next === "/room" ? "" : `?next=${encodeURIComponent(next)}`;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signingUp = mode === "signup";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (signingUp && password.length < 10) {
      setError("Use a password of at least 10 characters.");
      return;
    }
    setBusy(true);
    const res = signingUp
      ? await signUp(email.trim(), name.trim(), password)
      : await signIn(email.trim(), password);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    router.push(next);
    router.refresh();
  };

  const field =
    "mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-ink focus:outline-none";

  return (
    <form
      onSubmit={submit}
      className="bg-card text-ink rounded-2xl p-7 sm:p-9 shadow-[0_24px_50px_rgba(0,0,0,0.4)]"
      noValidate
    >
      <h1 className="font-serif text-3xl font-semibold">
        {signingUp ? "Get a library card" : "Welcome back"}
      </h1>
      <p className="text-muted mt-2">
        {signingUp
          ? "Keep your highlights and notes on every device. Anything you saved before signing up comes with you."
          : "Sign in to bring your notes to this device."}
      </p>

      {signingUp && (
        <label className="block mt-6 text-sm font-medium">
          Your name <span className="font-normal text-muted">(optional)</span>
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={60}
          />
        </label>
      )}
      <label className="block mt-5 text-sm font-medium">
        Email
        <input
          className={field}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          inputMode="email"
        />
      </label>
      <label className="block mt-5 text-sm font-medium" htmlFor="auth-password">
        Password
        <input
          id="auth-password"
          className={field}
          type="password"
          required
          minLength={signingUp ? 10 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={signingUp ? "new-password" : "current-password"}
          aria-describedby={signingUp ? "pw-hint" : undefined}
        />
        {signingUp && (
          <span
            id="pw-hint"
            className="block mt-1.5 text-xs font-normal text-muted"
          >
            At least 10 characters. A short sentence works well.
          </span>
        )}
      </label>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg bg-[#fbe4df] text-[#8a2a1c] px-4 py-3 text-sm"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-6 w-full rounded-xl bg-ink text-cream font-medium py-3.5 hover:brightness-125 disabled:opacity-60"
      >
        {busy
          ? signingUp
            ? "Making your card…"
            : "Signing in…"
          : signingUp
            ? "Create account"
            : "Sign in"}
      </button>

      <p className="mt-5 text-sm text-center text-muted">
        {signingUp ? (
          <>
            Already have a card?{" "}
            <Link
              href={`/signin${carry}`}
              className="text-amber-ink font-medium underline"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link
              href={`/signup${carry}`}
              className="text-amber-ink font-medium underline"
            >
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
};

export default AuthForm;
