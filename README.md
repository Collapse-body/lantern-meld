# Lantern Meld

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/Collapse-body/lantern-meld/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/Collapse-body/lantern-meld/reward.svg)

A harbor card duel by lantern light, built for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

Four suits of harbor lanterns — **Ember**, **Tide**, **Leaf** and **Star** —
are shuffled into a 52-card deck. You and a rival take turns shedding cards
onto the discard lantern: match the lit suit, match the number, or play a
matching action card. Empty your hand first, bank the value of the cards your
rival is still holding, and be first to the match target.

## How a round works

- Both players are dealt a hand (7 cards, 8 against the final rival) and one
  card is flipped to light the first suit.
- On your turn, play a card that matches the **active suit**, matches the
  **number** on top of the pile, matches an **action kind**, or play a
  **Wild Lantern** and choose the next suit yourself.
- No playable card? Draw one from the deck. If it plays, you may play it at
  once; otherwise your turn passes.
- Playable cards lift and glow in your fan, so a legal move is always
  visible at a glance. Click or tap a card, use the arrow keys plus Enter,
  or press `1`–`9` to play by position. `D` draws, `H` asks for a hint,
  `M` mutes the chimes, `R` restarts the round.
- When you are down to your **last card**, call it: press `L` or the
  "One lantern left!" button before your rival's turn ends for a +25 bonus.
  Forget, and the harbor fines you two cards.

## Action cards

Every suit carries three action cards alongside its 1–9 number cards:

- **Dim** (skip) — your rival's lantern goes dark and they lose their turn.
- **Surge** (draw two) — your rival draws two cards and loses their turn.
- **Echo** — the light bounces back: take another turn immediately and grow
  your combo.
- **Wild Lantern** (four in the deck) — plays on anything and lets you name
  the next suit.

Chaining plays without drawing builds a **combo meter**. The best combo of
the round multiplies the points you bank when you go out, so an Echo-fuelled
run is worth far more than a quiet finish.

## Scoring and the campaign

Going out scores the full value of every card left in your rival's hand:
number cards score their rank, Dim and Echo score 15, Surge scores 20 and a
Wild Lantern scores 25, all scaled by your best combo. Three rivals guard
the harbor, each sharper than the last:

1. **Pip the Gull**, Harbor Rookie — first to 200. Cheerful, careless,
   occasionally plays the wrong card entirely.
2. **Madame Brine**, Tide Reader — first to 300. Holds her action cards
   until they hurt.
3. **The Ninth Keeper**, Lantern Warden — first to 400, with an 8-card hand
   and almost no mistakes.

Win a match to unlock the next rival. Scores, the round counter, the active
suit and whose turn it is stay on screen at all times, and every play is
announced in the message banner and to screen readers.

## Presentation

- A night-harbor table drawn entirely in code: paper lanterns with a warm
  glow, a fanned hand of cream cards, vector suit glyphs (flame, wave, leaf
  and star) and card backs patterned with a lantern sigil.
- Cards lift on hover, playable cards glow, the discard pile fans its last
  few plays, and going out sets off a drift of rising lanterns.
- WebAudio chimes for plays, draws, action cards and victories — no audio
  files, nothing loaded over the network.
- Deterministic screenshot states (`?shot=start|play|action|end&seed=7`)
  stage the title, a mid-round hand, a Wild Lantern suit choice and the
  victory screen for the dossier.

## Layout of the source

- `game/index.html` — the page shell: canvas, live status line, module entry.
- `game/src/config.js` — canvas size, suits, rivals and palette.
- `game/src/deck.js` — seeded shuffle, deck building, playability rules and
  the rival's move choice.
- `game/src/render.js` — every pixel: harbor backdrop, cards, fan layout,
  banners, buttons and the title and victory screens.
- `game/src/main.js` — the state machine: dealing, turns, action effects,
  combo and scoring, input, sound and screenshot staging.
- `main.ts` — the Node 22 entry program that copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored make.fun library in `vendor/makefun-game.ts`.

## Run it

Serve the `game/` folder with any static file server and open it in a desktop
browser, for example:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Package the judging dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Plain static files, no build step, no network requests. MIT licensed. All
art and sound are generated in code; there are no image or audio assets.
