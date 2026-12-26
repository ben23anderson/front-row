# Front Row

A 2D fashion show game you play in the browser. A client sends you an invitation with a theme. You cast the models, design the clothes, do the hair and makeup, build the runway, pick the music and choose how everyone walks. Then the lights go down and you watch your show.

Play: https://ben23anderson.github.io/front-row/

**The story:** you are the one behind the curtain, and every show ends with the room on its feet.
**What pulls you forward:** the live show, with every model stepping on the beat of the music you chose.

## What's in it

- 12 themed invitations, from a garden party to a palace ball, plus an open studio with no brief
- 10 models
- A beauty step with 16 hairstyles, 13 hair colors, dip-dyed ends and 10 makeup looks you can change part by part
- 29 pieces of clothing and 17 accessories, in 20 colors and 12 fabrics
- 12 backdrops, 9 floors, 4 runway shapes, lights and effects
- 10 original tracks played live by the browser, with speed and band controls
- 6 walks, 6 poses and 3 ways to come out
- Reviews from four critics and a lookbook picture to save

## Run it locally

Open `index.html` in a browser. There is no build step and nothing to install. Progress is saved in your browser.

## Layout

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page and its look |
| `js/data.js` | Models, clothes, sets, walks and themes. Start here to add something |
| `js/figure.js` | Draws a model, the clothes and the poses |
| `js/stage.js` | Draws the runway, backdrops, lights, crowd and effects |
| `js/music.js` | The tracks and the band that plays them |
| `js/score.js` | How the critics judge a show |
| `js/show.js` | Runs the live show and makes the lookbook |
| `js/ui.js` | Screens, choices and saving |
| `fonts/` | Yesteryear and Figtree, both under the SIL Open Font License |
