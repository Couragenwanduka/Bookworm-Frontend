"use client";

import { openCompanion, useCompanionPanel } from "@/lib/companion";

const CompanionButton = () => {
  const { open } = useCompanionPanel();
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => openCompanion()}
      className="justify-self-end rounded-lg border border-white/20 px-3 py-1.5 text-sm text-cream hover:bg-white/10"
    >
      <span aria-hidden>✦ </span>Companion
    </button>
  );
};

export default CompanionButton;
