---
name: live-slides
description: Builds live, step-by-step animated slide decks with 3D scenes, sliders and recalculating charts, as one offline HTML file plus a PDF. Use when the user asks for slides, a deck, a presentation, a lecture, or a talk, in any language. Not for .pptx output.
---

# live-slides

The engine is ready. Do not rewrite it; write only the content file. Write the slides in the user's language.
`<skill>` below is the folder that contains this file.

## Workflow

1. **Read the source and list its claims.** Every slide answers one question. Every number and formula needs a known source. Never invent data:
   write `TO VERIFY` where you are not sure and `ASSUMPTION` where you assume something. The builder counts both.
2. **Write the content** as `<name>.html` in the project's output folder. Start from `<skill>/examples/template.html` for charts and sliders,
   and from `<skill>/examples/flight3d.html` for 3D scenes.
3. **Build** (the check runs automatically):
   ```
   python "<skill>/engine/build.py" "<content.html>" "<output.html>" --pdf --live
   ```
4. Fix problems until it prints `NO ISSUES` and every live test line says `PASS`. The exit code must be 0.
5. **Look at it once:** `--png 3:2 5:1` (slide:step). Combine the images into one small contact sheet, then delete the PNGs.
6. Give the user the paths of the HTML and the PDF, and list anything still marked `TO VERIFY`.

## Content rules

- The title is a question. Use at most two idea boxes (three only when the topic really has three parts); the boxes state the answer. A box has the same `data-step` as the part of the figure it explains.
- Keep slide text short. Details, questions for the audience and likely objections go in `<aside class="notes">`, step by step.
- If the subject moves, show it moving: slider, live chart, 3D scene. No animation for decoration.
- Say on the slide or in the notes when something is schematic, enlarged or only representative.
- Every content slide has `<aside class="sources" data-short="...">`. End the deck with a references slide.

## Content file

Starts with `<script type="application/json" id="deck">`: `title, header, lang? ("en" default | "tr"), theme ("navy" | "charcoal"), logo?, model?, sections:[{name,short,description,scene?}]`.
`lang` sets the language of the buttons. For another language, keep `"en"` or add its strings to `engine/engine.js`.
`logo` and `model` are looked up next to the content file first, then in `<skill>/assets/`. Local images are embedded. `\( \)` formulas become MathML (in HTML only; use plain text inside SVG).

`<section class="slide" id data-section="1" data-type data-title>`. Types: `question` (default), `full` (no idea boxes), `side` (boxes on the left), `cover`, `contents`, `references`.
Layout: `.ideas > .idea.a/.b/.c` (three boxes: `.ideas.three`), then `.figure` at 1440×540 (`full`: 1440×682). Inside the figure: `canvas` first, then `svg viewBox="0 0 1440 540"`, then `label.slider`.

| Attribute | Effect |
|---|---|
| `data-step="n"` / `data-out="n"` | appears / disappears at step n |
| `data-dim="n"` | fades back at step n |
| `data-arrow="17"` | arrowhead at the end of a path |
| `data-count="0.55" data-decimals data-prefix data-suffix` | number that counts up |
| `data-tostep="n"`, `data-goto="i"` | click to go to a step / slide (slides count from 0) |

SVG text: `t-title`, `t-small`, `t-big` (large number), `t-mid` (centred), `t-end` (right-aligned), `t-white`, `t-accent`, `t-blue`, `t-second`; `halo` keeps text readable over 3D.
Shapes: `box fill fill-accent fill-blue soft soft-accent glass dark`. Lines: `line` + `accent blue second muted thin dashed`, `axis`, `grid`. Smallest text: 17 px.
Entrance animation: `draw appear stagger grow-x grow-y`, delay with `style="--g:.3s"`. Continuous: `flow` (moving dashes), `pulse`.

Script: `Deck.setup('slide-id', s => ({reset(){}, step(n, instant){}, frame(t, dt){}}))`. When `instant` is true, show the final state at once (the PDF and going back use this).
Use only plain `<script>` tags in slides, with no external libraries.

## 3D scenes

`<canvas data-scene="name" data-step="1" style="left;top;width;height">` and
`Scene3D.scenes.name = (t, step, canvas) => ({...})`. Axes: X forward, Y left, Z up, metres. Angles in degrees: `attitude:[yaw right +, pitch nose up +, bank right +]`.

- `camera: S3.cam([eye],[target],fov)`, `sky:1`, `terrain:{z,offset:[t*8,0],ridge:[y0,y1,height],scale,fog}`, `grid:{z,r}`, `floor:{z,area,color,alpha,spacing}`, `shadow:z`
- `aircraft:[{position,attitude,scale,aileron,elevator,rudder,highlight:1,wire:true,light,alpha}]` needs `"model":"aircraft.bin"`. `wire` draws a wireframe.
  Surface signs: `aileron` + rolls right, `elevator` − raises the nose, `rudder` + yaws right.
- `ribbon:[{n:[[x,y,z],...],color,width,dash,duty,offset,fade,alpha,top:true}]`: trails, trajectories, streamlines
- `after: c => Scene3D.project(c,[x,y,z])` converts a 3D point to canvas pixels, so an SVG label can follow it
- Scenes without an aircraft (`terrain`, `sky`, `ribbon`, `grid`) do not need a model.
- `aircraft.bin` is a generic aircraft. If you use it for a real one, say that the model is only representative. The format for your own model is at the top of `assets/make_aircraft.py`.

Pitfalls: `-(x)**2` is a syntax error in JS, write `-((x)**2)`. Do not put bare labels over bright terrain; use a `dark` or `glass` box.

## Keys

→/space next, ← back, R replay, O overview, N notes, P presenter view, F full screen, L laser, M pause animation.
The engine ignores the operating system's "reduce motion" setting on purpose; M stops the motion.

## If the user needs PowerPoint

This system does not produce .pptx. If the deliverable must be .pptx, tell the user and prepare that file separately.
