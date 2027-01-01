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
      title="Ask the companion"
      className={`reader-btn wide${open ? " on" : ""}`}
    >
      <Icon name="sparkles" size={17} />
      <span className="hidden lg:inline">Companion</span>
    </button>
  );
};

export default CompanionButton;
