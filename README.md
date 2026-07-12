# Preflop Trainer

A quiz-based preflop training app for no-limit hold'em cash games (100 BB deep), built with React + Vite. It deals you a random hand in a random preflop spot, shows the full table with stack sizes in big blinds, and asks you to Fold, Call, or Raise. After each answer it shows the GTO frequency mix for your exact combo.

Two range sets are included, switchable with a toggle in the app:

## NL50 6-max

Loaded from plain-text range files (`combo: frequency` format, e.g. `AcKd: 1`).

- **Open raises (RFI)** from LJ, HJ, CO, BTN, SB
- **BB defense** vs opens from every position (3-bet range + calling range)
- **SB vs open** (3-bet or fold) vs LJ, HJ, CO, BTN
- **In-position 3-bets**: HJ vs LJ, CO vs LJ/HJ, BTN vs LJ/HJ/CO

Sizings: opens 2 BB from LJ/HJ, 2.2 BB from CO, 2.5 BB from BTN, 3 BB from SB; 3-bets 3× the open in position, 4.5× from the SB, 5.5× from the BB.

## 100bb 8-max (no rake)

Extracted from GTO Wizard solution screenshots by pixel analysis of the strategy grids, into per-spot text files (`100bb 8max ranges txt/`, sorted into `RFI`, `facing an open`, `facing a 3-bet`, and `facing a 4-bet` subfolders; format: `<hand> <weight> <raiseFreq> <callFreq> <foldFreq>` per hand class, with header lines describing the spot and sizes). 89 spots:

- **RFI** for all 7 positions (UTG, UTG+1, LJ, HJ, CO, BTN, SB — the SB strategy includes limps)
- **Facing an open** — every position/opener pair, including BB defense (28 spots)
- **Facing a 3-bet** — every opener/3-bettor pair (28 spots)
- **Facing a 4-bet** — every 3-bettor/4-bettor pair except CO-vs-LJ and BTN-vs-LJ, which were not in the source screenshots (26 spots)

Opens are 2.5 BB (3 BB from SB); 3-bet/4-bet sizes vary by position and are taken from the solver output per spot. In "facing a 3-bet/4-bet" spots the dealt hands are weighted by how often each hand actually reaches that node.

## How to run

**No-install option:** just open [`PreflopTrainer.html`](PreflopTrainer.html) in any browser — it is a prebuilt, self-contained copy of the app (all code and ranges inlined). Double-clicking it works; no server, Node, or internet connection required.

**Dev option** (to modify ranges or code) — requires [Node.js](https://nodejs.org) 18 or newer:

```
cd preflop-trainer
npm install
npm run dev
```

Then open the URL Vite prints (http://localhost:5173). After changing ranges or code, regenerate the portable `PreflopTrainer.html` with:

```
npm run build:portable
```

## Main menu and weak-spot tracking

The app opens on a main menu with one-click buttons to practice **all 8-max spots** or **all 6-max spots**, plus cards for each individual spot category. Every answered question is recorded (in your browser's localStorage) into a 3×3 weak-spot grid — RFI / 3-Bet / Facing 4-Bet across early / middle / late position. The grid shows your accuracy per bucket (after 5+ hands), highlights your weakest bucket, and each cell is a shortcut that launches a drill of exactly those spots (mixing 6-max and 8-max where both apply). Esc returns to the menu; stats can be reset from the menu.

## Controls

- **A** — fold, **S** — call, **D** — raise (or click the buttons)
- **Space / Enter** — next hand
- Filter chips at the top toggle which spot categories are dealt

## Grading

The range files contain mixed strategies, so an answer counts as correct if GTO takes that action at any nonzero frequency. The feedback panel distinguishes the highest-frequency action from an acceptable mixed action and always shows the exact percentages.

## Project structure

- `preflop-trainer/` — the React app; the range files it reads live in `preflop-trainer/src/ranges/`
- `NL50 GTOw PFRs/` — the original source range files, organized by spot type

To change a range, edit (or replace) the corresponding file in `preflop-trainer/src/ranges/` — the dev server hot-reloads. Note that `NL50 GTOw PFRs/UO-PFRs/UTG-UOPFR.txt` is empty; the real UTG open range is `NL50 GTOw PFRs/UTG-UOPFR.txt` at the folder root.
