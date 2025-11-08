import type { Player, TickFrame } from '@/lib/types';
import { randn } from './rng';
import { ENDO_PRICE_FACTOR_K, MIN_PRICE } from './constants';

interface PriceUpdateParams {
  player: Player;
  prevPrice: number;
  tickFrame: TickFrame;
  netFlow: number; // from previous tick
  seed: string;
}

export function calculateNextPrice({
  player,
  prevPrice,
  tickFrame,
  netFlow,
seed,
}: PriceUpdateParams): number {
  // 1. Exogenous component
  const exoLeague = tickFrame.leagueFactor;
  const exoPlayer = tickFrame.playerOverrides[player.id] || 0;
  const exoVol = tickFrame.vol * randn(seed, tickFrame.t, player.id);
  const exo = exoLeague + exoPlayer + exoVol;

  // 2. Endogenous demand component
  const liquidity = player.liquidity || 1.0;
  // normalizedFlow[t-1, p] is netFlow
  const endo = (ENDO_PRICE_FACTOR_K * netFlow) / liquidity;

  // 3. Final price update
  const nextPrice = prevPrice * (1 + exo + endo);

  return Math.max(MIN_PRICE, nextPrice);
}
