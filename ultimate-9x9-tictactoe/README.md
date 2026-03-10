# Ultimate 9x9 Tic-Tac-Toe (Meta + Flip Coin)

This version is a strategic **9x9** game split into **nine 3x3 mini-boards**.

## Core Rules

1. Players alternate placing **X** and **O** in empty cells.
2. Winning a mini-board (3-in-a-row inside that 3x3) claims it on the macro board.
3. **Points:**
   - Mini-board win: **+1**
   - Each macro 3-in-a-row of claimed mini-boards: **+3**
4. The game ends when all mini-boards are resolved (won or drawn).
5. Highest point total wins.

## Forced-Board Rule (for deeper strategy)

- Your move sends your opponent to a specific mini-board based on the local position you played.
- If that target mini-board is already resolved/full, opponent may play in any unresolved mini-board.

## Flip Coin Mechanic (one use per player)

A player may activate Flip Coin during their turn if the chosen mini-board:

- is unfinished (not won/drawn),
- is not full,
- contains at least 4 marks.

Flip action:

- Select **up to 2 opponent marks** in the same eligible mini-board.
- Each selected mark flips to your symbol.

Balancing rule:

- After using Flip Coin, you **skip your next turn**.

## Edge-Case Clarifications

- You cannot use Flip Coin on a locked/resolved mini-board.
- Flip selections must remain inside one mini-board only.
- Flip Coin can flip 1 or 2 marks (0 is not allowed).
- If a flip causes a mini-board win, it is immediately locked and scored.
- If flip fills the mini-board without a line, it becomes a draw.
- If a forced target board is invalid (resolved/full), forced-board restriction is lifted for that turn.

## Optional Extra Mechanics (future ideas)

- **Power Draft:** each player secretly chooses one of two powers before match start (Flip Coin, Shield, Double Move with penalty).
- **Combo Bonus:** consecutive mini-board wins on back-to-back turns give +1 extra.
- **Tempo Token:** once per game, ignore forced-board constraint but lose 1 point.

## Run

Open `index.html` in a browser.


## Quick Play

1. Open `index.html`.
2. Play in highlighted cells (forced mini-board rule).
3. Use `Use Flip Coin` once per player, then select up to 2 opponent marks in one eligible mini-board and click `Confirm Flip`.
4. The player who used Flip Coin skips their next turn automatically.
5. When all mini-boards finish, highest score wins.

## Responsiveness

- The UI scales the board to viewport width/height and keeps content scrollable in short screens.
- On small screens the scoreboard stacks and controls wrap for tap access.


## Game-Theory Check (Is it interesting?)

I ran Monte Carlo-style simulations using `simulation.js` with 3 strategy matchups (400 games each, alternating symbol assignments). Sample run:

- Tactical vs Random: `A:376 B:7 D:17` (avg diff `+8.54`)
- Tactical vs Tactical: `A:200 B:200 D:0` (avg diff `0.00`)
- Random vs Random: `A:194 B:177 D:29` (avg diff `+0.01`)

(Results vary slightly per run because strategies include randomized tie-breaking.)

### Interpretation

- **Skill expression is high**: better play strongly outperforms random play.
- **Symmetry is healthy**: equal-strength players are balanced over many games.
- **Replayability is good**: random-vs-random still produces varied outcomes and frequent close games.
- **Flip Coin timing matters**: tactical play wins largely by saving Flip Coin for momentum swings (mini-board rescue or conversion).

### Test cases covered

- Forced-board routing and fallback to free-choice boards.
- Mini-board lock behavior after win/draw.
- Flip Coin constraints (`>=4` marks, unresolved board, opponent marks only).
- Skip-next-turn penalty after Flip Coin.
- End-of-game point resolution on macro + mini scoring.

### Run the simulation

```bash
node simulation.js
```
