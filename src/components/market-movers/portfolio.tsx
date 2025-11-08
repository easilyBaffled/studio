"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { INITIAL_CASH } from "@/lib/game/constants";
import type { Player, Portfolio as PortfolioType } from "@/lib/types";
import { ScrollArea } from "../ui/scroll-area";

interface PortfolioProps {
  portfolio: PortfolioType;
  prices: Record<string, number>;
  players: Player[];
  netWorth: number;
}

export default function Portfolio({ portfolio, prices, players, netWorth }: PortfolioProps) {
  const holdings = Object.entries(portfolio.positions).filter(([, quantity]) => quantity > 0);
  const totalMarketValue = holdings.reduce((acc, [playerId, quantity]) => acc + (prices[playerId] || 0) * quantity, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">My Portfolio</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-64">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Player</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Market Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {holdings.length > 0 ? (
                holdings.map(([playerId, quantity]) => {
                  const player = players.find(p => p.id === playerId);
                  const marketValue = (prices[playerId] || 0) * quantity;
                  return (
                    <TableRow key={playerId}>
                      <TableCell className="font-medium">{player?.name || playerId}</TableCell>
                      <TableCell className="text-right font-mono">{quantity}</TableCell>
                      <TableCell className="text-right font-mono">${marketValue.toFixed(2)}</TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">No positions held.</TableCell>
                </TableRow>
              )}
            </TableBody>
            <TableFooter>
                <TableRow>
                    <TableCell colSpan={2}>Cash</TableCell>
                    <TableCell className="text-right font-mono">${portfolio.cash.toFixed(2)}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell colSpan={2}>Total Positions Value</TableCell>
                    <TableCell className="text-right font-mono">${totalMarketValue.toFixed(2)}</TableCell>
                </TableRow>
                <TableRow className="font-bold text-base">
                    <TableCell colSpan={2}>Net Worth</TableCell>
                    <TableCell className="text-right font-mono">${(netWorth || INITIAL_CASH).toFixed(2)}</TableCell>
                </TableRow>
            </TableFooter>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
