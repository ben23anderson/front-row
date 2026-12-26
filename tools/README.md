# Adding a model or a dress

These scripts make the pictures in `art/`. They need Python 3 with `bpy` (Blender 5.1 or later as a Python module), `numpy` and `pillow`, plus a copy of [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox).

1. Run the scripts from inside the Rocketbox folder:
   `RENDERS=/path/to/renders python3 /path/to/front-row/tools/shoot.py mei slip`
   Add `test` at the end for one frame and a close-up instead of the whole walk.
2. Pack the renders for the game:
   `python3 tools/pack.py /path/to/renders art`
3. Add the new model or dress to `js/data.js`.

| To add | Change |
| --- | --- |
| A model | `MODELS` in `shoot.py` (a Rocketbox face and a walk), `MODELS` in `js/data.js`, `FACES` in `js/ui.js` |
| A dress | The shapes in `dress()` in `model.py`, `LENGTH` and `ROUGH` in `shoot.py`, `DRESSES` in `js/data.js` |
| A print | `prints()` in `shoot.py`, then the map format in `pack.py` and `js/models.js` |

A full pairing took about 8 minutes on two processor cores.
