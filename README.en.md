[Türkçe](README.md) · **English**

# slayt-yap

A slide skill for Claude Code ("slayt yap" is Turkish for "make slides"). Ask for a deck and you get one that opens step by step, with animation, live charts, sliders and 3D scenes. The output is a single HTML file that runs offline in a browser, plus a PDF.

![3D cover slide](gorsel/kapak.gif)

**3D scenes with sliders**

![Control surfaces](gorsel/yuzey.gif)

**One idea per key press**

![Ground collision warning](gorsel/gcas.gif)

**Charts that recalculate while you present**

![PID](gorsel/pid.gif)

**Your own drawing code.** A slide can carry its own canvas script. This tank with a turning turret was made that way.

![Tank with a turning turret](gorsel/tank.gif)

More GIFs are in the [Turkish README](README.md). They come from decks made with this skill. The sources for the two aircraft slides above are in [ornek/](ornek/); the other decks are shown only, and their files are not in this repo.

## Install

You need [Claude Code](https://claude.com/claude-code), Python 3.10 or newer, and Chrome or Edge.

Windows (PowerShell):

```powershell
git clone https://github.com/Asopax/slayt-yap "$HOME\.claude\skills\slayt-yap"
pip install latex2mathml
```

macOS / Linux:

```bash
git clone https://github.com/Asopax/slayt-yap ~/.claude/skills/slayt-yap
pip install latex2mathml
```

Restart Claude Code. `latex2mathml` is only needed for slides with formulas.

Tested on Windows 11. Browser paths for macOS and Linux are included but untested, and the fonts were chosen for Windows, so the look may differ slightly there.

## Use

```
/slayt-yap Explain Bernoulli's equation in 6 slides, in English, source: lecture.pdf
```

Or build the example yourself:

```
python sistem/yap.py ornek/ucus3b.html demo.html --pdf --canli
```

The builder checks every deck for overflowing text, overlapping labels, empty steps and JavaScript errors. `--canli` plays the whole deck in a real browser and measures the frame rate.

The skill instructions, code comments and checker messages are in Turkish. Claude reads them without trouble and writes the slides in your language. Set `"dil":"en"` in the deck settings for English buttons.

Keys: → or space next, ← back, R replay, O overview, N notes, P presenter view, F full screen, L laser, M pause animation.

## Limits

- No `.pptx` output.
- The aircraft is a generic model, not a real one. The model format is described at the top of [varlik/ornek_ucak.py](varlik/ornek_ucak.py).
- Check the numbers and sources yourself before you present.

## License

[MIT](LICENSE)
