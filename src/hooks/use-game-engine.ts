'use client';

import { useReducer, useCallback, useRef, useEffect, Reducer } from 'react';
import type { GameData, GameState, Order, Player, TickState, TraderId } from '@/lib/types';
import { ALL_TRADER_IDS, BOT_IDS } from '@/lib/types';
import { INITIAL_CASH, INITIAL_PLAYER_PRICE, MAX_ORDER_QUANTITY } from '@/lib/game/constants';
import { calculateNextPrice } from '@/lib/game/pricing';
import { getBotOrders } from '@/lib/bots';
import { validateOrder } from '@/lib/game/validation';

type Action =
  | { type: 'LOAD_DATA_SUCCESS'; payload: { gameData: GameData; settings: { duration: number; tps: number } } }
  | { type: 'LOAD_DATA_FAILURE'; payload: string }
  | { type: 'START_GAME' }
  | { type: 'PAUSE_GAME' }
  | { type: 'RUN_TICK' }
  | { type: 'STEP'; payload: number } // 1 for forward, -1 for back
  | { type: 'SCRUB_TO_TICK'; payload: number }
  | { type: 'PLACE_HUMAN_ORDER'; payload: Omit<Order, 'id' | 'traderId' | 'tick'> }
  | { type: 'SET_SELECTED_PLAYER'; payload: string }
  | { type: 'RESET_GAME'; payload: { gameData: GameData; settings: { duration: number; tps: number } } }
  | { type: 'UPDATE_SETTING'; payload: { key: 'seed' | 'duration' | 'tps'; value: string | number } };


let humanOrdersQueue: Omit<Order, 'id' | 'traderId' | 'tick'>[] = [];

function calculateNetWorth(portfolio: TickState['portfolios'][TraderId], prices: TickState['prices']): number {
  const positionsValue = Object.entries(portfolio.positions).reduce(
    (total, [playerId, quantity]) => total + (prices[playerId] || 0) * quantity,
    0
  );
  return portfolio.cash + positionsValue;
}

const reducer: Reducer<GameState, Action> = (state, action): GameState => {
  switch (action.type) {
    case 'LOAD_DATA_SUCCESS': {
      const { gameData } = action.payload;
      const initialPrices = gameData.players.reduce((acc, p) => ({ ...acc, [p.id]: INITIAL_PLAYER_PRICE }), {});
      const initialPortfolios = ALL_TRADER_IDS.reduce((acc, id) => ({
        ...acc,
        [id]: { cash: INITIAL_CASH, positions: {} },
      }), {} as TickState['portfolios']);
      
      const initialNetWorths = ALL_TRADER_IDS.reduce((acc, id) => ({...acc, [id]: INITIAL_CASH }), {} as TickState['netWorths']);

      const initialTickState: TickState = {
        prices: initialPrices,
        portfolios: initialPortfolios,
        orders: [],
        netWorths: initialNetWorths,
      };

      return {
        ...state,
        status: 'ready',
        tick: 0,
        maxTicks: 200,
        lastTickSeen: 0,
        history: [initialTickState],
        selectedPlayerId: gameData.players[0]?.id || '',
        gameData,
      };
    }
    case 'LOAD_DATA_FAILURE':
      return { ...state, status: 'error', errorMessage: action.payload };

    case 'START_GAME':
      if (state.status !== 'ready' && state.status !== 'paused') return state;
      return { ...state, status: 'running' };

    case 'PAUSE_GAME':
      if (state.status !== 'running') return state;
      return { ...state, status: 'paused' };
    
    case 'RUN_TICK': {
      if (state.status !== 'running' || !state.gameData) return state;
      const { tick, history } = state;

      if (tick + 1 >= state.maxTicks) {
        return { ...state, status: 'finished' };
      }

      const newTick = state.tick + 1;
      // If we are branching, truncate history
      const newHistory = history.slice(0, newTick);
      const prevTickState = newHistory[newTick - 1];

      // Step 1: Calculate new prices
      const tickFrame = state.gameData.ticks.frames[newTick % state.gameData.ticks.frames.length];
      if (!tickFrame) {
        console.error(`Missing tick frame for tick ${newTick}`);
        return { ...state, status: 'finished' };
      }
      const netFlowsFromPrevTick = prevTickState.orders.reduce((acc, order) => {
        const quantity = order.type === 'buy' ? order.quantity : -order.quantity;
        acc[order.playerId] = (acc[order.playerId] || 0) + quantity;
        return acc;
      }, {} as Record<string, number>);

      const newPrices = state.gameData.players.reduce((acc, player) => {
        const prevPrice = prevTickState.prices[player.id];
        const netFlow = netFlowsFromPrevTick[player.id] || 0;
        acc[player.id] = calculateNextPrice({
          player,
          prevPrice,
          tickFrame,
          netFlow,
          seed: state.seed,
        });
        return acc;
      }, {} as TickState['prices']);

      // Step 2 & 3: Get and validate all orders
      const currentOrders: Order[] = [];
      const tempPortfolios = JSON.parse(JSON.stringify(prevTickState.portfolios));
      
      const traderIdsForOrders: TraderId[] = ['human', ...BOT_IDS];
      
      // Construct a temporary partial state for this tick for decision making
      const tempTickState: TickState = {
        prices: newPrices,
        portfolios: tempPortfolios, // still the previous tick's portfolios
        orders: [], // orders for this tick are not yet known
        netWorths: prevTickState.netWorths, // still the previous tick's net worths
      };

      for (const traderId of traderIdsForOrders) {
        let potentialOrders: Omit<Order, 'id'>[] = [];
        const traderPortfolio = tempPortfolios[traderId];
        const traderNetWorth = prevTickState.netWorths[traderId] || INITIAL_CASH;

        if (traderId === 'human') {
            potentialOrders = humanOrdersQueue.map(o => ({
                ...o,
                tick: newTick,
                traderId: 'human',
            }));
            humanOrdersQueue = []; // Clear queue
        } else {
          const botConfig = state.gameData.bots[traderId as keyof typeof state.gameData.bots];
          if (botConfig) {
            // Bots make decisions based on the previous state and the new prices
             potentialOrders = getBotOrders(traderId, botConfig, { ...state, tick: newTick, history: [...newHistory, tempTickState] }, state.gameData.players as Player[]);
          }
        }
        
        for (const order of potentialOrders) {
           const orderPrice = newPrices[order.playerId];
           if (!orderPrice) continue;
            
           // Re-assign price to be sure it's the current one
           const finalOrder = {...order, price: orderPrice};

           if (finalOrder.quantity > 0 && finalOrder.quantity <= MAX_ORDER_QUANTITY) {
             const validation = validateOrder(finalOrder, traderPortfolio, traderNetWorth, finalOrder.price);
             if (validation.isValid) {
               currentOrders.push({ ...finalOrder, id: `${newTick}-${traderId}-${finalOrder.playerId}-${Math.random()}` });
               // Step 4: Execute orders and update portfolios immediately for this tick's calculations
               if (finalOrder.type === 'buy') {
                 traderPortfolio.cash -= finalOrder.quantity * finalOrder.price;
                 traderPortfolio.positions[finalOrder.playerId] = (traderPortfolio.positions[finalOrder.playerId] || 0) + finalOrder.quantity;
               } else {
                 traderPortfolio.cash += finalOrder.quantity * finalOrder.price;
                 traderPortfolio.positions[finalOrder.playerId] -= finalOrder.quantity;
               }
             }
           }
        }
      }
      
      const newNetWorths = ALL_TRADER_IDS.reduce((acc, id) => {
        acc[id] = calculateNetWorth(tempPortfolios[id], newPrices);
        return acc;
      }, {} as TickState['netWorths']);

      const newTickState: TickState = {
        prices: newPrices,
        portfolios: tempPortfolios,
        orders: currentOrders,
        netWorths: newNetWorths,
      };

      newHistory.push(newTickState);
      return { ...state, tick: newTick, history: newHistory, lastTickSeen: Math.max(state.lastTickSeen, newTick) };
    }

    case 'STEP': {
      const newTick = state.tick + action.payload;
      if (newTick < 0 || newTick > state.lastTickSeen || state.status !== 'paused') {
        return state;
      }
       if (newTick > state.tick) { // Stepping forward
         const nextState = reducer({...state, tick: newTick-1, status: 'running'}, { type: 'RUN_TICK' });
         return {...nextState, status: 'paused'};
       }
      // Stepping back just changes the current tick
      return { ...state, tick: newTick };
    }
    
    case 'SCRUB_TO_TICK': {
      const newTick = action.payload;
      if (newTick < 0 || newTick > state.lastTickSeen || state.status === 'running') {
        return state;
      }
      return { ...state, status: 'paused', tick: newTick };
    }
    
    case 'PLACE_HUMAN_ORDER': {
      humanOrdersQueue.push(action.payload);
      return state;
    }

    case 'SET_SELECTED_PLAYER':
      return { ...state, selectedPlayerId: action.payload };

    case 'RESET_GAME': {
      humanOrdersQueue = [];
      const resetState = reducer(state, { type: 'LOAD_DATA_SUCCESS', payload: action.payload });
      return { ...resetState, seed: state.seed, gameData: action.payload.gameData };
    }
      
    case 'UPDATE_SETTING': {
      if (action.payload.key === 'seed') {
        return { ...state, seed: String(action.payload.value) };
      }
      if (action.payload.key === 'tps') {
          return {...state, ticksPerSecond: Number(action.payload.value)}
      }
      return state;
    }

    default:
      return state;
  }
};

const useGameEngine = (gameData: GameData | null, settings: { duration: number, tps: number }) => {
  const [state, dispatch] = useReducer(reducer, {
    status: 'loading',
    tick: 0,
    maxTicks: 0,
    ticksPerSecond: settings.tps,
    lastTickSeen: 0,
    history: [],
    selectedPlayerId: '',
    seed: 'mcqueen',
    traderNames: {
      human: 'Human',
      Pinky: 'Pinky',
      Blinky: 'Blinky',
      Inky: 'Inky',
      Clyde: 'Clyde',
    },
    gameData: null,
  } as GameState);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (gameData) {
      dispatch({ type: 'LOAD_DATA_SUCCESS', payload: { gameData, settings } });
    } else if (!state.gameData) { // only dispatch failure if we don't already have data
      // This is commented out to prevent premature errors during hot reloads
      // dispatch({ type: 'LOAD_DATA_FAILURE', payload: 'Failed to load simulation data.' });
    }
  }, [gameData, settings]);


  useEffect(() => {
    if (state.status === 'running') {
      timerRef.current = setInterval(() => {
        dispatch({ type: 'RUN_TICK' });
      }, 1000 / state.ticksPerSecond);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [state.status, state.ticksPerSecond]);

  const placeHumanOrder = useCallback((order: Omit<Order, 'id'| 'traderId' | 'tick'>) => {
    dispatch({ type: 'PLACE_HUMAN_ORDER', payload: order });
  }, []);

  const startGame = useCallback(() => dispatch({ type: 'START_GAME' }), []);
  const pauseGame = useCallback(() => dispatch({ type: 'PAUSE_GAME' }), []);
  const step = useCallback((direction: -1 | 1) => dispatch({ type: 'STEP', payload: direction }), []);
  const scrubToTick = useCallback((tick: number) => dispatch({ type: 'SCRUB_TO_TICK', payload: tick }), []);
  const setSelectedPlayerId = useCallback((id: string) => dispatch({ type: 'SET_SELECTED_PLAYER', payload: id }), []);
  
  const resetGame = useCallback(() => {
    if (gameData) {
      dispatch({ type: 'RESET_GAME', payload: { gameData, settings } });
    }
  }, [gameData, settings]);
  
  const updateSetting = useCallback((key: 'seed' | 'tps', value: string | number) => {
    dispatch({ type: 'UPDATE_SETTING', payload: { key, value } });
  }, []);


  const currentTickState = state.history[state.tick];

  return { state, currentTickState, placeHumanOrder, startGame, pauseGame, step, scrubToTick, setSelectedPlayerId, resetGame, updateSetting };
};

export default useGameEngine;
