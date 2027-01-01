"use client";

import { type Account, clearDevice, db } from "./local-db";
import { pushAndForget, syncNow } from "./sync";

type AuthResult = { ok: true } | { ok: false; message: string };

async function send(path: string, body: unknown): Promise<AuthResult> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: "We could not reach Bookworm. Check your connection and try again." };
  }
  const data = (await res.json().catch(() => ({}))) as { user?: Account; error?: string };
  if (!res.ok || !data.user) {
    return { ok: false, message: data.error ?? "Something went wrong on our side. Try again." };
  }
  await signedIn(data.user);
  return { ok: true };
}

async function signedIn(user: Account) {
  // Someone else's notes are still here (their session ran out without a
  // sign-out): never upload them into this account. Start clean.
  const before = await db.meta.get("account");
  if (before?.key === "account" && before.value.id !== user.id) {
    await clearDevice();
  }
  await db.meta.put({ key: "account", value: { id: user.id, email: user.email, name: user.name } });
  // Notes made before signing in come along: pushedAt is unset, so all are sent.
  void syncNow();
}

export function signUp(email: string, name: string, password: string) {
  return send("/api/auth/signup", { email, name, password });
}

export function signIn(email: string, password: string) {
  return send("/api/auth/signin", { email, password });
}

export async function signOut(): Promise<{ unsent: boolean }> {
  const sent = await pushAndForget();
  await fetch("/api/auth/signout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
  await db.meta.delete("account");
  return { unsent: !sent };
}

/** Confirms the stored account with the server when the app opens. */
export async function checkSession() {
  // Someone who never signed in here has no session to confirm; asking would
  // only log a 401 in the console on every page.
  if (!(await db.meta.get("account"))) return;
  try {
    const res = await fetch("/api/me", { credentials: "same-origin" });
    if (res.status === 401) {
      await db.meta.bulkDelete(["account", "cursor"]);
      return;
    }
    if (!res.ok) return; // offline or server trouble: keep what we have
    const { user } = (await res.json()) as { user: Account };
    await db.meta.put({ key: "account", value: { id: user.id, email: user.email, name: user.name } });
    void syncNow();
  } catch {
    // Offline: reading and notes keep working; sync waits.
  }
}
