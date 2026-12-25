# Standards record: Hyrule Chess

Game: existing

Started on 2026-12-25 for a game that was already published. Only lines checked then are ticked; the rest have not been checked. The numbers are the sections in `~/Personal/Games/standards/`.

- `[x]` done and checked: add the date and how it was checked
- `[ ]` not done, or not checked yet
- `[-]` not relevant to this game: say why
- `[~]` Dror agreed to publish without it: say when

Keep the wording of each line and write your note after it. `node shared/check-game.mjs <game folder>` reads this file.

Say when a phone, a controller or the Escape key was simulated rather than real.

## The game

- [ ] 7: Has a twist of its own and differs from the other games here
- [ ] 7: Two polish rounds done, saying what each one changed
- [ ] 7: Hidden level access works, and Dror knows how to open it
- [ ] 8: Story opening and hands-on lesson, both skippable, and the lesson can be replayed from the menu
- [ ] 8: A fresh subagent understood the goal and controls from the first minute alone

## How it looks, feels and sounds

- [ ] 9: No overlaps in portrait, landscape and desktop, including the lesson
- [ ] 9: Buttons and icons are clear, with the same word everywhere, and menus are in the game's style
- [ ] 10: Camera is smooth and nothing important happens off screen
- [ ] 10: Levels have room to move, with no hidden obstacles and nothing floating or intersecting
- [ ] 11: One art direction, written down and followed, with clear contrast at the busiest moment
- [ ] 11: Character sheet checked close up, from four sides
- [ ] 12: Sounds are recorded or produced, and the music fits the action and changes between levels
- [ ] 12: Main actions feel strong, and every level has something interesting in its first seconds

## Devices, speed and saving

- [ ] 1: Played on desktop and at phone size with touch
- [x] 1: Controller support added and tested, or Dror was asked and said no. 2026-12-26: "Buttons mixed up?" set-up for controllers printed the other way round, tested with a simulated swapped controller (set-up, menus, back); Dror tried the same set-up on his real controller in Not Nailed Down
- [ ] 13: Speed measured, saying whether on a real phone or an emulated one
- [ ] 13: A failed load says so and offers a retry
- [ ] 13: Progress saves automatically; a long game also has three profiles and a save code
- [x] 13: Hebrew checked on every screen (2026-12-25: `scripts/test-hebrew.mjs` opens the screens in Hebrew at 1280x720, 390x844 and 844x390 in hidden Chromium and fails on leftover English or cut text; an English and a Hebrew player played online and nothing translated was sent; pictures looked at; no real phone; the developer scene and material editors stay in English)

## Buttons

- [ ] 6: Full screen button enters and leaves full screen, or offers installing where the browser can't
- [x] 6: Escape pauses without leaving full screen, P and a visible pause button work too, the pause screen is silent, and `node shared/escape-check.mjs <game>` passes; say whether the real key was tried. 2026-12-25: `escape-check.mjs` passes, 18 checks, and the pause screen measured silent; simulated key, real key not tried
- [ ] 6: Mute button on the main page silences everything and is remembered

## Before publishing

- [x] 5: Dror answered the publishing question, saying what he chose. 2026-12-25: already live; he said "Commit and publish" for the Escape and pause music update; then "Publish all 20" for this update

## After publishing

- [x] 2: On the personal GitHub and Vercel accounts. 2026-12-25: `drorlazar` on GitHub, which also hosts the live page
- [x] 3: Tracker loads on the live page, and `node shared/check-trackers.mjs` ends with 0 failed. 2026-12-25: live page checked, 42 pages, 0 failed
- [ ] 4: Credits page opens and its website link works
- [ ] 6: Install button works on the live page: tried on desktop and phone, saying which were real devices and which emulated
- [x] 5: His answer was followed, live pages checked, leftovers listed. 2026-12-25: published by pushing main (GitHub Pages); `check-game.mjs --live` says Published correctly, and the live page opened in hidden Chromium with Hebrew and English browser languages without errors; leftovers listed to him
