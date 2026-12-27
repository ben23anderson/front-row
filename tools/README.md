# Making the art

`build.py` makes everything in `art/` except the button pictures. It needs Python 3 with `bpy` (Blender 5.1 or later as a Python module), `numpy` and `opencv-python-headless`, plus a copy of [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). From inside the Rocketbox folder:

`python3 /path/to/front-row/tools/build.py /path/to/front-row/art`

It takes about 5 minutes. Then draw the button pictures with `python3 tools/thumbs.py .`, which needs Playwright.

| To add or change | Look in |
| --- | --- |
| A ready-made garment | `GARMENTS` in `garments.py`, then its list in `js/data.js` |
| A dress or skirt shape | `SEWN` in `build.py`, `dress()` in `model.py` |
| A model | `HEADS` in `build.py`, then `MODELS` in `js/data.js` |
| A walk or movement | `CLIPS` in `build.py`, then `js/poses.js` |
| The doll proportions | `doll()` in `build.py` |
| Color, pattern, hair, jewelry, poses, stages | Only the `js/` files. No build needed, just new button pictures |
| three.js parts | `three_parts.js`, bundled with esbuild into one `THREE` global |
