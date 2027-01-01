"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./local-db";

/**
 * Whether a reader is signed in on this device: true or false, or undefined
 * while the local database is still opening (show neither state yet).
 */
export function useSignedIn(): boolean | undefined {
  return useLiveQuery(async () => Boolean(await db.meta.get("account")));
}
