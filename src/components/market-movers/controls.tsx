"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GameState } from "@/lib/types";
import { Pause, Play, RefreshCw } from "lucide-react";

interface ControlsProps {
  state: GameState;
  startGame: () => void;
  pauseGame: () => void;
  resetGame: () => void;
  updateSetting: (key: 'seed', value: string) => void;
}

export default function Controls({ state, startGame, pauseGame, resetGame, updateSetting }: ControlsProps) {
  const isIdle = state.status === 'ready' || state.status === 'finished';
  const isRunning = state.status === 'running';
  const isPaused = state.status === 'paused';
  const isInteractive = isRunning || isPaused;

  const formatTime = (ticks: number) => {
    const totalSeconds = Math.floor(ticks / state.ticksPerSecond);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold font-headline text-primary">Market Movers</h1>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="seed-input" className="font-semibold">Seed:</Label>
          <Input 
            id="seed-input" 
            type="text" 
            value={state.seed} 
            onChange={(e) => updateSetting('seed', e.target.value)}
            className="w-24 h-9"
            disabled={isInteractive}
          />
        </div>
        <div className="flex items-center gap-2 font-mono text-sm">
          <span className="font-sans text-muted-foreground">Tick:</span>
          <span className="font-semibold">{state.tick} / {state.maxTicks}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-sm">
          <span className="font-sans text-muted-foreground">Time:</span>
          <span className="font-semibold">{formatTime(state.tick)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {isIdle && (
          <Button onClick={startGame} className="w-28 bg-accent hover:bg-accent/90 text-accent-foreground">
            <Play className="mr-2 h-4 w-4" /> Start
          </Button>
        )}
        {isRunning && (
          <Button onClick={pauseGame} variant="outline" className="w-28">
            <Pause className="mr-2 h-4 w-4" /> Pause
          </Button>
        )}
        {isPaused && (
          <Button onClick={startGame} className="w-28 bg-accent hover:bg-accent/90 text-accent-foreground">
            <Play className="mr-2 h-4 w-4" /> Resume
          </Button>
        )}
        <Button onClick={resetGame} variant="destructive" className="w-28">
          <RefreshCw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
    </div>
  );
}
