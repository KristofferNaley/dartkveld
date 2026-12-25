"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { selectGroupAction } from "@/app/(app)/grupper/actions";

export interface MenuGroup {
  id: string;
  name: string;
}

/**
 * Velger aktiv gruppe. Lista lukkes ved valg, trykk utenfor og Escape.
 * Den skjules med `hidden` i stedet for å fjernes, så skjemaet rekker å bli sendt.
 */
export function GroupSwitcher({ groups, activeGroupId, onSelect }: { groups: MenuGroup[]; activeGroupId: string | null; onSelect?: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const active = groups.find((g) => g.id === activeGroupId);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault(); // Escape lukker lista først, ikke hele skuffen
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <span className="mb-1 block px-1 text-xs font-medium text-muted">Gruppe</span>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 text-left font-semibold hover:bg-panel-2"
      >
        <span className="truncate">{active?.name ?? "Ingen gruppe"}</span>
        <span className="text-xs text-muted" aria-hidden>
          {open ? "▴" : "▾"}
        </span>
      </button>
      {/* Ligger oppå menyen: ville den skjøvet lenkene ned, flyttet de seg under fingeren når lista lukkes */}
      <div hidden={!open} className="absolute inset-x-0 top-full z-10 mt-1 max-h-[60dvh] overflow-y-auto rounded-xl border border-line bg-bg shadow-xl">
        {groups.map((g) => (
          <form key={g.id} action={selectGroupAction}>
            <input type="hidden" name="groupId" value={g.id} />
            <button
              type="submit"
              onClick={() => {
                setOpen(false);
                onSelect?.();
              }}
              className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left hover:bg-panel-2"
            >
              <span className="truncate">{g.name}</span>
              {g.id === activeGroupId && (
                <span className="text-accent" aria-label="Aktiv">
                  ✓
                </span>
              )}
            </button>
          </form>
        ))}
        <Link
          href="/grupper"
          onClick={() => {
            setOpen(false);
            onSelect?.();
          }}
          className="flex min-h-11 items-center border-t border-line px-3 text-accent hover:bg-panel-2"
        >
          Administrer grupper
        </Link>
      </div>
    </div>
  );
}
