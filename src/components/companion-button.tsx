"use client";

import { openCompanion, useCompanionPanel } from "@/lib/companion";
import Icon from "./icons";

const CompanionButton = () => {
  const { open } = useCompanionPanel();
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => openCompanion()}
      className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-cream hover:bg-white/10"
    >
      <Icon name="sparkles" size={17} />
      <span className="hidden sm:inline">Companion</span>
    </button>
  );
};

export default CompanionButton;
