"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Player } from '@/lib/types';
import { CardDescription, CardTitle } from '../ui/card';

interface PlayerChartProps {
  playerHistory: { tick: number; price: number }[];
  player: Player;
}

export default function PlayerChart({ playerHistory, player }: PlayerChartProps) {
  if (!player) {
    return null;
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-2 shadow-sm">
          <p className="font-semibold">Tick: {label}</p>
          <p className="text-primary">Price: ${payload[0].value.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };
  
  return (
    <div>
        <div className='mb-4'>
            <CardTitle className="font-headline">{player.name} ({player.team})</CardTitle>
            <CardDescription>{player.position}</CardDescription>
        </div>
        <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer>
            <LineChart
            data={playerHistory}
            margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
            >
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="tick" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin', 'dataMax']} tickFormatter={(value) => `$${Number(value).toFixed(0)}`} />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'hsl(var(--accent))', strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Line
                type="monotone"
                dataKey="price"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
            />
            </LineChart>
        </ResponsiveContainer>
        </div>
    </div>
  );
}
