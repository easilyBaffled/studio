import type { Order, BotConfig, GameState, Player, TraderId, TickState } from '@/lib/types';
import { rand } from '@/lib/game/rng';
import { INITIAL_CASH, MAX_ORDER_QUANTITY } from '../game/constants';
import { validateOrder } from '../game/validation';

type BotDecisionFn = (
  botId: TraderId,
  botConfig: BotConfig,
  gameState: GameState,
  players: Player[]
) => Omit<Order, 'id' | 'traderId' | 'tick'>[];

const getBotPortfolio = (botId: TraderId, tickState: TickState) => {
  return tickState.portfolios[botId] || { cash: INITIAL_CASH, positions: {} };
};

const getPreviousTickState = (gameState: GameState, lookback: number): TickState | null => {
  const targetTick = gameState.tick - lookback;
  if (targetTick < 0 || !gameState.history[targetTick]) {
    return null;
  }
  return gameState.history[targetTick];
};

const decideRandom: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { tick, seed } = gameState;
  const { aggression, cooldownTicks = 1 } = botConfig;
  const orders: Omit<Order, 'id' | 'traderId' | 'tick'>[] = [];

  if (tick % cooldownTicks !== 0) {
    return [];
  }

  if (rand(seed, tick, botId) < aggression) {
    const prevTickState = gameState.history[gameState.tick];
    if (!prevTickState) return [];

    const portfolio = getBotPortfolio(botId, prevTickState);
    const netWorth = prevTickState.netWorths[botId] || INITIAL_CASH;
    
    // Decide to buy or sell
    const actionType = rand(seed, tick, `${botId}-action`) > 0.5 ? 'buy' : 'sell';
    
    // Pick a random player
    const playerIndex = Math.floor(rand(seed, tick, `${botId}-player`) * players.length);
    const player = players[playerIndex];
    if (!player) return [];

    const price = prevTickState.prices[player.id];
    if (!price) return [];
    
    if (actionType === 'buy') {
      const maxSpend = portfolio.cash * aggression;
      const quantity = Math.floor(maxSpend / price);
      if (quantity > 0) {
        orders.push({ playerId: player.id, type: 'buy', quantity, price });
      }
    } else { // sell
      const position = portfolio.positions[player.id] || 0;
      if (position > 0) {
        const quantity = Math.ceil(position * aggression);
        if (quantity > 0) {
          orders.push({ playerId: player.id, type: 'sell', quantity, price });
        }
      }
    }
  }

  return orders;
};

const decideMomentum: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { lookback = 10, aggression } = botConfig;
  const { tick } = gameState;
  
  const currentTickState = gameState.history[tick];
  const previousTickState = getPreviousTickState(gameState, lookback);
  if (!currentTickState || !previousTickState) return [];

  const portfolio = getBotPortfolio(botId, currentTickState);
  
  const orders: Omit<Order, 'id' | 'traderId' | 'tick'>[] = [];

  for (const player of players) {
    const currentPrice = currentTickState.prices[player.id];
    const previousPrice = previousTickState.prices[player.id];

    if (currentPrice && previousPrice) {
      const priceChangePct = (currentPrice - previousPrice) / previousPrice;
      
      // Buy winners
      if (priceChangePct > 0.01) { // Threshold to act
        const spend = portfolio.cash * aggression * priceChangePct;
        const quantity = Math.floor(spend / currentPrice);
        if (quantity > 0) {
          orders.push({ playerId: player.id, type: 'buy', quantity, price: currentPrice });
        }
      } 
      // Sell losers
      else if (priceChangePct < -0.01) {
        const position = portfolio.positions[player.id] || 0;
        if (position > 0) {
          const quantity = Math.ceil(position * aggression * Math.abs(priceChangePct));
          if (quantity > 0) {
            orders.push({ playerId: player.id, type: 'sell', quantity, price: currentPrice });
          }
        }
      }
    }
  }

  return orders;
};

const decideMeanReversion: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { lookback = 15, aggression } = botConfig;
  const { tick } = gameState;

  const currentTickState = gameState.history[tick];
  const previousTickState = getPreviousTickState(gameState, lookback);
  if (!currentTickState || !previousTickState) return [];

  const portfolio = getBotPortfolio(botId, currentTickState);

  const orders: Omit<Order, 'id' | 'traderId' | 'tick'>[] = [];

  for (const player of players) {
    const currentPrice = currentTickState.prices[player.id];
    const previousPrice = previousTickState.prices[player.id];
    
    if (currentPrice && previousPrice) {
      const priceChangePct = (currentPrice - previousPrice) / previousPrice;

      // Buy losers (that have dropped)
      if (priceChangePct < -0.01) {
        const spend = portfolio.cash * aggression * Math.abs(priceChangePct);
        const quantity = Math.floor(spend / currentPrice);
        if (quantity > 0) {
          orders.push({ playerId: player.id, type: 'buy', quantity, price: currentPrice });
        }
      } 
      // Sell winners (that have risen)
      else if (priceChangePct > 0.01) {
        const position = portfolio.positions[player.id] || 0;
        if (position > 0) {
          const quantity = Math.ceil(position * aggression * priceChangePct);
          if (quantity > 0) {
            orders.push({ playerId: player.id, type: 'sell', quantity, price: currentPrice });
          }
        }
      }
    }
  }
  return orders;
};

const decideMirror: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { mirrorDelay = 1, aggression } = botConfig;
  const { tick, seed } = gameState;

  const mirrorTick = tick - mirrorDelay;
  if (mirrorTick < 0) return [];
  
  const mirrorTickState = gameState.history[mirrorTick];
  const currentTickState = gameState.history[tick];
  if (!mirrorTickState || !currentTickState) return [];

  const humanOrders = mirrorTickState.orders.filter(o => o.traderId === 'human');
  if (humanOrders.length === 0) return [];
  
  const orders: Omit<Order, 'id' | 'traderId' | 'tick'>[] = [];

  for (const humanOrder of humanOrders) {
    const price = currentTickState.prices[humanOrder.playerId];
    if (price && rand(seed, tick, `${botId}-mirror`) < aggression) {
       const quantity = Math.floor(humanOrder.quantity * aggression);
       if(quantity > 0) {
          orders.push({
            playerId: humanOrder.playerId,
            type: humanOrder.type,
            quantity: quantity,
            price,
        });
       }
    }
  }

  return orders;
};


const strategyMap: { [key in BotConfig['strategy']]: BotDecisionFn } = {
  random: decideRandom,
  momentum: decideMomentum,
  meanReversion: decideMeanReversion,
  mirror: decideMirror,
};

export const getBotOrders = (
  botId: TraderId,
  botConfig: BotConfig,
  gameState: GameState,
  players: Player[]
): Omit<Order, 'id' | 'traderId' | 'tick'>[] => {
  const decisionFn = strategyMap[botConfig.strategy];
  if (decisionFn) {
    return decisionFn(botId, botConfig, gameState, players);
  }
  return [];
};
