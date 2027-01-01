import type { ReactNode } from "react";
import AccountMenu from "./account-menu";
import Icon from "./icons";
import SideNav from "./side-nav";

/** The signed-in library: rooms on the left, warm paper for the page. */
const AppShell = ({ children }: { children: ReactNode }) => (
  <div className="shell grain">
    <SideNav />
    <div className="shell-main">
      <header className="flex items-center gap-4 mb-7">
        <form action="/stacks" role="search" className="shell-search">
          <Icon name="search" size={18} />
          <label htmlFor="shell-q" className="sr-only">
            Search the library
          </label>
          <input id="shell-q" name="q" placeholder="Search the library for a title or author" autoComplete="off" />
        </form>
        <div className="flex-1" />
        <AccountMenu tone="light" />
      </header>
      {children}
    </div>
  </div>
);

export default AppShell;
