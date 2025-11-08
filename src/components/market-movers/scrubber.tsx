"use client";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { GameState } from "@/lib/types";
import { ChevronsLeft, ChevronsRight } from "lucide-react";

interface ScrubberProps {
  tick: number;
  lastTickSeen: number;
  status: GameState['status'];
  onScrub: (tick: number) => void;
  onStep: (direction: -1 | 1) => void;
}

export default function Scrubber({ tick, lastTickSeen, status, onScrub, onStep }: ScrubberProps) {
  const isPaused = status === 'paused';

  return (
    <div className="flex items-center gap-4 rounded-lg border bg-card p-4 shadow-sm">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onStep(-1)}
        disabled={!isPaused || tick <= 0}
        aria-label="Step Back"
      >
        <ChevronsLeft className="h-5 w-5" />
      </Button>
      <Slider
        value={[tick]}
        max={lastTickSeen}
        step={1}
        onValueChange={([val]) => onScrub(val)}
        disabled={status === 'running'}
      />
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onStep(1)}
        disabled={!isPaused || tick >= lastTickSeen}
        aria-label="Step Forward"
      >
        <ChevronsRight className="h-5 w-5" />
      </Button>
    </div>
  );
}
