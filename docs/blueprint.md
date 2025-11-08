# **App Name**: Market Movers

## Core Features:

- Deterministic Pricing Engine: Implement a deterministic pricing engine where the random component is determined by seed, tickIndex, and playerId, ensuring reproducibility.
- Bot Trading Simulation: Simulate trading behavior for four AI opponents (Pinky, Blinky, Inky, Clyde) with distinct strategies (random, momentum, mean reversion, mirroring) based on configurable parameters.
- Real-Time Charting: Display price movements using lightweight-charts, showing real-time updates for the selected player's stock.
- Order Execution & Validation: Handle user and bot order submissions, enforcing validation rules such as margin limits, short selling restrictions, and position caps.
- Interactive Timeline: Implement controls for pausing, stepping back/forward, and scrubbing through the session timeline, enabling users to rewind and replay trading scenarios.
- Leaderboard Tracking: Continuously update and display a leaderboard showing net worth for the human player and all bots, highlighting the human's rank and P/L at session end.
- Data Validation Tool: Create a tool to inspect bots' decision-making parameters and strategies to evaluate whether to use a specific information as a tool when placing an order, helping to assess bot trading performance and identify potential areas for strategy improvement.

## Style Guidelines:

- Primary color: Deep indigo (#4B0082) for a sense of sophistication and financial depth.
- Background color: Very light grayish-blue (#F0F8FF) for a clean and modern feel.
- Accent color: Teal (#008080) for interactive elements and highlights, providing contrast and visual interest.
- Headline font: 'Space Grotesk' sans-serif for headlines, paired with 'Inter' sans-serif for body text.
- Use simple, geometric icons for player actions and leaderboard elements.
- Divide the screen into clear, functional sections for ticker lists, charts, portfolios, and leaderboards.
- Use subtle animations for trade confirmations and leaderboard updates.