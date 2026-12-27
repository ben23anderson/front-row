# Front Row

A 3D fashion show game you play in the browser. A client sends you an invitation with a theme. You put the outfits together, cast the models, do their hair, shoes and makeup, choose their poses and build the stage. Then the lights go down, and you are the photographer.

Play: https://ben23anderson.github.io/front-row/

**The story:** you are the one behind the curtain, and every show ends with the room on its feet.
**What pulls you forward:** the live show, where the best picture is the one you catch at the right moment.

## How a show goes

1. **Looks.** Dress up to five mannequins: dresses, tops, bottoms, jackets, jewelry and accessories, each in its own color, fabric and pattern
2. **Models.** 14 to choose from
3. **Hair.** 13 styles in 16 colors
4. **Shoes.** Heels to high-tops
5. **Makeup.** 9 finished looks you can change part by part
6. **Poses.** A walk, and one of 16 poses for each of four stops on the runway
7. **Stage.** Runway shape, backdrop, floor, props, lights, effects and music
8. **The show.** Six photos. The frame turns gold when a pose is at its best
9. **The reviews.** Four critics, a magazine spread to save, and the next invitation

There are 12 invitations, and an open studio with no brief.

## Run it locally

In this folder run `python3 -m http.server`, then open http://localhost:8000. There is no build step. Progress is saved in your browser.

## Layout

| Place | What it does |
| --- | --- |
| `index.html`, `style.css` | The page and its look |
| `js/data.js` | Clothes, colors, models, makeup, stage parts and themes. Start here to add something |
| `js/doll.js` | Loads the models, dresses them and moves them |
| `js/face.js`, `js/hair.js` | Paints faces and shapes hair |
| `js/wardrobe.js` | Dyes and prints the cloth, and makes the jewelry and accessories |
| `js/poses.js` | The walks and poses, and when each pose looks its best |
| `js/stage.js` | The studio, runways, backdrops, props, lights and crowd |
| `js/world.js` | The camera and the 3D view |
| `js/show.js` | Runs the live show and takes the photos |
| `js/score.js` | How the critics judge a show |
| `js/music.js` | The tracks and the band that plays them |
| `js/ui.js` | Screens, choices and saving |
| `js/thumbs.js`, `art/thumbs.webp` | The button pictures. `tools/thumbs.py` draws them |
| `js/three.min.js` | three.js r160, only the parts the game uses (MIT) |
| `art/` | The models, clothes and movement, with their license |
| `tools/` | How the art is made |
| `fonts/` | Yesteryear and Figtree, both under the SIL Open Font License |
