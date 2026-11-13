# Control Room CV

An interactive CV for Robert S. Lois II, Ph.D., presented as the instrument board of a 1960s reactor control room. Each labelled instrument opens a section of the CV as a typewritten file. Plain static site, no build step.

## Preview

```bash
python3 -m http.server -d . 8080
```

Then open <http://localhost:8080>. Opening `index.html` directly also works.

## Editing the content

All CV text is in `js/cv-data.js`. The files, the publication counter on the recorder and the filters update on reload.

| Instrument | Section | Key in `cv-data.js` |
|---|---|---|
| Operator card holder | About me | `name`, `title`, `links`, `interests` |
| Oscilloscope | Research experience | `research` |
| Plant service gauge | Industry experience | `industry` |
| Qualification lamps | Education | `education` |
| Strip-chart recorder | Publications | `publications` |
| Annunciator windows | Awards & activities | `awards` |
| Public address unit | Presentations | `presentations` |
| Panel safe | Software & patents | `software` |

The legends on the annunciator windows and the gauge reading are set in `js/scene.js`.

## Files

- `index.html`: page shell, SVG gradients and filters
- `js/scene.js`: draws the board and desk
- `js/main.js`: files (dialog), hotspots, lighting, clock, scram and desk behaviour
- `js/audio.js`: synthesised sound, off by default
- `css/style.css`: styling and animation

## Things that respond

Panel lighting switch, lamp test switch, the guarded scram button (press twice), telephone, log book, coffee. The clock shows the visitor's local time. A link such as `index.html#publications` opens a file directly.

## Deploying

Any static host works. For GitHub Pages: push this folder to a repository, then enable Pages for the branch root under Settings → Pages.
