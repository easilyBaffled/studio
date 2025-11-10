# Project McQueen — Market Movers Technical Documentation

This document provides a technical overview of the Market Movers simulation, detailing the game engine, trading mechanics, and bot AI.

## 1. The Game Engine (`useGameEngine` hook)

The entire simulation is managed by the `useGameEngine` custom hook, which utilizes a `useReducer` pattern to handle state transitions. The engine is deterministic, meaning the same seed and sequence of actions will always produce the same outcome.

### Core Concepts

-   **State (`GameState`)**: A single object that holds the entire simulation's state, including status (running, paused), tick count, price history, portfolios, and more.
-   **Ticks**: The simulation proceeds in discrete time steps called "ticks." At each tick, prices are updated, and trades are executed.
-   **History**: The state of every tick is stored in a `history` array. This allows for scrubbing back and forth through time.
-   **Branching**: If you go back to a previous tick and perform a new action (like placing a trade), you create a new "branch" of history. The old future is discarded, and a new one is generated from that point.

### The Tick Cycle (`RUN_TICK` action)

When the engine advances one tick, the following sequence occurs:

1.  **Gather Orders**: The engine collects trade orders from all participants for the upcoming tick.
    -   **Human Orders**: Your trades are placed into a queue.
    -   **Bot Orders**: Each bot's decision-making function is called to determine its trades.
2.  **Calculate Net Flow**: The engine sums up the total `buy` and `sell` quantities for each player from the *previous* tick's executed orders. This net flow (`netFlow`) represents the demand pressure that will influence the new price.
3.  **Calculate New Prices**: For each player, a new price is calculated using the `calculateNextPrice` function. This function considers:
    -   The previous price.
    -   Market-wide factors from `ticks.json`.
    -   Player-specific news from `ticks.json`.
    -   Random volatility (derived deterministically from the seed).
    -   The `netFlow` calculated in the previous step.
4.  **Execute New Orders**: The new orders gathered in step 1 are now processed:
    -   Each order is validated against the trader's portfolio (e.g., checking for sufficient cash for a buy or shares for a sell) using the **newly calculated prices**.
    -   Valid orders are executed, and the trader's portfolio (cash and positions) is updated immediately.
    -   All executed orders for the current tick are recorded.
5.  **Update Net Worths**: The net worth of every trader is recalculated based on their new portfolio and the new market prices.
6.  **Commit State**: The new state for the completed tick (prices, portfolios, orders, net worths) is saved to the `history` array.

---

## 2. Trading Mechanics

Trading is designed to be simple yet impactful.

### Placing an Order

When you click "Trade" and execute a "Buy" or "Sell," you are not trading instantly. Instead, your order is placed into a queue for the **next tick**.

-   **Price Uncertainty**: The price you see when placing an order is the price from the *current* tick. Your order will be executed at the price calculated for the *next* tick, which may be higher or lower.
-   **Order Validation**: Your order is only executed if it's valid at the time of processing.
    -   A **buy** order will fail if you don't have enough cash to cover the cost at the new price.
    -   A **sell** order will fail if you don't own the shares you're trying to sell.

### How Trades Affect Prices (Endogenous Flow)

Your trades directly influence the market. The `calculateNextPrice` function includes an "endogenous" component based on net order flow.

-   **Net Buys**: If a player has more `buy` volume than `sell` volume in a tick, their price will be pushed upward in the following tick.
-   **Net Sells**: Conversely, more `sell` volume pushes the price downward.
-   **Liquidity**: A player's `liquidity` attribute dampens this effect. High-liquidity players (like top QBs) require a much larger net flow to move their price compared to low-liquidity players.

---

## 3. Bot AI

The four bots—Pinky, Blinky, Inky, and Clyde—each use a distinct, rule-based strategy defined in `public/data/bots.json`. Their decision logic is implemented in `src/lib/bots/index.ts`.

### Bot Decision Process

At the start of each tick, the `getBotOrders` function is called for each bot. This function runs the corresponding strategy to generate a list of desired trades.

1.  **Pinky (Random)**:
    -   Acts based on a random chance determined by its `aggression` level.
    -   If it decides to act, it randomly picks a player and randomly chooses to buy or sell.
    -   The quantity is a factor of its aggression and available cash/shares.

2.  **Blinky (Momentum)**:
    -   Analyzes price changes over a `lookback` period (e.g., the last 10 ticks).
    -   It **buys** players whose prices have been trending upwards.
    -   It **sells** players whose prices have been trending downwards.
    -   The size of its trade is proportional to the strength of the trend.

3.  **Inky (Mean Reversion)**:
    -   Operates on the belief that prices will revert to their average.
    -   It **buys** players whose prices have recently dropped, expecting them to bounce back.
    -   It **sells** players whose prices have recently risen, expecting them to fall.
    -   It uses the same `lookback` period as the Momentum bot to identify these opportunities.

4.  **Clyde (Mirror)**:
    -   This bot directly mimics the human player's trades.
    -   It looks at the trades you executed on a previous tick (defined by `mirrorDelay`).
    -   It will attempt to execute the same trades (buy what you bought, sell what you sold), scaled by its `aggression` factor.
