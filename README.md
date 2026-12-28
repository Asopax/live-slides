# live-slides

A slide skill for [Claude Code](https://claude.com/claude-code). Ask for a deck in your own language and you get one that opens step by step, with animation, live charts, sliders and 3D scenes. The output is a single HTML file that runs offline in a browser, plus a PDF.

![3D cover slide with an aircraft over mountains](media/cover.gif)

**3D scenes you control with sliders**

![Aileron, elevator and rudder moving on a 3D aircraft](media/surfaces.gif)

**One idea per key press**

![An aircraft predicts a crash and recovers](media/collision.gif)

**Charts that recalculate while you present**

![PID controller tuned with sliders](media/pid.gif)

**Your own drawing code.** A slide can carry its own canvas script. This tank with a turning turret was made that way.

![Tank with a turning turret](media/tank.gif)

<details>
<summary>More examples</summary>

![Forces and turn radius in a banked turn](media/turn.gif)

![Load factor and stall speed against bank angle](media/stall.gif)

![Rotating globe with an orbit](media/globe.gif)

</details>

The files for the cover, control surface and stall slides are in [examples/](examples/). The other GIFs come from decks made with this skill and are shown only; their files are not in this repo.

## Install

You need Claude Code, Python 3.10 or newer, and Chrome or Edge.

Windows (PowerShell):

```powershell
git clone https://github.com/Asopax/live-slides "$HOME\.claude\skills\live-slides"
pip install latex2mathml
```

macOS / Linux:

```bash
git clone https://github.com/Asopax/live-slides ~/.claude/skills/live-slides
pip install latex2mathml
```

Restart Claude Code. `latex2mathml` is only needed for slides with formulas.

Tested on Windows 11. Browser paths for macOS and Linux are included but untested. The fonts were chosen for Windows, so the look may differ slightly there.

## Use

```
/live-slides Explain Bernoulli's equation in 6 slides, source: lecture.pdf
```

Or build an example yourself from the repo folder:

```
python engine/build.py examples/flight3d.html demo.html --pdf --live
```

The builder checks every deck for overflowing text, overlapping labels, empty steps and JavaScript errors. `--live` plays the whole deck in a real browser and measures the frame rate.

Slides can be in any language. The presentation buttons come in English and Turkish (`"lang":"tr"`).

| Key | Action | Key | Action |
|---|---|---|---|
| → or space | next | P | presenter view |
| ← | back | F | full screen |
| R | replay slide | L | laser pointer |
| O | overview | M | pause animation |
| N | notes | | |

## Limits

- No `.pptx` output.
- The aircraft is a generic model, not a real one. The model format is described at the top of [assets/make_aircraft.py](assets/make_aircraft.py).
- Check the numbers and sources yourself before you present.

## License

[MIT](LICENSE)
