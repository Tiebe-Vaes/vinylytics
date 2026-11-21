"use client";

import { useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * An album you can turn over: the front is the sleeve, the back is its liner
 * side. A 3D turn on Y; under reduced motion it swaps without turning.
 */
export function FlipSleeve({ front, back, label }: { front: ReactNode; back: ReactNode; label: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="grid gap-3">
      <div className="[perspective:1600px]">
        <div className="relative grid transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
          style={{ transform: flipped ? "rotateY(180deg)" : "none" }}>
          <div className="[grid-area:1/1] [backface-visibility:hidden]" aria-hidden={flipped} inert={flipped}>{front}</div>
          <div className="[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)]" aria-hidden={!flipped} inert={!flipped}>{back}</div>
        </div>
      </div>
      <Button variant="outline" className="min-h-11 justify-self-start" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
        <RotateCcw aria-hidden="true" />{flipped ? "Front of the sleeve" : label}
      </Button>
    </div>
  );
}
