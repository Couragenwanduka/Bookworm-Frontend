"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSignedIn } from "@/lib/use-signed-in";
import AccountMenu from "./account-menu";
import Icon, { type IconName } from "./icons";
import LogoMark from "./logo";

// Signed-out visitors see only the stacks; the other rooms need a library card.
const ROOMS: { href: string; label: string; icon: IconName; open?: boolean }[] =
  [
    { href: "/room", label: "Reading room", icon: "armchair" },
    { href: "/stacks", label: "Stacks", icon: "stacks", open: true },
    { href: "/shelf", label: "My shelf", icon: "bookcase" },
    { href: "/notebook", label: "Notebook", icon: "notebook" },
  ];

/** The library's rooms in one slim bar across the top. */
const TopNav = () => {
  const path = usePathname();
  const signedIn = useSignedIn() === true;
  const isOn = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <header className="topnav wall">
      <div className="topnav-inner">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-serif text-xl font-semibold text-cream shrink-0"
        >
          <LogoMark size={24} className="text-amber" />
          <span className="hidden md:inline">Bookworm</span>
        </Link>

        <nav className="topnav-links" aria-label="Library">
          {ROOMS.filter((r) => r.open || signedIn).map((r) => (
            <Link
              key={r.href}
              href={r.href}
              aria-current={isOn(r.href) ? "page" : undefined}
              className={`topnav-link${isOn(r.href) ? " on" : ""}`}
            >
              <Icon name={r.icon} size={18} />
              <span>{r.label}</span>
            </Link>
          ))}
        </nav>

        <form action="/stacks" role="search" className="topnav-search">
          <Icon name="search" size={16} />
          <label htmlFor="nav-q" className="sr-only">
            Search the library
          </label>
          <input
            id="nav-q"
            name="q"
            placeholder="Search titles or authors"
            autoComplete="off"
          />
        </form>

        <div className="flex items-center gap-1 shrink-0 ml-auto lg:ml-0">
          {signedIn && (
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              aria-current={isOn("/settings") ? "page" : undefined}
              className={`topnav-link icon${isOn("/settings") ? " on" : ""}`}
            >
              <Icon name="settings" size={18} />
            </Link>
          )}
          <AccountMenu />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
