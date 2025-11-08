"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { INITIAL_CASH } from "@/lib/game/constants";
import type { GameState } from "@/lib/types";
import { Crown, Bot } from "lucide-react";

interface LeaderboardProps {
  netWorths: GameState['netWorths'];
  traderNames: GameState['traderNames'];
}

export default function Leaderboard({ netWorths, traderNames }: LeaderboardProps) {
  const sortedTraders = Object.entries(netWorths)
    .map(([id, worth]) => ({ id, worth: worth || INITIAL_CASH }))
    .sort((a, b) => b.worth - a.worth);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Leaderboard</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead>Trader</TableHead>
              <TableHead className="text-right">Net Worth</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTraders.map(({ id, worth }, index) => {
              const isHuman = id === 'human';
              const rank = index + 1;
              return (
                <TableRow key={id} className={isHuman ? "bg-accent/20" : ""}>
                  <TableCell className="font-medium">
                    {rank === 1 ? <Crown className="h-5 w-5 text-yellow-500" /> : rank}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                        {!isHuman && <Bot className="h-4 w-4 text-muted-foreground" />}
                        {traderNames[id as keyof typeof traderNames]}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">${worth.toFixed(2)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
