# Project McQueen — Market Movers POC

This is a proof-of-concept for **Project McQueen**, a single-player, local-only NFL player "stock" trading simulation. You play as a human trader against four distinct AI opponents (bots). The entire experience runs deterministically in your browser.

## Quickstart

This project is built with Next.js.

### 1. Installation

First, install the necessary npm packages:

```bash
npm install
```

### 2. Running the Development Server

To start the development server, run:

```bash
npm run dev
```

Open [http://localhost:9002](http://localhost:9002) with your browser to see the result.

## How to Use the App

-   **Choose a Seed**: The simulation is deterministic. The `seed` in the top control bar determines all random events. Using the same seed will produce the same market conditions on every run.
-   **Start/Pause a Session**: Use the "Start" button to begin the simulation. You can "Pause" at any time to analyze the market or step through time manually.
-   **Step Backward/Forward**: When the simulation is paused, use the "Step Back" and "Step Forward" buttons to move one tick at a time.
-   **Timeline Scrubber**: Drag the scrubber to any point in the session's history. When you resume or step from that point, you create a new "branch" in the timeline. The original future is discarded.
-   **Adjust Tick Speed and Duration**: Before starting, you can configure the session duration and the number of ticks per second.
-   **Interpret the Leaderboard**: The leaderboard on the right shows the real-time net worth of the human player and all four bots. Your goal is to finish at the top.

## JSON Schema Summary

The simulation is configured by three files in the `/public/data/` directory.

-   `players.json`: A list of all tradable NFL players. The `liquidity` field affects how much the price moves in response to trading volume.
-   `ticks.json`: Defines the exogenous market schedule. Each "frame" represents a tick and contains a `leagueFactor` (market-wide sentiment), `vol` (base volatility), and any `playerOverrides` for news specific to a player.
-   `bots.json`: Contains the configuration and strategy parameters for the four AI opponents: Pinky, Blinky, Inky, and Clyde.

## Determinism Contract

Reproducibility is a core feature. The entire simulation's randomness is derived from a single `seed` value. A stateless pseudo-random number generator (pRNG) function, `randn(seed, tickIndex, playerId)`, is used to generate volatility shocks.

This guarantees that for a given seed and an identical sequence of user actions up to a certain tick, the entire state of the game (prices, portfolios, etc.) will be **exactly the same**, every time.

## Branching Semantics

The application records the state of every tick. When you use the timeline scrubber or step-back button to return to a past tick `t`, you are effectively rewinding time.

If you then place a trade or resume the simulation, you start a new branch. The old future from tick `t+1` onwards is erased, and a new history is generated based on your new actions. The exogenous market events (from `ticks.json`) will remain the same, but the endogenous price movements caused by new trades will create a divergent timeline.

## Known Limitations & Next Steps

### Limitations

1.  **No Trading Costs**: The simulation does not include transaction fees, taxes, or bid-ask spreads.
2.  **Simple Bot AI**: Bot strategies are rule-based and do not adapt their core logic.
3.  **Market Model**: The pricing model is a simplified abstraction and does not account for complex factors like order book depth or slippage.

### Next Steps

1.  **Introduce Slippage and Fees**: Add a configurable transaction fee and a slippage model where large orders move the price.
2.  **Richer Bot AI**: Implement more sophisticated AI, potentially using machine learning models for decision-making.
3.  **Real-time News Events**: Introduce a system for randomly injecting significant "news" events during a session that dramatically impact specific players or the entire league.
