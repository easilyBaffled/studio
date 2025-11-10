"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Order, Player, TickState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { INITIAL_PLAYER_PRICE } from "@/lib/game/constants";
import { ScrollArea } from "../ui/scroll-area";
import { ArrowDown, ArrowUp } from "lucide-react";

interface TickerListProps {
  players: Player[];
  prices: Record<string, number>;
  history: TickState[];
  tick: number;
  selectedPlayerId: string;
  onSelectPlayer: (id: string) => void;
  onOrder: (order: Omit<Order, 'id' | 'traderId' | 'tick' | 'price'>) => void;
  disabled: boolean;
}

interface OrderPopoverProps {
  player: Player;
  price: number;
  onOrder: TickerListProps['onOrder'];
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
}

function OrderPopover({ player, price, onOrder, disabled, onOpenChange }: OrderPopoverProps) {
  const [quantity, setQuantity] = useState(1);

  const handleOrder = (type: 'buy' | 'sell') => {
    if (quantity > 0) {
      onOrder({ playerId: player.id, type, quantity });
      onOpenChange(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <p className="font-headline font-semibold">{player.name}</p>
        <p className="text-sm text-muted-foreground">Current Price: ${price.toFixed(2)}</p>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor="quantity" className="text-sm font-medium">Quantity:</label>
        <Input
          id="quantity"
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
          className="w-24 h-9"
        />
      </div>
      <div className="flex gap-2">
        <Button onClick={() => handleOrder('buy')} disabled={disabled} className="flex-1" size="sm">Buy</Button>
        <Button onClick={() => handleOrder('sell')} disabled={disabled} variant="destructive" className="flex-1" size="sm">Sell</Button>
      </div>
    </div>
  );
}


export default function TickerList({ players, prices, history, tick, selectedPlayerId, onSelectPlayer, onOrder, disabled }: TickerListProps) {
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  
  const initialPrice = history[0]?.prices || {};

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Players</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[70vh]">
          <ul className="divide-y">
            {players.map((player) => {
              const price = prices[player.id] || INITIAL_PLAYER_PRICE;
              const startPrice = initialPrice[player.id] || INITIAL_PLAYER_PRICE;
              const change = price - startPrice;
              const changePct = (change / startPrice) * 100;
              const isSelected = player.id === selectedPlayerId;

              return (
                <li key={player.id} className={cn("p-3 cursor-pointer hover:bg-muted/50", isSelected && "bg-accent/20")}>
                  <div className="flex justify-between items-center" onClick={() => onSelectPlayer(player.id)}>
                    <div>
                      <p className="font-semibold text-sm">{player.name} <span className="text-xs text-muted-foreground">{player.team}</span></p>
                      <p className="font-mono text-lg">${price.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <div className={cn("flex items-center font-mono text-sm", change >= 0 ? "text-green-600" : "text-red-600")}>
                        {change >= 0 ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                        {changePct.toFixed(2)}%
                      </div>
                      <Popover open={openPopoverId === player.id} onOpenChange={(open) => setOpenPopoverId(open ? player.id : null)}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" className="mt-1 h-7" onClick={(e) => e.stopPropagation()}>Trade</Button>
                        </PopoverTrigger>
                        <PopoverContent onClick={(e) => e.stopPropagation()} className="w-auto">
                           <OrderPopover 
                             player={player} 
                             price={price} 
                             onOrder={onOrder} 
                             disabled={disabled}
                             onOpenChange={(open) => setOpenPopoverId(open ? player.id : null)}
                           />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
