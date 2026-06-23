<!--
portfolio-project
title: Connect 4 Analysis Board
description: A chess.com-style Connect 4 app with a minimax AI bot, evaluation bar, best-moves panel, and move-by-move game review.
tech: TypeScript, React, Vite, Web Workers
image: https://raw.githubusercontent.com/akash-v888/Connect4-Bot/main/screenshot.png
-->
# Connect 4 Analysis Board

A chess.com-style Connect 4 analysis board built with React + TypeScript + Vite.

## Features

- **Human vs Human** — two players on the same machine
- **Human vs Bot** — four difficulty levels (Easy / Medium / Hard / Expert)
- **Analysis bar** — vertical evaluation bar showing which side has the advantage
- **Best moves panel** — top 3 moves with scores and ranked badges on board columns
- **Move history** — scrollable list of all moves played
- **Post-game review** — save one game to localStorage, replay it move-by-move

## Running

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
```

## Architecture

```
src/
├── engine/
│   ├── connect4.ts     # Board logic, win detection
│   ├── evaluation.ts   # Heuristic scorer (window scanning + center bonus)
│   ├── minimax.ts      # Alpha-beta minimax with cancel token
│   └── worker.ts       # Web Worker — runs AI off the main thread
├── state/
│   ├── gameReducer.ts  # Pure reducer (all state transitions)
│   └── GameContext.tsx # React context + localStorage persistence
├── hooks/
│   ├── useGame.ts      # Derived display board + review logic
│   ├── useAnalysis.ts  # Analysis worker lifecycle
│   └── useBotMove.ts   # Bot move worker lifecycle
└── components/
    ├── Board.tsx           # 6×7 grid, hover preview, win animation
    ├── EvalBar.tsx         # Vertical advantage bar
    ├── BestMovesPanel.tsx  # Top 3 moves with scores
    ├── MoveHistory.tsx     # Move list + review navigation
    └── GameControls.tsx    # Mode, difficulty, analysis toggle
```

## Bot Difficulty

| Level  | Search Depth | Character |
|--------|-------------|-----------|
| Easy   | 2           | Misses 2-move threats |
| Medium | 4           | Decent tactical play |
| Hard   | 6           | Strong positional play |
| Expert | 8           | Near-optimal |

The AI runs in a Web Worker so the UI stays responsive at all difficulty levels.
