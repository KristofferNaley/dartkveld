"use client";
import { useState } from "react";
import type { Dart, Multiplier } from "@/games/core/types";
import { keyClass, KeypadFooter, type KeypadProps, RingToggle } from "../../Keypad";

const PREFIX: Record<Multiplier, string> = { 1: "", 2: "D", 3: "T" };
const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);

/** Tastatur for 501/301: velg Single/Dobbel/Trippel, så tallet. Valget går tilbake til Single etter hvert kast. */
export function X01Keypad({ disabled, dartsLeft, canUndo, onDarts, onUndo }: KeypadProps) {
  const [mult, setMult] = useState<Multiplier>(1);

  const send = (dart: Dart) => {
    onDarts([dart]);
    setMult(1);
  };

  return (
    <div className="touch-pad space-y-2.5 max-sm:space-y-2">
      <RingToggle mult={mult} disabled={disabled} onChange={setMult} />
      <div className="grid grid-cols-5 gap-2">
        {NUMBERS.map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => send({ field: n, multiplier: mult })}
            className={`${keyClass} !h-[clamp(2.75rem,8svh,3.5rem)] !text-xl sm:!h-16 sm:!text-2xl`}
          >
            {PREFIX[mult]}
            {n}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" disabled={disabled} onClick={() => send({ field: 25, multiplier: 1 })} className={`${keyClass} max-sm:!h-[clamp(2.75rem,8svh,3.5rem)] !text-xl !leading-tight`}>
          Bull
          <span className="block text-xs font-semibold text-ok">25</span>
        </button>
        <button type="button" disabled={disabled} onClick={() => send({ field: 25, multiplier: 2 })} className={`${keyClass} max-sm:!h-[clamp(2.75rem,8svh,3.5rem)] !text-xl !leading-tight`}>
          Bullseye
          <span className="block text-xs font-semibold text-[#fb7185]">50</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => send({ field: 0, multiplier: 1 })}
          className={`${keyClass} max-sm:!h-[clamp(2.75rem,8svh,3.5rem)] !bg-bg !text-xl text-muted`}
        >
          Bom
        </button>
      </div>
      <KeypadFooter disabled={disabled} dartsLeft={dartsLeft} canUndo={canUndo} onDarts={onDarts} onUndo={onUndo} />
    </div>
  );
}
