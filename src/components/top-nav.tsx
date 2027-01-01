"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountMenu from "./account-menu";
import Icon, { type IconName } from "./icons";
import LogoMark from "./logo";

const DRAWERS: { href: string; label: string; icon: IconName }[] = [
  { href: "/room", label: "Reading room", icon: "armchair" },
  { href: "/stacks", label: "The stacks", icon: "stacks" },
  { href: "/shelf", label: "My shelf", icon: "bookcase" },
  { href: "/notebook", label: "Notebook", icon: "notebook" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

/** The library's rooms as a card-catalogue cabinet: the room you are in is the drawer pulled out. */
const TopNav = () => {
  const path = usePathname();
  return (
    <header className="cabinet">
      <div className="cabinet-inner">
        <Link href="/" className="flex items-center gap-2.5 font-serif text-[21px] font-semibold text-cream shrink-0">
          <LogoMark size={26} className="text-amber" />
          <span className="hidden sm:inline lg:hidden xl:inline">Bookworm</span>
        </Link>

        <nav className="drawers" aria-label="Library">
          {DRAWERS.map((d) => {
            const on = path === d.href || path.startsWith(`${d.href}/`);
            const iconOnly = d.href === "/settings";
            return (
              <Link
                key={d.href}
                href={d.href}
                aria-current={on ? "page" : undefined}
                aria-label={d.label}
                title={d.label}
                className={`drawer${on ? " on" : ""}`}
              >
                <span className="plate">
                  <Icon name={d.icon} size={15} />
                  {!iconOnly && <span className="drawer-label">{d.label}</span>}
                </span>
                <span className="knob" aria-hidden />
              </Link>
            );
          })}
        </nav>

        <form action="/stacks" role="search" className="slip">
          <label htmlFor="slip-q" className="slip-label">
            Call slip
          </label>
          <input id="slip-q" name="q" placeholder="Title or author…" autoComplete="off" />
          <button type="submit" aria-label="Search the library">
            <Icon name="search" size={17} />
          </button>
        </form>

        <div className="shrink-0 ml-auto xl:ml-0">
          <AccountMenu />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
