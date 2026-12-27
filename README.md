# Front Row

A fashion show game you play in the browser. A client sends you an invitation with a theme. You choose who walks, design the dresses, do the makeup, build the runway and pick the music. Then the lights go down and you watch your show.

Play: https://ben23anderson.github.io/front-row/

**The story:** you are the one behind the curtain, and every show ends with the room on its feet.
**What pulls you forward:** the live show, with every model stepping on the beat of the music you chose.

## What's in it

- 12 themed invitations, from a garden party to a palace ball, plus an open studio with no brief
- 14 models, softly illustrated, with recorded movement. Up to five walk in a show
- 12 outfits: dresses, jackets, suits, knits, skirts and shorts, in 20 colors and 6 fabrics and prints. Bottoms take their own color
- 9 makeup looks you can change part by part
- 12 backdrops, 9 floors, 4 runway shapes, lights and effects
- 10 original tracks played live by the browser, with speed and band controls
- 3 ways for the models to come out
- Reviews from four critics and a lookbook picture to save

## Run it locally

The game reads its pictures pixel by pixel, which browsers only allow from a web address. In this folder run `python3 -m http.server`, then open http://localhost:8000. There is no build step. Progress is saved in your browser.

## Layout

| Place | What it does |
| --- | --- |
| `index.html`, `style.css` | The page and its look |
| `js/data.js` | Models, dresses, makeup, sets and themes. Start here to add something |
| `js/models.js` | Loads the pictures, dyes the dresses, matches the skin, paints the makeup and joins head to body |
| `js/stage.js` | Draws the runway, backdrops, lights, crowd and effects |
| `js/music.js` | The tracks and the band that plays them |
| `js/score.js` | How the critics judge a show |
| `js/show.js` | Runs the live show and makes the lookbook |
| `js/ui.js` | Screens, choices and saving |
| `js/draw.js` | Small drawing helpers |
| `art/` | The rendered pictures, with their license |
| `tools/` | How the pictures are made |
| `fonts/` | Yesteryear and Figtree, both under the SIL Open Font License |
