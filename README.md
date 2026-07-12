# 6-Max Preflop Trainer

A quiz-based preflop training app for 6-max no-limit hold'em cash games (100 BB deep), built with React + Vite. It deals you a random hand in a random preflop spot, shows the full table with stack sizes in big blinds, and asks you to Fold, Call, or Raise. After each answer it shows the GTO frequency mix for your exact combo.

Ranges are NL50 GTO solutions loaded from plain-text range files (`combo: frequency` format, e.g. `AcKd: 1`).

## Spots covered

- **Open raises (RFI)** from LJ, HJ, CO, BTN, SB
- **BB defense** vs opens from every position (3-bet range + calling range)
- **SB vs open** (3-bet or fold) vs LJ, HJ, CO, BTN
- **In-position 3-bets**: HJ vs LJ, CO vs LJ/HJ, BTN vs LJ/HJ/CO

## Sizing conventions

- Blinds 0.5 / 1 BB, 100 BB starting stacks
- Opens: 2 BB from LJ/HJ, 2.2 BB from CO, 2.5 BB from BTN, 3 BB from SB
- 3-bets: 3× the open in position, 4.5× from the SB, 5.5× from the BB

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
