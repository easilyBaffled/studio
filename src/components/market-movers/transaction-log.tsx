"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TransactionLogProps {
  orders: Order[];
}

export default function TransactionLog({ orders }: TransactionLogProps) {
  const reversedOrders = [...orders].reverse();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Transaction Log</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-48">
          {reversedOrders.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {reversedOrders.map((order) => (
                <li key={order.id} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-semibold">{order.traderId}</span>
                    <span className={cn(
                      "ml-2 font-bold",
                      order.type === 'buy' ? 'text-green-600' : 'text-red-600'
                    )}>
                      {order.type.toUpperCase()}
                    </span>
                    <span className="ml-1">{order.quantity} of {order.playerId}</span>
                  </div>
                  <div className="text-muted-foreground font-mono">
                    @{order.price.toFixed(2)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No transactions yet.
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
