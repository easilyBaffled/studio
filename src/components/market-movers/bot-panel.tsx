"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BotsData } from "@/lib/types";
import { Bot, Cpu, GitCommit, GitPullRequest, Shuffle } from "lucide-react";
import BotAnalysisDialog from "./bot-analysis-dialog";

interface BotPanelProps {
  bots: BotsData;
  gameDataString: string;
}

const strategyIcons = {
    random: <Shuffle className="h-4 w-4" />,
    momentum: <GitCommit className="h-4 w-4" />,
    meanReversion: <GitPullRequest className="h-4 w-4" />,
    mirror: <Bot className="h-4 w-4" />,
}

export default function BotPanel({ bots, gameDataString }: BotPanelProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-headline">Bot Opponents</CardTitle>
        <BotAnalysisDialog bots={bots} gameDataString={gameDataString} />
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {Object.entries(bots).map(([name, config]) => (
            <li key={name} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="text-primary">
                    {strategyIcons[config.strategy]}
                </div>
                <div>
                    <p className="font-semibold">{name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{config.strategy.replace(/([A-Z])/g, ' $1')}</p>
                </div>
              </div>
              <div className="text-xs text-muted-foreground font-mono">
                Agg: {config.aggression.toFixed(1)}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
