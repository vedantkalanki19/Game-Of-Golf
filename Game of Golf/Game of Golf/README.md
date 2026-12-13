# Game of Golf

Mini golf game made with HTML, CSS and JavaScript. 100 holes, three difficulty levels,
four course themes, a daily challenge, a top-5 leaderboard and badges.

## Files
- index.html - page structure (title, instructions, buttons, game area)
- style.css - layout, colours and the four themes
- script.js - game logic, physics, scoring, saving
- assets/logo.png - logo

## Run
Unzip and open index.html in Chrome. Nothing to install.

## How to play
Click and drag back from the ball, then let go. Sink the ball before the timer or the
stroke limit runs out. Finish 9 holes to win a round. You have 3 lives.

## Scoring
- 100 points per hole, +50 for every stroke under par
- +2 points for each second left, +200 for a hole in one

## Extra features
- Daily challenge: one hole per day, made from the date, so everyone gets the same hole.
  A streak counter tracks consecutive days.
- Leaderboard: top 5 scores with player name (rounds and daily are separate). Saved in localStorage.
- Badges: 9 achievements, e.g. First Hole in One, No Water Round, Speedrunner.
- Themes: Forest, Desert, Snow, Night (only the colours change).
- Timer bar, lives (hearts), sound effects, high score per difficulty.
- "How to play" guide in the Help window (button at the top right), tutorial hint for first-time players.
- Hole result screen with points breakdown, confetti on a win.

## Controls
Mouse/touch drag to shoot, R to retry the hole, Esc to close a window.

(c) 2026 Vedant Kalanki. All rights reserved.
