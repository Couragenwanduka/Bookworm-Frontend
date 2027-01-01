"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./icons";
import LogoMark from "./logo";

const ROOMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/room", label: "Reading room", icon: "armchair" },
  { href: "/stacks", label: "Browse the stacks", icon: "stacks" },
  { href: "/shelf", label: "My shelf", icon: "bookcase" },
  { href: "/notebook", label: "My notebook", icon: "notebook" },
];

const SETTINGS = { href: "/settings", label: "Settings", icon: "settings" as const };

const Item = ({ href, label, icon, compact }: { href: string; label: string; icon: IconName; compact?: boolean }) => {
  const path = usePathname();
  const on = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`side-link${on ? " on" : ""}${compact ? " compact" : ""}`}>
      <Icon name={icon} size={20} />
      <span>{label}</span>
    </Link>
  );
};

/** The library's rooms: a sidebar on wide screens, a strip of tabs on phones. */
const SideNav = () => (
  <>
    <aside className="side wall hidden lg:flex">
      <Link href="/" className="flex items-center gap-2.5 font-serif text-[22px] font-semibold text-cream mx-2 mb-7">
        <LogoMark size={26} className="text-amber" />
        Bookworm
      </Link>
      <nav className="flex flex-col gap-1" aria-label="Library">
        {ROOMS.map((r) => (
          <Item key={r.href} {...r} />
        ))}
      </nav>
      <div className="mt-auto">
        <Item {...SETTINGS} />
      </div>
    </aside>
    <nav className="lg:hidden wall sticky top-0 z-30 flex items-center gap-1 overflow-x-auto px-3 py-2" aria-label="Library">
      <Link href="/" className="shrink-0 px-2" aria-label="Bookworm home">
        <LogoMark size={24} className="text-amber" />
      </Link>
      {[...ROOMS, SETTINGS].map((r) => (
        <Item key={r.href} {...r} compact />
      ))}
    </nav>
  </>
);

export default SideNav;
