# -*- coding: utf-8 -*-
"""Slayt içeriği (.html parça) -> tek dosyalık sunum (.html), istenirse PDF ve küçük görüntü.

  python yap.py <icerik.html> <cikti.html> [--pdf] [--canli] [--png 5:2 7:3]

--canli  -> gerçek zamanlı test: animasyon, kaydırıcı, kare hızı.
--png slayt:adim  -> yalnız o slaytı, o adımdaki haliyle <cikti>_s5a2.png olarak alır.
Yerel resimler dosyaya gömülür, \\( ... \\) formülleri MathML'e çevrilir, ardından otomatik kontrol çalışır.
"""
import argparse, base64, html, json, mimetypes, os, pathlib, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

sys.stdout.reconfigure(encoding="utf-8")
BURASI = pathlib.Path(__file__).resolve().parent
TARAYICI = next((p for p in (
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    *(shutil.which(a) or "" for a in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"))) if os.path.exists(p)), None)


def bul(klasor, ad):
    """Dosya önce içeriğin yanında, yoksa skill'in varlik/ klasöründe aranır."""
    y = klasor / ad
    return y if y.is_file() else BURASI.parent / "varlik" / ad


def veri_uri(yol):
    if not yol.is_file():
        sys.exit(f"HATA: resim yok: {yol}")
    tur = mimetypes.guess_type(yol.name)[0] or "application/octet-stream"
    return f"data:{tur};base64," + base64.b64encode(yol.read_bytes()).decode()


def derle(kaynak, cikti):
    ic = kaynak.read_text(encoding="utf-8")
    m = re.search(r'<script[^>]*id="deste"[^>]*>(.*?)</script>', ic, re.S)
    if not m:
        sys.exit("HATA: icerikte <script id=\"deste\"> ayar bloğu yok")
    ayar = json.loads(m.group(1))
    if ayar.get("logo"):
        ayar["logo"] = veri_uri(bul(kaynak.parent, ayar["logo"]))
    govde = ic[:m.start()] + ic[m.end():]
    govde = re.sub(r'(<(?:img|image)\b[^>]*?\b(?:src|href)=")(?!data:|https?:|#)([^"]+)"',
                   lambda k: k.group(1) + veri_uri(kaynak.parent / html.unescape(k.group(2))) + '"', govde)
    if r"\(" in govde:
        try:
            from latex2mathml.converter import convert
        except ImportError:
            sys.exit("HATA: formül için latex2mathml gerekli: pip install latex2mathml")
        govde = re.sub(r"\\\((.+?)\\\)", lambda k: convert(html.unescape(k.group(1))), govde, flags=re.S)
    ayar_js = json.dumps(ayar, ensure_ascii=False).replace("</", "<\\/")
    sayfa = f"""<!doctype html>
<html lang="{ayar.get('dil', 'tr')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(ayar['baslik'])}</title><style>{(BURASI / 'motor.css').read_text(encoding='utf-8')}</style></head>
<body><script type="application/json" id="deste">{ayar_js}</script>
<main id="alan"><div id="sahne">
{{GOVDE}}
</div></main><div id="ilerleme"></div><nav id="cubuk" aria-label="Sunum"></nav></body></html>"""
    motor = "<script>" + (BURASI / "motor.js").read_text(encoding="utf-8") + "</script>\n"
    if ayar.get("model") or "Uc.sahneler" in ic:  # 3B çizici yalnız gerektiğinde gömülür
        ham = ""
        if ayar.get("model"):  # *.bin: int16 konum, int8 normal, parça no
            veri = base64.b64encode(bul(kaynak.parent, ayar["model"]).read_bytes()).decode()
            ham = f'<script type="application/octet-stream" id="model3b">{veri}</script>\n'
        motor = ham + "<script>" + (BURASI / "uc3b.js").read_text(encoding="utf-8") + "</script>\n" + motor
    # slayt betikleri Slayt.kur çağırır; motor önce yüklenmeli ama slaytları görmeli:
    betikler = "\n".join(re.findall(r"<script>.*?</script>", govde, re.S))
    govde = re.sub(r"<script>.*?</script>", "", govde, flags=re.S)
    sayfa = sayfa.replace("{GOVDE}", govde).replace("</body>", motor + betikler + "</body>")
    cikti.parent.mkdir(parents=True, exist_ok=True)
    cikti.write_text(sayfa, encoding="utf-8")


def chrome(*arg):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        return subprocess.run([TARAYICI, "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--no-first-run",
                               f"--user-data-dir={d}", *arg], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90)


def kontrol(cikti):
    dom = chrome("--window-size=1640,1000", "--virtual-time-budget=4000", "--dump-dom", cikti.as_uri() + "?kontrol=1").stdout
    m = re.search(r'<script type="application/json" id="rapor">(.*?)</script>', dom, re.S)
    if not m:
        print("KONTROL ÇALIŞMADI: sayfada JS hatası olabilir")
        return False
    r = json.loads(m.group(1))
    print(f"{r['slayt']} slayt, {r['adim']} adım, {cikti.stat().st_size / 1e6:.1f} MB")
    for h in r["hatalar"]:
        print("JS HATASI:", h)
    for s in r["sorunlar"]:
        print(f"  slayt {s['slayt']} adım {s['adim']}: {s['tur']}: {s['mesaj']}")
    metin = cikti.read_text(encoding="utf-8")
    for im in ("DOĞRULANMALI", "VARSAYIM", "TO VERIFY", "ASSUMPTION"):
        n = len(re.findall(im, metin))
        if n:
            print(f"  bilgi: {im} {n} kez geçiyor")
    iyi = not r["hatalar"] and not r["sorunlar"]
    print("SORUN YOK" if iyi else "DÜZELTİLMELİ")
    return iyi


def main():
    a = argparse.ArgumentParser()
    a.add_argument("icerik"); a.add_argument("cikti")
    a.add_argument("--pdf", action="store_true"); a.add_argument("--canli", action="store_true"); a.add_argument("--png", nargs="*", default=[])
    a = a.parse_args()
    if not TARAYICI:
        sys.exit("HATA: Chrome/Edge bulunamadı")
    cikti = pathlib.Path(a.cikti).resolve()
    derle(pathlib.Path(a.icerik).resolve(), cikti)

    def png(x):
        s, _, ad = x.partition(":")
        hedef = cikti.with_name(f"{cikti.stem}_s{s}a{ad or 0}.png")
        chrome("--window-size=1200,729", "--virtual-time-budget=3500", f"--screenshot={hedef}", f"{cikti.as_uri()}?adim={ad or 0}#{s}")
        return f"PNG: {hedef}" if hedef.exists() else f"PNG ALINAMADI: {x}"

    def pdf():
        hedef = cikti.with_suffix(".pdf")
        chrome("--virtual-time-budget=4000", "--no-pdf-header-footer", f"--print-to-pdf={hedef}", cikti.as_uri() + "?baski=1")
        return f"PDF: {hedef}" if hedef.exists() else "PDF ALINAMADI"

    with ThreadPoolExecutor(3) as h:
        k = h.submit(kontrol, cikti)
        isler = [h.submit(png, x) for x in a.png] + ([h.submit(pdf)] if a.pdf else [])
        iyi = k.result()
        for i in isler:
            print(i.result())
    if a.canli:  # kare hızı doğru ölçülsün diye diğer işlerden sonra
        sys.path.insert(0, str(BURASI))
        from canli import dene
        canli_iyi, m = dene(cikti, TARAYICI)
        print(m)
        iyi = iyi and canli_iyi
    sys.exit(0 if iyi else 1)


if __name__ == "__main__":
    main()
