import Link from "next/link";
import type { ReactNode } from "react";
import AccountMenu from "./account-menu";

const BookIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h13" strokeLinejoin="round" />
    <path d="M9 7h6" strokeLinecap="round" />
  </svg>
);

const TopBar = ({ children, hideAccount }: { children?: ReactNode; hideAccount?: boolean }) => (
  <header className="relative z-10 flex items-center gap-6 px-6 sm:px-10 h-16">
    <Link href="/" className="flex items-center gap-2.5 font-serif text-xl font-semibold text-cream">
      <span className="text-amber">
        <BookIcon />
      </span>
      Bookworm
    </Link>
    <nav className="flex items-center gap-5 text-sm text-sky ml-4">
      <Link href="/" className="hover:text-cream">
        Shelf
      </Link>
      <Link href="/notebook" className="hover:text-cream">
        Notebook
      </Link>
    </nav>
    <div className="flex-1" />
    {children}
    {!hideAccount && <AccountMenu />}
  </header>
);

export default TopBar;
