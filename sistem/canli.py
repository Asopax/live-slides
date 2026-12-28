# -*- coding: utf-8 -*-
"""Gerçek zamanlı test: python canli.py <sunum.html>  (yaklaşık slayt başına 0,8 s)
Bütün adımları ileri/geri gezer, kaydırıcıları uçtan uca oynatır, animasyon ve kare hızını ölçer, küçük resimleri açar."""
import http.server, os, pathlib, subprocess, sys, tempfile, threading, urllib.parse
sys.stdout.reconfigure(encoding="utf-8")

TEST = r"""<script>addEventListener('load',async()=>{const o=[],ok=(a,b)=>o.push((b?'GEÇTİ  ':'KALDI  ')+a),D=()=>Slayt.durum(),bek=m=>new Promise(r=>setTimeout(r,m)),tk=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})),L=[...document.querySelectorAll('#sahne>.slayt')],T=document.createElement('canvas');T.width=160;T.height=90;
const iz=s=>[...s.querySelectorAll('canvas')].filter(c=>!c.closest('.gizli')).map(c=>{const x=T.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,160,90);x.drawImage(c,0,0,160,90);return T.toDataURL()}).join()+[...s.querySelectorAll('svg')].map(e=>e.innerHTML).join();
try{for(let i=0;i<L.length;i++){Slayt.goster(i);while(D().adim<D().son)tk(' ');await bek(150);
 const R=[...L[i].querySelectorAll('input[type=range]')];R.forEach(r=>{const v=r.value;for(const w of[r.min||0,r.max||100,v]){r.value=w;r.dispatchEvent(new Event('input',{bubbles:true}))}});
 const a=iz(L[i]);let n=0,g=1;requestAnimationFrame(function f(){n++;if(g)requestAnimationFrame(f)});await bek(500);g=0;const uc=L[i].querySelector('canvas[data-sahne]');
 ok(`slayt ${i+1}: ${D().son} adım, ${R.length} kaydırıcı, ${n*2} kare/s, ${a!==iz(L[i])?'hareketli':'durağan'}`,n>=12&&D().adim===D().son);
 if(uc)ok(`slayt ${i+1}: 3B sahne dolu`,[...L[i].querySelectorAll('canvas[data-sahne]')].filter(c=>!c.closest('.gizli')).every(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let j=3;j<d.length;j+=404)if(d[j])return true}));}
 let k=0;Slayt.goster(0);while((D().su<L.length-1||D().adim<D().son)&&k++<500)tk('ArrowRight');const u=D().su;let j=0;while((D().su||D().adim)&&j++<500)tk('ArrowLeft');ok('baştan sona '+k+' tuş, geri '+j,u===L.length-1&&!D().su);
 tk('o');ok('küçük resimler',document.querySelectorAll('#kucukler>button').length===L.length);tk('Escape');ok('JS hatası yok '+D().hatalar.join(' ; '),!D().hatalar.length)}catch(e){o.push('KALDI  '+e.message+' '+D().hatalar.join(' ; '))}
fetch('/bitti?'+encodeURIComponent(o.join('\n')))});</script>"""


def dene(yol, tarayici):
    sayfa = pathlib.Path(yol).read_text(encoding="utf-8").replace("</body></html>", TEST + "</body></html>").encode()
    bitti, sonuc = threading.Event(), []

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(s):
            if s.path.startswith("/bitti"):
                sonuc.append(urllib.parse.unquote(s.path[7:])); bitti.set()
            s.send_response(200); s.send_header("Content-Type", "text/html; charset=utf-8"); s.end_headers()
            s.wfile.write(sayfa if s.path == "/" else b"")
        def log_message(*a): pass

    v = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=v.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        c = subprocess.Popen([tarayici, "--headless=new", f"--user-data-dir={d}", "--no-first-run", "--window-size=1640,1000",
                              f"http://127.0.0.1:{v.server_port}/"], stdout=-3, stderr=-3)
        bitti.wait(60); c.terminate(); c.wait()
    v.shutdown()
    m = sonuc[0] if sonuc else "KALDI  test 60 s içinde bitmedi (JS hatası ya da çok uzun deste)"
    return "KALDI" not in m, "CANLI TEST\n" + m


if __name__ == "__main__":
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    from yap import TARAYICI
    iyi, m = dene(sys.argv[1], TARAYICI); print(m); sys.exit(0 if iyi else 1)
