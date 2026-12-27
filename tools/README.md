# Adding a model or a dress

These scripts make the pictures in `art/`. They need Python 3 with `bpy` (Blender 5.1 or later as a Python module), `numpy`, `opencv-python-headless` and `pillow`, plus a copy of [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox).

1. Run the scripts from inside the Rocketbox folder:
   `RENDERS=/path/to/renders python3 /path/to/front-row/tools/shoot.py head mei`
   or `... shoot.py body slip`. Add `test` at the end for one frame and a close-up instead of the whole walk.
2. Pack the renders for the game. This also prints each model's `skin` numbers:
   `python3 tools/pack.py /path/to/renders art`
3. Add the new model or dress to `js/data.js`.

Bodies and heads are separate, so a new dress fits every model and a new model can wear every dress.

| To add or change | Look in |
| --- | --- |
| A model: face, skin, hair and eye color | `MODELS` in `shoot.py`, then `MODELS` in `js/data.js` |
| Ready-made clothes from the library | `OUTFITS` and `zones()` in `outfits.py`, `DRESSES` in `js/data.js` |
| A dress | The shapes in `dress()` in `model.py`, `LENGTH` and `ROUGH` in `shoot.py`, `DRESSES` in `js/data.js` |
| How illustrated the faces look: eye size, lashes, skin | `style.py` |
| A print | `prints()` in `shoot.py`, then the map format in `pack.py` and `js/models.js` |

On two processor cores an outfit takes 5 to 8 minutes and a model about 5.
