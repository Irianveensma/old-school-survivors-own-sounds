# Old School Survivors: project notes

This is the separate version with the sound recorder. The main game must not get the recorder (owner, 2026-12-31). Both play links share one address, so they share saves and recordings in the browser: never change the save format here.

To bring in news from the main game: merge its main here. Its commit 8e3d01b (recorder removed) is already merged as skipped, so the recorder stays. Conflicts are the lines with `cue(`: keep both sides.

Private fan-made single-player game in the style of Old School RuneScape: third-person camera like Risk of Rain 2, hordes and auto-attack like Vampire Survivors. three.js, one HTML file. Not monetised, personal use. Models and maps are Jagex's.

## Rules
- All text in the game is English. Keep the original OSRS look, models and animations.
- Prayer flicking is the core mechanic. Special attacks have a visible reach; walls and distance protect you.
- Artifact: "Old School Survivors", 82cd63f1-a5b8-4f84-9e86-a0bd1c9265e0. It must stay one HTML file under 15.9 MB (separate map files are not served there).

## In the game
- Fighters: Torag, Dharok, Karil, Ahrim. Each has wearable gear in 9 slots with set bonuses.
- Stages: Lumbridge (Graardor), Falador Massacre (6-6-6 PKer), Wilderness (Maxed PKer), God Wars Dungeon (four generals), TzHaar Fight Cave (TzTok-Jad).
- Jad: every attack must be blocked, a miss costs up to 80% of max health, he takes 40% damage unless weakened by a block, healers at 50%, double attacks below 50%. Beating him through his portal gives your world's character the Fire cape. No run starts with a cape.
- Special events: Sandwich lady, Evil Bob, Genie, Sergeant Damien, Mysterious Old Man, Drunken Dwarf.
- Chinchompas explode 2 seconds after death. Magnets pull in experience and coins. Opened chests come back after 55 seconds elsewhere.
- Stairs and ladders, upper floors, jumping off balconies, champions, flick streaks, settings with rebindable keys.

## Open world
- `game/src/open.js` makes the land from a fixed seed (576 x 576 tiles, own places and names, no map data), and streams it in pieces around the player. `game/src/roam.js` has the rules: 3 camps per region open its lair, waystones for travel, gates to the five stages, world map, one save, for your own character in localStorage `osrs-game-world`.
- Prayers: `PRAY_TIME` and `PRAY_CD` in game.js (3 seconds each). `FLICK_GAP` keeps two prayer hits at least 3.2 seconds apart.
- Random event numbers are settings (`ev...` in core.js), with sliders under Settings > Admin.

## Planned
- Free roam through all of Gielinor with teleports, charter ships and dungeons. Survey: 2964 map squares, 10.6 MB map data, 24308 unique models (about 24 MB). Too big for the artifact, so for the offline version, loading squares around the player.

## Building
- Needs: Node (`osrscachereader`, `three`, `esbuild`, `canvas`), Python (Pillow, numpy, Playwright), and OSRS cache 2807 from archive.openrs2.org saved as `work/cache.zip` (not included, 205 MB).
- `scripts/map.mjs <name> x0 y0 x1 y1 plane` bakes a map. fightcave: 2368 5056 2432 5120 0. Others: lumbridge 3174 3182 3290 3318 0, falador 2934 3302 3068 3400 0, wilderness 3130 3600 3250 3710 0, godwars 2816 5250 2944 5376 2.
- `scripts/export.js [category]` exports models from `work/catalog.json`; `scripts/gamepack.py` packs those the game uses; `scripts/build_game.py` makes the HTML. The packed results are in `game/assets`, so changing only game code needs just `build_game.py`.
- Game code: `game/src` (core, world, player, data, game), page and CSS in `game/page.html`. Tests: `scripts/bot.py`, `tests/`.

## Character, gear and travel (30 Dec 2026)
- `look.js` holds the parts and colours of the character creator, `closet.js` the creator, the gear screen (I) and the "choose your find" cards, `gear.js` all 87 items and `kit()`, the starting gear, the 11 slots and `convert()` for saves of the earlier Barrows fighters.
- Harbours: `open.js` finds a spot on the coast for each outer region (`PN`), `harbour()` builds pier, houses and ship. Islands are in `ISLE`; their waystone, camp and landmark carry `isle`, and do not count for the three camps of a region.
- New entries in WAY, CAMP and MARK must go at the end: saves refer to them by number.
- Teleport (T): `TELE_T` seconds to cast, `TELE_CD` seconds between casts, both in `roam.js`. Ship prices: `fare()`.
- The five old stages can be reached by gate or by teleport.

## Items, power-ups and scenery (30 December, later)
- `scripts/build_icons.py` draws the item pictures: build_game, build_icons, build_game.
- `UPS` entries with `of:` are power-ups for one ability (ability level 2 or higher). `SLAY` holds the slayer tasks.
- Scenery in `open.js`: the owner tried a version in the style of the supplied areas and asked for the earlier style back. Keep the earlier style.
- Nine hand-made items were taken out on request; `GONE` in gear.js converts saves.
- Only the starter weapons may be remodelled by hand. Leave all other gear alone unless the owner asks.
- Prayer altars: `BLESS_*` in game.js. Capes: `cape()` in core.js draws one side only and drops the black texture helper face of the Infernal cape.
- Face: mouth and chin are part of the full beard model; `jaw()` in look.js fills them in for every other beard choice.
- `waystone()` in open.js builds the travel stones. `tidy()` in world.js drops the black texture helper faces on Falador's roofs (the same black is real in other areas).

## Upgrade ladders (30 December)
- `game/src/gear.js`: every item has `next`; `FIRST` is where an empty slot starts; `steps(eq)` gives the possible upgrades. One item per slot: an upgrade replaces the old one. Steps with `pre` come before Barrows and never have a set effect.
- `game/src/tiers.js`: looks of the steps. They are parts of the outfits already in the game (`PIECE`), recoloured by `dye` rules, for model and picture alike.
- Monsters drop plain steps (`DROP*` in game.js); chests, bosses and slayer tasks give a choice of three.

## Abilities from the skills (`game/src/abil.js`)
Nineteen abilities next to the original spells, each with one power-up (texts in `UPS` in data.js, numbers in `step()` in abil.js). `struck` (weapon hit), `died`, `more` (extra damage on the marked enemy) and `lure` (training dummy) are called from game.js. Up to `ABMAX` = 6 known at once; `levelUp` mixes skills 40%, abilities 42%, power-ups 18%. `o.dot` = damage over time: no crit, no white flash. Red on the ground is only for enemy attacks, so abilities never use it. Icons are pixel art in `ART`.
the owner asked to make the new ones better instead of weakening Fire Wave (2026-12-30). `POW` in abil.js is the extra damage at level 5. Measured at max against a crowd: 590-770 per second for the area ones, Fire Wave 840; harpoon, dash, pickpocket and thralls 160-360 because they do something else too.

## Music and voices
`music/` and `voices/` are files next to the page (the page itself is near its 15.9 MiB limit); publish them with it. `game/src/music.js` picks the mood: village (menu, towns, ports), kiln (Fight Cave), boss (any real boss; `BOSS_SONG` in music.js gives one its own track), final (the final boss), drive (everything else), two versions take turns. Music files come from the owner, re-encoded to 128 kbps at even loudness without their tags.
Random event lines are recordings: change a line in game.js or data.js, then also in `scripts/voices.py` and run that (Kokoro, Apache 2.0). Settings: `vol`, `music`, `sfx`, `voice`, `mute`; N mutes everything.

## Difficulty, loot and bosses
- `heat()` in `game.js` goes from 0 to 1 (and slowly on to 2) with time in a stage or with the region in the open world. It drives monster speed, health, damage, shooters, flanking and `fireRain` (red circles aimed at you when you stand still). Constants: `HEAT, FLOOR, AHEAD, FIRE, FIREP, STILL`.
- Gear from monsters: `DROP0, DROPK, DROPT, PLATET`. Bones and fish: `BONE_GAP, FISH_GAP`. Slayer pause: `TASK_WAIT`.
- Stages: `MINI_AT` (strong enemies) and `BOSS_WAIT` (the boss comes by himself).

## Objectives and quests
- `goals()` and `hudGoals()` in `game.js`, `tally()` in `roam.js`: the corner of the screen and the map.
- `quest.js`: `QUESTS` has one per stage, `LANDS` one per open world region (in the order of `REG`; saves refer to them by number). A part is something to stay at (`hold`, `mob`) or monsters to defeat (`kill`, `need`). The open world keeps them in the save as `qs` (done) and `qa` (busy).
- Chests are only drawn on the floor you are on.

## Ability pictures
- `scripts/abicons.js` draws them from small 3D shapes; `python3 scripts/build_abicons.py <chrome>` writes `game/assets/abicons.json`.

## Moving a save
`transfer.js`: Settings > Save. The code is `OSS1.<checksum>.<base64 of all osrs-game-* keys>`. Loading only works from the menu, checks the code, asks first and then reloads the page.

## Final boss
- The Wise Old Man: `final.js` (phases `PH`, damage per mistake `COST`, patterns `PAT`, scenes), `arena.js` (the vault and all warnings on its floor), `Figure` in `player.js` (his looks).
- Opens in Harrowford once every portal and every island is done. No checkpoints. Healing works fully on Easy, for half on Medium and not at all on Master (`HEAL`). Flow: phase 1, phase 2, fake win screen, secret phase, fake credits, party hat scene (cannot be skipped), last phase.
- Nothing in there is saved except a real win: `finalWon()` in `roam.js` gives the blue partyhat (item 1042).
- His health drops no faster than each phase's `min` seconds allow. Prayer attacks are at least 3 seconds apart.
- To try it: "Test the final boss" in the menu, or a phase of choice and "Can't die" under Settings, Admin.
- Voices: `python3 scripts/voices.py wom` redoes only his lines.

## Boss strength and when gear unlocks
- Bosses scale with what you can do by then: `bossHp` in `game.js` uses the damage per second you really dealt (`G.bd`, saved with the character) times `FIGHT` seconds, corrected per difficulty by `FIGHTD`. Aim: 45 to 90 seconds with fitting gear.
- `rage` makes a boss angrier at two points in the fight; `circles` adds floor attacks. Prayer attacks stay at least 3 seconds apart.
- Best gear unlocks with the land you conquered: `prog()` in `roam.js` is 0 to 1, `TIER` gives each item the progress it needs, `PLAIN` is what may always drop.

## Silly open world bosses (`toys.js`)
- Mother Clucker (kick her eggs back), The Cowlossus (dodge the charge, she gets dizzy), One Normal Man (five goblins in a stack: kill the loose ones before they climb back), The Big Cheese (watch which rat has the cheese), Chompzilla (run from the fuse or put it out).
- The God Wars generals only live in the God Wars Dungeon. Lumbridge's boss is The Cowlossus.

## The final boss, extra
- `CAST` in `final.js`: every prayer attack has its own sign over his head, robe colour, pose and tune, and never less than `LEAST` seconds of warning. The opening scene can be skipped from the second time on (`set.womSeen`).
- Beams in `arena.js` light exactly the floor that hurts. Change both together.

## Jumping
- `Player.hop` and `Player.bend` in `player.js` add the jump on top of the current pose, so it works with every weapon and cape without a clip of its own.

## Mod Ash (`ash.js`)
- A friendly visitor in every portal stage with one small job per stage (`JOBS`). He can't be hit and monsters ignore him. He is a cameo: own lines only, no quotes, no photo, no voice.

## Nex
- `nex.js` is her body: modelled by hand here (no model or texture file), tubes on the player's skeleton, arm skin worked out every frame. The owner approved this look, so leave it.
- `nexfight.js` is the fight: `PHASE` (smoke, shadow, blood, ice, zaros), `DO` (one function per trick), `take` (a phase lasts at least `LEAST` seconds), one last blast before she dies. Prayer attacks go through the normal `flick`, so they stay 3.2 s apart, and her sign over her head shows on Master.
- `after:4` in `BOSS.nex` keeps her altar hidden until four bosses are dead. Then `wakes()` opens a portal next to the player; she comes by herself after `NEX_WAIT` seconds.
- Menu button "Test Nex" runs `testFinal(0,false,"nex")`: best gear, straight to her, nothing is saved (`G.carry.test`).
- `__g.NX.force(e,phase,trick)` starts one trick for a test or a picture.
- Mod Ash holds a red travel mug (`mug()` and `reach()` in `ash.js`).

## Collision
- `python3 scripts/collide.py godwars [picture.png]` compares the model of a stage with what blocks you, and writes round blocks into `trunks` and shrunk or freed tiles into `part` of `game/assets/<stage>.json`. It can be run again; it replaces its own blocks. So far only the God Wars Dungeon has had it. For another stage add its start and its bridges and doorways to `START` and `LEAVE`.
- `World.tall` holds the blocks higher than 1.1: they stop arrows and spells. Settings > hit boxes shows the round blocks.

## Durial321
- `durial.js`: last boss of Falador (`after:1`), 10 s after the 6-6-6 PKer. The party guests turn into a crowd that runs and shouts (`PANIC`, `GOT`, `SAVED`: jokes written for this game, never real quotes, no other player names, nothing about a real person).
- Tricks in `DO`: hunt (3.5% of his health in damage makes him let go, else he heals 4%), whip, safe (blue circle), liar (the blue circle turns red), lag, ring. `__g.DU.force(e,phase,trick)` for tests.
- `OWN_(e)` in `game.js` finds the module of a boss with a fight of its own (Nex, Durial321): `begin`, `take`, `step`, `flash`, `gloat`, `draw`.
- `tests/still.py <boss> <difficulty>`: on Medium a player who stands still must die, one who dodges and prays must win.

## Prayer
- Prayers cost nothing. A press lasts `PRAY_TIME` (5 s after an altar) and the same prayer waits `PRAY_CD`. There are no prayer points and nothing drains them.
- Prayer bonus on gear and the Prayer skill heal you when you block with the right prayer (`s.block`: 3 per level plus half the bonus). In the final boss fight that follows `HEAL` in `final.js`.
- Bones, Saradomin's favour and Mod Ash give special attack energy.

## Look of the open world
- `surface.js` paints 15 small pictures by code (stone, plaster, timber, tiles, leaves, bark, rock, needles, boards, grass, sand, snow, earth, burnt ground). `Mesher.as(PICTURE, f)` in `open.js` picks one for the shapes in `f`; `LOOK` gives some colours a standard picture.
- Land further than `NEAR` tiles is built with `m.low`: plain trees, no small things on the ground. `stream()` swaps a piece when you get close. Keep new small props out of the `low` version.

## Zones, portals and villages
- `LEVEL` in `open.js` is the list of difficulties; `lv` of a region in `REG` or an island in `ISLE` picks one. It scales health and hits of everything in that zone, on top of Easy, Medium and Master (`zone()` in `game.js`). Portal stages are not touched.
- `portals()` in `open.js` puts nine portals in Harrowford's square and one back in every zone (`W.hops`, objects of kind `hop`).
- `village.js`: things against walls without a door (`STUFF` per region, `PROP`), paving, bunting, and the wear on walls and roofs (`wearWall`, `holes`). Never put something solid in a street. `tests/hop.py` walks to every house, person and portal.

## Farming
- `farm.js`: levels stop at 99 (`MAXLVL`). Once every skill, ability and power-up is taken, a level offers `MASTER` picks (small, permanent). `xpFor` in `game.js` gets steep from level 74. A save from before this gets the picks its levels never gave (`owed` in `roam.js`).
- Level 99 gives the three skill capes (`cape99m`, `cape99r`, `cape99w` in `gear.js`).
- `RARE`: one rare drop per monster type, three times as likely on a slayer task for it. `PET`: boss pets, looks only. Every fifth slayer task is a long one, +1% damage for good, 25 at most. All of it is in `G.log_`, saved as `log`, and shown in the pause menu's collection log.
- `G.s.farm` is the strength that came from farming. It is divided out of `G.bd`, so bosses don't grow with it. Test: `tests/farm.py`.

## Island bosses
- `isle.js` has the four fights (`ISLEB`: spells, phases, tricks, lines, story hints) and `beasts.js` their models, all built by code. Numbers (health, damage) are in `BOSS` in `data.js`: `mother`, `queen`, `vetion`, `zuk`.
- Easy to insane: Lantern Isle (earth), Tidewane (fire), Palimpsest (death), Kettle Rock (blood). Each trains something the Wise Old Man does: jumping and casts, turning beams, fakes and turning safe spots, closing rings and moving cover.
- An island is safe once its boss is dead. All four, with the portals, open the vault. A save from before these bosses (`S.isb` missing) gets its islands back once, unless the final boss was beaten.
- `least` is the shortest time a phase can last. `tests/isle.py <boss> <difficulties> still,plays` checks the balance, `tests/isles.py` the real route and the test buttons.

## Touch and controller
- `input.js` feeds touches and the controller into the same key list as the keyboard. `dev.k` in `core.js` is what is in use now: `keys`, `pad` or `touch`; `kn()` gives the matching button name for hints, `kn0()` the real key.
- `nav()` walks the highlight over every open screen with a controller. A new screen needs a line in `TOP` with its close button.
- Tests: `tests/pad.py new|game|end` (every button reachable), `tests/touch.py phone|small|tablet|upright|pad|keys`.

## Own sounds and the recorder
- `sounds/` is a page of its own next to the game (`/sounds/` on the play link): record, trim, effects, "Put it in the game". `fx.js` is the sound maths, `slots.js` the list of moments, `studio.js` the page. `build_game.py` copies it with the fonts and `sounds.bin.gz`; the page itself is not in index.html.
- In `core.js`: `cue(id)` plays an own sound and says whether there was one, so a moment is written as `cue("dodge")||sfx("tele",.3,2.2)`. `sfx(id)` also looks for an own sound first. A new id needs a line in `sounds/slots.js`.
- Own sounds come from `sounds/pack/pack.json` (for everyone) and then IndexedDB `oss-sounds` (this browser), which wins. An open game reloads them through the BroadcastChannel `oss-sounds`.
- To give a sound pack from the owner to everyone: unzip it, copy `pack.json` and the `.wav` files to `sounds/pack/`, leave `raw/` and `edits` out.
- Test: `python3 tests/sounds.py` (imitated microphone, all effects, a pack, and the game playing the result).

## Semi-elites
- `elite.js`: `director` hands each normal spawn to `EL.make`, which turns a few into semi-elites (2 to 4 alive, 5 to 9 s apart, none during a boss). Four times the health, 1.3 times the damage, a name, a glow and a health bar; four times the experience and coins, and they count as six extra kills towards the next gear.
- `ZONE` says which affixes live where and what they are called there; `AFF` holds colour and explanation. Late in a run a monster can have two. A new affix needs a line in `AFF`, a place in `ZONE` and its effect in `step`, `hit`, `deny`, `take` or `died`.
- Hits that poison, freeze or drain do nothing when the right prayer is on; everything else shows a red circle first. Test: `tests/elite.py`.

## Own music
- `sounds/music.html` is the music maker, the second tab of the recorder. `song.js` is everything without the page (what a song is, instruments, `SONG.render` for the loop, `SONG.start` for a random start), `music.js` the page, `style.css` belongs to both pages.
- Songs are in IndexedDB `oss-music`: `songs`, `takes` (recordings on top) and `play` (what the game plays, one per mood). In the game `Loop` in `music.js` plays them through Web Audio without a seam; `ownMusic()` reads them, again after a message on the channel `oss-sounds`.
- Moods are the keys of `TRACKS` in `game/src/music.js`; `MOODS` in `sounds/music.js` has the same keys.
- To give a song to everyone: take `song.wav` out of the owner's song file, put it in `sounds/pack/` (an mp3 is smaller but leaves a seam) and add `"music": {"drive": {"file": "name.wav"}}` to `pack.json`.
- A recording is shifted by the delay the browser reports plus 20 ms; "Timing" corrects the rest.
- Test: `python3 tests/music.py page` and `python3 tests/music.py game`.
- This version is not in the artifact, so its size check is 17 MiB.
