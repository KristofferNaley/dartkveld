"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { GroupSwitcher, type MenuGroup } from "./GroupSwitcher";
import { Logo } from "./Logo";

/** Samme grense som Tailwinds xl: fra her står menyen fast, under den ligger den i en skuff. */
const WIDE_SCREEN = "(min-width: 80rem)";

const LINKS = [
  { href: "/", label: "Hjem" },
  { href: "/statistikk", label: "Statistikk" },
  { href: "/historikk", label: "Historikk" },
  { href: "/grupper", label: "Grupper" },
];

interface MenuProps {
  userName: string;
  isAdmin: boolean;
  groups: MenuGroup[];
  activeGroupId: string | null;
}

export function AppMenu(props: MenuProps) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  const open = () => {
    drawer.current?.showModal();
    // Ellers får logoen fokusramme når Safari åpner skuffen
    drawer.current?.focus();
  };

  // Lukk skuffen ved sidebytte (også tilbakeknappen)
  useEffect(() => {
    drawer.current?.close();
  }, [pathname]);

  // En åpen skuff låser resten av siden. Blir skjermen bred nok til fast meny (rotasjon), må den lukkes.
  useEffect(() => {
    const wide = window.matchMedia(WIDE_SCREEN);
    const onChange = () => {
      if (wide.matches) drawer.current?.close();
    };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  // Trykk på en lenke eller på bakgrunnen utenfor skuffen lukker den
  const onDrawerClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget || (e.target as Element).closest("a")) close();
  };

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-panel pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] xl:block">
        <MenuContent {...props} pathname={pathname} />
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur pt-[env(safe-area-inset-top)] xl:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
          <button
            type="button"
            onClick={open}
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-panel-2"
            aria-label="Åpne meny"
            aria-haspopup="dialog"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <Logo />
            Dartkveld
          </Link>
          <Link href="/kamp/ny" className="ml-auto rounded-lg px-3 py-2 text-sm font-semibold text-accent hover:bg-panel-2">
            Ny kamp
          </Link>
        </div>
      </header>

      <dialog
        ref={drawer}
        onClick={onDrawerClick}
        aria-label="Meny"
        tabIndex={-1}
        className="drawer m-0 mr-auto h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-panel p-0 text-inherit outline-none backdrop:bg-black/60"
      >
        <div className="h-full pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)]">
          <MenuContent {...props} pathname={pathname} onClose={close} />
        </div>
      </dialog>
    </>
  );
}

/** Innholdet i menyen, likt i den faste menyen og i skuffen. `onClose` finnes bare i skuffen. */
function MenuContent({ userName, isAdmin, groups, activeGroupId, pathname, onClose }: MenuProps & { pathname: string; onClose?: () => void }) {
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const itemClass = (href: string) =>
    `flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 ${isCurrent(href) ? "bg-panel-2 font-semibold text-white" : "text-muted hover:bg-panel-2 hover:text-white"}`;
  const item = (href: string, label: string) => (
    <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined} className={itemClass(href)}>
      {label}
    </Link>
  );

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto overscroll-contain p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2 px-1 text-lg font-bold">
          <Logo />
          Dartkveld
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Lukk meny" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-panel-2 hover:text-white">
            ✕
          </button>
        )}
      </div>

      {/* key: nullstiller (lukker) gruppevalget ved sidebytte */}
      <GroupSwitcher key={pathname} groups={groups} activeGroupId={activeGroupId} onSelect={onClose} />

      <Link
        href="/kamp/ny"
        aria-current={isCurrent("/kamp/ny") ? "page" : undefined}
        className="flex min-h-11 items-center justify-center rounded-xl bg-accent px-3 font-semibold text-accent-ink hover:brightness-110"
      >
        Ny kamp
      </Link>

      <nav className="flex flex-1 flex-col gap-1" aria-label="Hovedmeny">
        {LINKS.map((l) => item(l.href, l.label))}
        <div className="mt-auto flex flex-col gap-1 border-t border-line pt-2">
          {isAdmin && item("/admin", "Admin")}
          {item("/hjelp", "Hjelp")}
          <Link href="/profil" aria-current={isCurrent("/profil") ? "page" : undefined} className={itemClass("/profil")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 4-6 8-6s8 2 8 6" strokeLinecap="round" />
            </svg>
            <span className="min-w-0">
              <span className="block">Profil</span>
              <span className="block truncate text-xs font-normal text-muted">{userName}</span>
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
