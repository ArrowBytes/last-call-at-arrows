# Last Call at Arrow's

**[Play it here: last-call-at-arrows.pages.dev](https://last-call-at-arrows.pages.dev)**

A small boat, a glowing ocean, and nowhere to be. It runs in your browser, on a computer or a phone.

![The boat at night, among giant mushrooms, planets and jellyfish](share.jpg)

You're the last one in at Arrow's Bar. The bartender pours you something, walks you down to the canal under the bar, and sends you off in a boat. After the tunnel, it's all ocean.

There's no score, no timer and no way to lose. I made it for the end of the night, when you want something nice to look at and mess around with.

> **Bright, moving lights.** If those bother you, turn on Gentle mode on the title screen. It's slower and softer.

| | |
|---|---|
| ![The bartender at Arrow's Bar](docs/bar.jpg) | ![Flying through a hoop with the wings open](docs/wings.jpg) |
| ![A fox riding along on a green night](docs/night.jpg) | ![Sailing past the moon, crystals and small planets under a purple sky](docs/moon.jpg) |

## What you can do

- Hit ramps, flip, open the wings and glide through hoops
- Dive and sail around under the water
- Change the time of day, the weather and the whole colour of the world
- Pick a boat, a sail, a horn, and somebody to ride along with you
- Click things. Most of them do something.
- Turn on Auto drift or Zone out and just watch
- Take photos, draw your own constellation, or write something on a lantern and let it go
- Play your own Spotify playlist, with the waves still going underneath
- Set a sleep timer and let it fade out

There's more out there. I'm not going to list it.

## Controls

On a phone, drag to steer and tap anything. Game controllers are supported too.

| Key | |
|---|---|
| `W` `A` `S` `D` or arrows | Sail |
| `Shift` | Go faster |
| Mouse drag | Look around |
| `Space` | Release a lantern, or flip in the air |
| `E` | Wings |
| `V` | Dive |
| `G` | Keep sailing, so you only steer |
| `F` | Auto drift |
| `T` or `1` to `4` | Time of day |
| `R` | Rain |
| `Q` | Horn |
| `L` / `C` | Change the look / the boat |
| `O` / `P` | Zone out / take a photo |
| `B` | Back to the bar |
| `M` / `H` | Mute / hide the buttons |

If it runs slowly, set Graphics to Low or Medium in Settings.

## Run it yourself

There's nothing to install or build. It only needs a local web server, because browsers won't load modules from a double-clicked file.

```bash
git clone https://github.com/ArrowBytes/last-call-at-arrows.git
cd last-call-at-arrows
python3 -m http.server 8000
```

Then open http://localhost:8000. You need to be online, since Three.js and the fonts load from a CDN.

To host your own copy, run the line below and upload the `site` folder to Cloudflare Pages. The address is there so the preview picture works when someone shares the link.

```bash
sh build.sh https://your-address
```

## How it's made

Plain JavaScript modules and [Three.js](https://threejs.org). No framework and no bundler. There are no model, texture or sound files either: the boat, the rocks, the water, the bartender and the music are all generated in code when the game loads.

| File | |
|---|---|
| `js/main.js` | The main loop, controls and camera |
| `js/story.js`, `bar.js`, `bartender.js` | The opening |
| `js/world.js`, `lands.js`, `rock.js`, `flora.js` | The endless ocean and what grows in it |
| `js/wonders.js`, `life.js` | Landmarks, creatures and surprises (spoilers) |
| `js/boat.js`, `flight.js`, `sailor.js`, `pets.js` | You, your boat and your company |
| `js/shaders.js`, `night.js`, `post.js` | Water, sky, light and glow |
| `js/audio.js` | Music and every sound |
| `js/chill.js`, `ui.js` | Photos, stars, sleep timer and menus |

## Privacy

No account, no ads, no tracking. Your settings stay in your browser, and lantern messages are never saved or sent. The library and fonts come from jsDelivr and Google Fonts, and the Spotify player only loads if you paste a link.
