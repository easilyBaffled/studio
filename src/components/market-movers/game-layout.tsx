"use client";

import { useEffect, useState } from 'react';
import useGameEngine from '@/hooks/use-game-engine';
import type { GameData, TicksData } from '@/lib/types';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import Controls from './controls';
import TickerList from './ticker-list';
import PlayerChart from './player-chart';
import Portfolio from './portfolio';
import Leaderboard from './leaderboard';
import TransactionLog from './transaction-log';
import BotPanel from './bot-panel';
import Scrubber from './scrubber';
import { DEFAULT_TICKS_PER_SECOND } from '@/lib/game/constants';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

// Helper to get duration in minutes from TicksData
const getDurationFromTicks = (ticksData: TicksData): number => {
    const totalTicks = ticksData.frames.length;
    const tps = ticksData.meta.defaultTicksPerSecond || DEFAULT_TICKS_PER_SECOND;
    return Math.floor(totalTicks / (tps * 60));
};


export default function GameLayout() {
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState({ duration: 1, tps: DEFAULT_TICKS_PER_SECOND });

  useEffect(() => {
    async function loadData() {
      try {
        const [playersRes, ticksRes, botsRes] = await Promise.all([
          fetch('/data/players.json'),
          fetch('/data/ticks.json'),
          fetch('/data/bots.json'),
        ]);

        if (!playersRes.ok) throw new Error('Failed to load /data/players.json');
        if (!ticksRes.ok) throw new Error('Failed to load /data/ticks.json');
        if (!botsRes.ok) throw new Error('Failed to load /data/bots.json');

        const [players, ticks, bots] = await Promise.all([
          playersRes.json(),
          ticksRes.json(),
          botsRes.json(),
        ]);
        
        if (!players || players.length === 0) throw new Error('Invalid or empty players.json');
        if (!ticks || !ticks.frames || ticks.frames.length === 0) throw new Error('Invalid or empty ticks.json');
        if (!bots || Object.keys(bots).length === 0) throw new Error('Invalid or empty bots.json');

        setSettings({
            duration: getDurationFromTicks(ticks),
            tps: ticks.meta.defaultTicksPerSecond || DEFAULT_TICKS_PER_SECOND,
        });
        setGameData({ players, ticks, bots });
      } catch (e: any) {
        setError(e.message);
      }
    }
    loadData();
  }, []);

  const { state, currentTickState, placeHumanOrder, startGame, pauseGame, step, scrubToTick, setSelectedPlayerId, resetGame, updateSetting } = useGameEngine(gameData, settings);

  if (error || state.status === 'error') {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background p-4">
        <Alert variant="destructive" className="max-w-lg">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Fatal Error: Could Not Start Simulation</AlertTitle>
          <AlertDescription>
            <p>The application cannot run because a required data file is missing or invalid.</p>
            <p className="mt-2 font-mono text-sm">{error || state.errorMessage}</p>
            <p className="mt-2">Please ensure all required JSON files (`players.json`, `ticks.json`, `bots.json`) are present in the `/public/data/` directory and have the correct schema.</p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (state.status === 'loading' || !currentTickState || !gameData) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg font-semibold font-headline">Loading Market Data...</p>
      </div>
    );
  }

  const selectedPlayerHistory = state.history.map(h => ({
    tick: state.history.indexOf(h),
    price: h.prices[state.selectedPlayerId]
  })).slice(0, state.tick + 1);


  return (
    <div className="w-full min-h-screen p-2 sm:p-4 bg-background text-foreground font-body">
      <div className="container mx-auto max-w-screen-2xl">
        <header className="mb-4">
          <Controls 
            state={state} 
            startGame={startGame} 
            pauseGame={pauseGame} 
            resetGame={resetGame}
            updateSetting={updateSetting}
          />
        </header>

        <main className="grid grid-cols-12 gap-4">
          {/* Left Column */}
          <aside className="col-span-12 md:col-span-3 lg:col-span-2 space-y-4">
            <TickerList 
              players={gameData.players} 
              prices={currentTickState.prices}
              history={state.history}
              tick={state.tick}
              selectedPlayerId={state.selectedPlayerId}
              onSelectPlayer={setSelectedPlayerId}
              onOrder={placeHumanOrder}
              disabled={state.status !== 'running' && state.status !== 'paused'}
            />
          </aside>

          {/* Center Column */}
          <div className="col-span-12 md:col-span-9 lg:col-span-7 space-y-4">
            <Card>
              <CardContent className="p-2 md:p-4">
                <PlayerChart 
                  playerHistory={selectedPlayerHistory} 
                  player={gameData.players.find(p => p.id === state.selectedPlayerId)!}
                />
              </CardContent>
            </Card>
             <Scrubber 
                tick={state.tick}
                lastTickSeen={state.lastTickSeen}
                status={state.status}
                onScrub={scrubToTick}
                onStep={step}
              />
            <Portfolio 
              portfolio={currentTickState.portfolios.human}
              prices={currentTickState.prices}
              players={gameData.players}
              netWorth={currentTickState.netWorths.human}
            />
          </div>

          {/* Right Column */}
          <aside className="col-span-12 lg:col-span-3 space-y-4">
            <Leaderboard 
              netWorths={currentTickState.netWorths}
              traderNames={state.traderNames}
            />
            <BotPanel bots={gameData.bots} />
            <TransactionLog orders={state.history.flatMap(h => h.orders).filter(o => o.tick <= state.tick)} />
          </aside>
        </main>
      </div>
    </div>
  );
}
