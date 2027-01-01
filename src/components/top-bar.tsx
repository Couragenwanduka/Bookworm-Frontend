import Link from "next/link";
import type { ReactNode } from "react";
import AccountMenu from "./account-menu";
import LogoMark from "./logo";

const TopBar = ({ children, hideAccount }: { children?: ReactNode; hideAccount?: boolean }) => (
  <header className="relative z-10 flex items-center gap-4 sm:gap-6 px-5 sm:px-10 h-16">
    <Link href="/" className="flex items-center gap-2.5 font-serif text-xl font-semibold text-cream">
      <LogoMark className="text-amber" size={24} />
      Bookworm
    </Link>
    <nav className="flex items-center gap-5 text-sm text-sky sm:ml-4">
      <Link href="/room" className="hover:text-cream hidden sm:inline">
        Reading room
      </Link>
      <Link href="/stacks" className="hover:text-cream">
        Stacks
      </Link>
      <Link href="/notebook" className="hover:text-cream hidden sm:inline">
        Notebook
      </Link>
    </nav>
    <div className="flex-1" />
    {children}
    {!hideAccount && <AccountMenu />}
  </header>
);

export default TopBar;
