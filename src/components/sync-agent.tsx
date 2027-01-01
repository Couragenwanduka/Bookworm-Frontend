"use client";

import { useEffect } from "react";
import { checkSession } from "@/lib/account";
import { setChangeListener } from "@/lib/local-db";
import { applyReadingSize } from "@/lib/reading-size";
import { syncNow, syncSoon } from "@/lib/sync";

/** Mounted once: confirms the session and syncs on edits, reconnects and return visits. */
const SyncAgent = () => {
  useEffect(() => {
    applyReadingSize();
    setChangeListener(() => syncSoon());
    void checkSession();
    const onOnline = () => void syncNow();
    const onVisible = () => {
      if (document.visibilityState === "visible") void syncNow();
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      setChangeListener(() => {});
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
};

export default SyncAgent;
