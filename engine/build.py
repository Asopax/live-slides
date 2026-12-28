# -*- coding: utf-8 -*-
"""Slide content (.html fragment) -> single-file deck (.html), optionally a PDF and small screenshots.

  python build.py <content.html> <output.html> [--pdf] [--live] [--png 5:2 7:3]

--live            real-time test: animation, sliders, frame rate.
--png slide:step  saves only that slide, at that step, as <output>_s5a2.png.
Local images are embedded, \\( ... \\) formulas become MathML, then the automatic check runs.
"""
import argparse, base64, html, json, mimetypes, os, pathlib, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

sys.stdout.reconfigure(encoding="utf-8")
HERE = pathlib.Path(__file__).resolve().parent
BROWSER = next((p for p in (
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    *(shutil.which(a) or "" for a in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge")))
    if os.path.exists(p)), None)


def find(folder, name):
    """Looks next to the content file first, then in the skill's assets/ folder."""
    p = folder / name
    return p if p.is_file() else HERE.parent / "assets" / name


def data_uri(path):
    if not path.is_file():
        sys.exit(f"ERROR: file not found: {path}")
    kind = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{kind};base64," + base64.b64encode(path.read_bytes()).decode()


def read(name):
    return (HERE / name).read_text(encoding="utf-8")


def build(source, output):
    content = source.read_text(encoding="utf-8")
    m = re.search(r'<script[^>]*id="deck"[^>]*>(.*?)</script>', content, re.S)
    if not m:
        sys.exit('ERROR: the content has no <script id="deck"> settings block')
    config = json.loads(m.group(1))
    if config.get("logo"):
        config["logo"] = data_uri(find(source.parent, config["logo"]))
    body = content[:m.start()] + content[m.end():]
    body = re.sub(r'(<(?:img|image)\b[^>]*?\b(?:src|href)=")(?!data:|https?:|#)([^"]+)"',
                  lambda k: k.group(1) + data_uri(source.parent / html.unescape(k.group(2))) + '"', body)
    if r"\(" in body:
        try:
            from latex2mathml.converter import convert
        except ImportError:
            sys.exit("ERROR: formulas need latex2mathml: pip install latex2mathml")
        body = re.sub(r"\\\((.+?)\\\)", lambda k: convert(html.unescape(k.group(1))), body, flags=re.S)
    config_js = json.dumps(config, ensure_ascii=False).replace("</", "<\\/")
    page = f"""<!doctype html>
<html lang="{config.get('lang', 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(config['title'])}</title><style>{read('engine.css')}</style></head>
<body><script type="application/json" id="deck">{config_js}</script>
<main id="stage"><div id="scene">
{{BODY}}
</div></main><div id="progress"></div><nav id="bar" aria-label="Presentation"></nav></body></html>"""
    engine = "<script>" + read("engine.js") + "</script>\n"
    if config.get("model") or "Scene3D.scenes" in content:  # the 3D renderer is embedded only when needed
        raw = ""
        if config.get("model"):  # *.bin: int16 position, int8 normal, part number
            data = base64.b64encode(find(source.parent, config["model"]).read_bytes()).decode()
            raw = f'<script type="application/octet-stream" id="model3d">{data}</script>\n'
        engine = raw + "<script>" + read("scene3d.js") + "</script>\n" + engine
    # slide scripts call Deck.setup, so they must come after the engine
    scripts = "\n".join(re.findall(r"<script>.*?</script>", body, re.S))
    body = re.sub(r"<script>.*?</script>", "", body, flags=re.S)
    page = page.replace("{BODY}", body).replace("</body>", engine + scripts + "</body>")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding="utf-8")


def chrome(*args):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        return subprocess.run([BROWSER, "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--no-first-run",
                               f"--user-data-dir={d}", *args], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90)


def check(output):
    dom = chrome("--window-size=1640,1000", "--virtual-time-budget=4000", "--dump-dom", output.as_uri() + "?check=1").stdout
    m = re.search(r'<script type="application/json" id="report">(.*?)</script>', dom, re.S)
    if not m:
        print("CHECK DID NOT RUN: the page probably has a JavaScript error")
        return False
    r = json.loads(m.group(1))
    print(f"{r['slide']} slides, {r['step']} steps, {output.stat().st_size / 1e6:.1f} MB")
    for e in r["errors"]:
        print("JS ERROR:", e)
    for s in r["issues"]:
        print(f"  slide {s['slide']} step {s['step']}: {s['kind']}: {s['message']}")
    text = output.read_text(encoding="utf-8")
    for mark in ("TO VERIFY", "ASSUMPTION", "DOĞRULANMALI", "VARSAYIM"):
        n = len(re.findall(mark, text))
        if n:
            print(f"  note: {mark} appears {n} times")
    good = not r["errors"] and not r["issues"]
    print("NO ISSUES" if good else "NEEDS FIXING")
    return good


def main():
    a = argparse.ArgumentParser()
    a.add_argument("content"); a.add_argument("output")
    a.add_argument("--pdf", action="store_true"); a.add_argument("--live", action="store_true"); a.add_argument("--png", nargs="*", default=[])
    a = a.parse_args()
    if not BROWSER:
        sys.exit("ERROR: Chrome or Edge not found")
    output = pathlib.Path(a.output).resolve()
    build(pathlib.Path(a.content).resolve(), output)

    def png(x):
        s, _, step = x.partition(":")
        target = output.with_name(f"{output.stem}_s{s}a{step or 0}.png")
        chrome("--window-size=1200,729", "--virtual-time-budget=3500", f"--screenshot={target}", f"{output.as_uri()}?step={step or 0}#{s}")
        return f"PNG: {target}" if target.exists() else f"PNG FAILED: {x}"

    def pdf():
        target = output.with_suffix(".pdf")
        chrome("--virtual-time-budget=4000", "--no-pdf-header-footer", f"--print-to-pdf={target}", output.as_uri() + "?print=1")
        return f"PDF: {target}" if target.exists() else "PDF FAILED"

    with ThreadPoolExecutor(3) as pool:
        k = pool.submit(check, output)
        jobs = [pool.submit(png, x) for x in a.png] + ([pool.submit(pdf)] if a.pdf else [])
        good = k.result()
        for j in jobs:
            print(j.result())
    if a.live:  # after the other jobs, so the frame rate is measured fairly
        sys.path.insert(0, str(HERE))
        from live_test import run
        live_good, m = run(output, BROWSER)
        print(m)
        good = good and live_good
    sys.exit(0 if good else 1)


if __name__ == "__main__":
    main()
