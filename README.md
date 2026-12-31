# Control Room CV

An interactive CV for Robert S. Lois II, Ph.D., presented as the instrument board of a 1960s reactor control room. Each labelled instrument opens a section of the CV as a typewritten file. The board is a lit 3D scene (three.js, vendored) with a flat SVG version as the fallback. Plain static site, no build step.

## Preview

```bash
python3 -m http.server -d . 8080
```

Then open <http://localhost:8080>. Opening `index.html` directly also works, but browsers block module scripts on `file://`, so you get the flat SVG board rather than the 3D one.

## Editing the content

All CV text is in `js/cv-data.js`. The files, the publication counter on the recorder and the filters update on reload.

| Instrument | Section | Key in `cv-data.js` |
|---|---|---|
| Nameplate and clock (card holder on the fallback board) | About me | `name`, `title`, `links`, `interests` |
| Oscilloscope | Research experience | `research` |
| Plant service gauge | Industry experience | `industry` |
| Qualification lamps | Education | `education` |
| Strip-chart recorder | Publications | `publications` |
| Annunciator windows | Awards & activities | `awards` |
| Public address unit | Presentations | `presentations` |
| Panel safe | Software & patents | `software` |

The legends on the annunciator windows and the gauge reading are under `board` in the same file.

## Files

- `index.html`: page shell, SVG gradients and filters
- `js/scene3d.js`: builds and animates the 3D control room: the board, side wings, benchboard, desk and room, with their wear painted in code
- `assets/hero.glb`, `assets/hero_bake.jpg`: the telephone, cup and scram button, modelled and shaded in Blender. Rebuild them with `blender --background --python tools/build_hero.py` (Blender 5.2). Until they load, and on phones, simpler stand-ins built in code are shown
- `js/vendor/GLTFLoader.js`, `js/vendor/BufferGeometryUtils.js`: three.js r170 model loader (MIT)
- `js/post.js`: the film look for the 3D board (bloom, depth of field, haze, colour grade, grain)
- `js/scene.js`: the flat SVG board, used when WebGL or module scripts are unavailable
- `js/vendor/three.module.min.js`: three.js r170 (MIT)
- `js/main.js`: files (dialog), hotspots, lighting, clock, scram and desk behaviour
- `js/audio.js`: synthesised sound, off by default
- `css/style.css`: styling and animation

## Things that respond

Panel lighting switch, lamp test switch, the guarded scram button (press twice), telephone, log book, coffee. The benchboard control switches also click over. In the 3D board the view opens wide on the room and moves in, the camera follows the pointer, and each instrument reacts when hovered. Phones, tablets and slow machines get a lighter version of the picture. Visitors who ask for reduced motion get a still board. The clock shows the visitor's local time. A link such as `index.html#publications` opens a file directly.

## Deploying

Any static host works. For GitHub Pages: push this folder to a repository, then enable Pages for the branch root under Settings → Pages.
