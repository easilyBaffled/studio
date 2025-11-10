export interface Player {
  id: string;
  name: string;
  team: string;
  position: string;
  liquidity: number;
}

export interface TickFrame {
  t: number;
  leagueFactor: number;
  vol: number;
  playerOverrides: { [playerId: string]: number };
}

export interface TicksData {
  meta: { defaultTicksPerSecond: number };
  frames: TickFrame[];
}

export type BotStrategy = 'random' | 'momentum' | 'meanReversion' | 'mirror';

export interface BotConfig {
  strategy: BotStrategy;
  aggression: number;
  maxPositionPct: number;
  cooldownTicks?: number;
  lookback?: number;
  mirrorDelay?: number;
}

export interface BotsData {
  [botName: string]: BotConfig;
}

export type TraderId = 'human' | 'Pinky' | 'Blinky' | 'Inky' | 'Clyde';

export const BOT_IDS: TraderId[] = ['Pinky', 'Blinky', 'Inky', 'Clyde'];
export const ALL_TRADER_IDS: TraderId[] = ['human', ...BOT_IDS];

export interface Order {
  tick: number;
  traderId: TraderId;
  playerId: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  id: string;
}

export interface Portfolio {
  cash: number;
  positions: { [playerId: string]: number }; // playerId -> quantity
}

export interface TickState {
  prices: { [playerId: string]: number };
  portfolios: { [traderId in TraderId]: Portfolio };
  orders: Order[];
  netWorths: { [traderId in TraderId]: number };
}

export interface GameState {
  status: 'loading' | 'ready' | 'running' | 'paused' | 'finished' | 'error';
  errorMessage?: string;
  tick: number;
  maxTicks: number;
  ticksPerSecond: number;
  lastTickSeen: number;
  history: TickState[];
  selectedPlayerId: string;
  seed: string;
  traderNames: Record<TraderId, string>;
  gameData: GameData | null;
}

export interface GameData {
  players: Player[];
  ticks: TicksData;
  bots: BotsData;
}
