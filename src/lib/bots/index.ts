import type { Order, BotConfig, GameState, Player, TraderId, TickState } from '@/lib/types';
import { rand } from '@/lib/game/rng';
import { INITIAL_CASH, MAX_ORDER_QUANTITY } from '../game/constants';
import { validateOrder } from '../game/validation';

type BotDecisionFn = (
  botId: TraderId,
  botConfig: BotConfig,
  gameState: GameState,
  players: Player[]
) => Order[];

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
  const orders: Order[] = [];

  if (tick % cooldownTicks !== 0) {
    return [];
  }

  if (rand(seed, tick, botId) < aggression) {
    const currentTickState = gameState.history[tick];
    if (!currentTickState) return [];

    const portfolio = getBotPortfolio(botId, currentTickState);
    const netWorth = currentTickState.netWorths[botId] || INITIAL_CASH;
    
    // Decide to buy or sell
    const actionType = rand(seed, tick, `${botId}-action`) > 0.5 ? 'buy' : 'sell';
    
    // Pick a random player
    const playerIndex = Math.floor(rand(seed, tick, `${botId}-player`) * players.length);
    const player = players[playerIndex];
    if (!player) return [];

    const price = currentTickState.prices[player.id];
    if (!price) return [];
    
    if (actionType === 'buy') {
      const maxSpend = portfolio.cash * aggression;
      const quantity = Math.floor(maxSpend / price);
      const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'buy', quantity, price };
      if (validateOrder(order, portfolio, netWorth, price).isValid) {
        orders.push({ ...order, id: `${tick}-${botId}-${player.id}` });
      }
    } else { // sell
      const position = portfolio.positions[player.id] || 0;
      if (position > 0) {
        const quantity = Math.ceil(position * aggression);
         const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'sell', quantity, price };
         if (validateOrder(order, portfolio, netWorth, price).isValid) {
          orders.push({ ...order, id: `${tick}-${botId}-${player.id}` });
        }
      }
    }
  }

  return orders.filter(o => o.quantity > 0 && o.quantity <= MAX_ORDER_QUANTITY);
};

const decideMomentum: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { lookback = 10, aggression } = botConfig;
  const { tick } = gameState;
  
  const currentTickState = gameState.history[tick];
  const previousTickState = getPreviousTickState(gameState, lookback);
  if (!currentTickState || !previousTickState) return [];

  const portfolio = getBotPortfolio(botId, currentTickState);
  const netWorth = currentTickState.netWorths[botId] || INITIAL_CASH;
  
  const orders: Order[] = [];

  for (const player of players) {
    const currentPrice = currentTickState.prices[player.id];
    const previousPrice = previousTickState.prices[player.id];

    if (currentPrice && previousPrice) {
      const priceChangePct = (currentPrice - previousPrice) / previousPrice;
      
      // Buy winners
      if (priceChangePct > 0.01) { // Threshold to act
        const spend = portfolio.cash * aggression * priceChangePct;
        const quantity = Math.floor(spend / currentPrice);
        const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'buy', quantity, price: currentPrice };
        if (validateOrder(order, portfolio, netWorth, currentPrice).isValid) {
          orders.push({ ...order, id: `${tick}-${botId}-${player.id}-buy` });
        }
      } 
      // Sell losers
      else if (priceChangePct < -0.01) {
        const position = portfolio.positions[player.id] || 0;
        if (position > 0) {
          const quantity = Math.ceil(position * aggression * Math.abs(priceChangePct));
          const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'sell', quantity, price: currentPrice };
          if (validateOrder(order, portfolio, netWorth, currentPrice).isValid) {
            orders.push({ ...order, id: `${tick}-${botId}-${player.id}-sell` });
          }
        }
      }
    }
  }

  return orders.filter(o => o.quantity > 0 && o.quantity <= MAX_ORDER_QUANTITY);
};

const decideMeanReversion: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { lookback = 15, aggression } = botConfig;
  const { tick } = gameState;

  const currentTickState = gameState.history[tick];
  const previousTickState = getPreviousTickState(gameState, lookback);
  if (!currentTickState || !previousTickState) return [];

  const portfolio = getBotPortfolio(botId, currentTickState);
  const netWorth = currentTickState.netWorths[botId] || INITIAL_CASH;

  const orders: Order[] = [];

  for (const player of players) {
    const currentPrice = currentTickState.prices[player.id];
    const previousPrice = previousTickState.prices[player.id];
    
    if (currentPrice && previousPrice) {
      const priceChangePct = (currentPrice - previousPrice) / previousPrice;

      // Buy losers (that have dropped)
      if (priceChangePct < -0.01) {
        const spend = portfolio.cash * aggression * Math.abs(priceChangePct);
        const quantity = Math.floor(spend / currentPrice);
        const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'buy', quantity, price: currentPrice };
        if (validateOrder(order, portfolio, netWorth, currentPrice).isValid) {
          orders.push({ ...order, id: `${tick}-${botId}-${player.id}-buy` });
        }
      } 
      // Sell winners (that have risen)
      else if (priceChangePct > 0.01) {
        const position = portfolio.positions[player.id] || 0;
        if (position > 0) {
          const quantity = Math.ceil(position * aggression * priceChangePct);
          const order: Omit<Order, 'id'> = { tick, traderId: botId, playerId: player.id, type: 'sell', quantity, price: currentPrice };
          if (validateOrder(order, portfolio, netWorth, currentPrice).isValid) {
            orders.push({ ...order, id: `${tick}-${botId}-${player.id}-sell` });
          }
        }
      }
    }
  }
  return orders.filter(o => o.quantity > 0 && o.quantity <= MAX_ORDER_QUANTITY);
};

const decideMirror: BotDecisionFn = (botId, botConfig, gameState, players) => {
  const { mirrorDelay = 1, aggression } = botConfig;
  const { tick } = gameState;

  const mirrorTick = tick - mirrorDelay;
  if (mirrorTick < 0) return [];
  
  const mirrorTickState = gameState.history[mirrorTick];
  const currentTickState = gameState.history[tick];
  if (!mirrorTickState || !currentTickState) return [];

  const humanOrders = mirrorTickState.orders.filter(o => o.traderId === 'human');
  if (humanOrders.length === 0) return [];

  const portfolio = getBotPortfolio(botId, currentTickState);
  const netWorth = currentTickState.netWorths[botId] || INITIAL_CASH;
  const orders: Order[] = [];

  for (const humanOrder of humanOrders) {
    const price = currentTickState.prices[humanOrder.playerId];
    if (price && rand(gameState.seed, tick, `${botId}-mirror`) < aggression) {
      const mirrorOrder: Omit<Order, 'id'> = {
        ...humanOrder,
        tick,
        traderId: botId,
        price,
      };
      if(validateOrder(mirrorOrder, portfolio, netWorth, price).isValid) {
        orders.push({ ...mirrorOrder, id: `${tick}-${botId}-${mirrorOrder.playerId}` });
      }
    }
  }

  return orders.filter(o => o.quantity > 0 && o.quantity <= MAX_ORDER_QUANTITY);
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
): Order[] => {
  const decisionFn = strategyMap[botConfig.strategy];
  if (decisionFn) {
    return decisionFn(botId, botConfig, gameState, players);
  }
  return [];
};
