# work-space423 · La Taberna

My workspace in the form of a 2D game. For now it is a tavern I can walk around;
in the future my AI agents will live in it and a door will lead to dungeons for learning German.

Pixel-art style with 16x16 tiles: the world is drawn at native resolution on a small canvas
and enlarged with an integer zoom and no smoothing, so every pixel stays sharp.

## Controls

| Action | Keyboard | Mobile |
|---|---|---|
| Move | WASD / arrow keys | Drag your finger |
| Run | Shift | Drag farther |
| Interact | E / Enter | Quick tap |
| Show agent spots | G | — |

## Running locally

No installation or build needed: it is plain HTML + JavaScript.
Just open `index.html` in your browser or serve the folder with any static server.
Without Supabase configured, the entry screen only offers «Jugar como invitado» (play as guest).

## Accounts (register / login) with Supabase

Before entering the game, a screen lets you **create an account** (you choose your nickname) or **log in**.
You can also play as a guest (progress stays only in that browser).

- Each account saves its game in Supabase (practice progress, play time, battles, difficulty)
  and syncs every 30 s, when opening the leaderboard and when leaving.
- The tavern leaderboard shows **every player with an account**.
- When you create an account, that browser's guest progress is moved to the account.
- Internally the nickname becomes an email (`apodo@jugadores.ws423.app`, where `apodo` is the nickname); no email is ever sent.

### Setup (one time only)

1. Create a project at [supabase.com](https://supabase.com) (or from Vercel: *Storage → Create → Supabase*,
   which also creates the environment variables in the project).
2. In Supabase: **SQL Editor → New query**, paste the contents of `supabase/schema.sql` and click **Run**.
3. In Supabase: **Authentication → Sign In / Providers → Email**, turn off **Confirm email**
   (the emails are internal and nobody could confirm them).
4. In Vercel: **Settings → Environment Variables**, add `SUPABASE_URL` and `SUPABASE_ANON_KEY`
   (Project Settings → API in Supabase) if the integration did not create them. `api/config.js` passes them to the browser.
5. To test locally without Vercel, paste those two values into `src/supabase-config.js`.

The *anon* key is public; security comes from the schema's RLS policies
(each player can only read and write their own saved game; leaderboard profiles are public).
The leaderboard figures are sent by the browser, so someone with the know-how could fake their own.

## Structure

```
index.html        Page and HUD (loads the entry screen; the game loads on entering)
style.css         Interface styles
src/auth.js       Register / login screen, cloud save and game loading
src/supabase-config.js  Supabase URL and public key for local testing
api/config.js     Vercel function that serves the Supabase configuration
supabase/schema.sql     Tables, RLS policies and trigger for Supabase
src/stats.js      Play time and battles
src/leaderboard.js  Tavern leaderboard
src/config.js     Constants (map size, speed, zoom...)
src/gfx.js        Pixel-art utilities (rectangles, pixelated ellipses, sprites)
src/input.js      Keyboard and touch joystick
src/character.js  12x15 character sprites with 4-direction animation
src/agents.js     Agent system: spots per room and G.Agents.spawn(...)
src/rooms/kit.js      Room factory, palette and shared pieces (doors, torches, plants...)
src/rooms/taberna.js  Room: La Taberna, the tavern (the bottom door leads to the hallway)
src/rooms/pasillo.js  Room: El Pasillo, the hallway; the door on the left wall («ÜBEN») opens the practice menu
src/rooms/artikel.js  «Artikel» dungeon (old; it no longer has a door, still reachable with G.state.goTo('artikel'))
src/data/artikel-words.js  76 A1 nouns with article, translation and rules
src/data/themen.js    Practice topics with their vocabulary, phrases and sample answers
src/practice.js       «Üben» practice menu: Artikel and Schreiben modes
src/battle.js         Battle in the Snowy Forest: enemies, arc of light and typing
src/sfx.js        Retro sounds with Web Audio (M to mute)
src/player.js     Playable character
src/main.js       Game loop, room switching, camera, lighting, interaction
```

## «Üben» practice menu

On the left wall of the hallway there is a door with an **ÜBEN** sign ("practice").
Going through it (or pressing E in front of it) does not change rooms: it opens a menu with the character on display on the left
and the options on the right, with panels that slide in and mechanical sounds.

- **Artikel**: a noun appears and you choose *der*, *die* or *das* (keys 1, 2, 3).
- **Schreiben**: the translation appears and you type the word in German (nouns with their article).
  Buttons for ä ö ü ß, letter-by-letter hints and warnings about capitalization, article or spelling.
- **Wortschatz**: the topic's full vocabulary, useful phrases (Redemittel) and sample answers.
- Topics: for now *«Was gefällt Ihnen an Ihrer Arbeit / Ihrem Studium besonders gut?»* (B1):
  64 nouns, 17 verbs, 17 adjectives and 11 phrases.
- Rounds of 10 with spaced repetition; a word is mastered after 3 correct answers in a row without hints.
  Progress is stored in `localStorage` (key `ws423.practice`).
- To add a topic, add an object to `G.Themen` in `src/data/themen.js`.

## Battle: Schneewald (Snowy Forest)

After choosing a mode and topic in «Üben», you choose an arena: **Schneewald · Kampf** (battle) or **Ronda tranquila** (quiet round).
In the forest, your hero stands still next to a brazier with their **arc of light**, while goblins and orcs advance toward you.

- The word in Spanish appears above each enemy (in Artikel, the German noun).
- **Schreiben**: type the word in German and press Enter (nouns with article: «das Bett»).
  Correct capitalization and article are required; for keyboards without umlauts, ae / oe / ue / ss are accepted.
- **Artikel**: type der / die / das (or press 1 · 2 · 3) for the nearest enemy (marked in gold).
  If you miss, that enemy becomes enraged and speeds up.
- If you miss, you cannot kill it until you type it correctly. If it reaches you, it takes **20 health** (you have 100),
  you see the correct answer and the word comes back later.
- Difficulty levels (your last choice is remembered):

  | | Easy | Normal | Hard |
  |---|---|---|---|
  | Enemy speed | slow | medium | fast |
  | Spawning / at once | spaced out, 1-2 | medium, 2-3 | frequent, 3-4 |
  | Waves | 2 | 3 | 4 |
  | Orc boss health (words) | 2 | 3 | 5 |

- When choosing the topic, **Palabras y progreso** (words and progress) shows each word with its streak bar
  (3 without hints to master it; a miss resets it to 0), separately for Artikel and Schreiben.
- At the end: Sieg / Niederlage (victory / defeat), accuracy and a list of words to review. Esc pauses the battle.
- The results feed the same spaced repetition as the rest of the practice.

## «Artikel» dungeon (old)

It no longer has a door in the hallway; its article practice now lives in the «Üben» menu.
A noun appears with its translation and you have to step on the correct slab: **DER** (blue), **DIE** (red) or **DAS** (green).

- Whether you get it right or wrong, the rule that helps you remember it is shown (for example, *-ung → die*).
- Spaced repetition: missed words come back sooner; a word is mastered after 3 correct answers in a row.
- Rounds of 10 words with a summary at the end.
- Progress is stored in the browser (`localStorage`, key `ws423.artikel`).
- The book on the lectern summarizes the main rules.

## Rooms

You move from one room to another by going through a door (it opens by itself when you get close) or by pressing E in front of it.
To add a new room: create `src/rooms/<name>.js` with `G.Rooms.<name> = function () { ... }`,
load it in `index.html` and connect it with `room.exit(...)` from another room.

## Adding an agent (future)

```js
G.Agents.spawn({
  id: 'tabernero',
  name: 'Hans',
  seatId: 'barra-tabernero', // press G in the game to see the spots
  greeting: 'Guten Abend! Was darf es sein?',
});
```

## Deployment

Connected to Vercel: every push to `main` is published automatically.
