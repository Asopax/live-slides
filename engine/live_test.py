# -*- coding: utf-8 -*-
"""Real-time test: python live_test.py <deck.html>  (about 0.8 s per slide)
Walks every step forward and back, sweeps the sliders end to end, measures animation and frame rate, opens the overview."""
import http.server, pathlib, subprocess, sys, tempfile, threading, urllib.parse
sys.stdout.reconfigure(encoding="utf-8")

TEST = r"""<script>addEventListener('load',async()=>{const o=[],ok=(a,b)=>o.push((b?'PASS  ':'FAIL  ')+a),D=()=>Deck.state(),wait=m=>new Promise(r=>setTimeout(r,m)),key=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})),L=[...document.querySelectorAll('#scene>.slide')],T=document.createElement('canvas');T.width=160;T.height=90;
const snap=s=>[...s.querySelectorAll('canvas')].filter(c=>!c.closest('.hidden')).map(c=>{const x=T.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,160,90);x.drawImage(c,0,0,160,90);return T.toDataURL()}).join()+[...s.querySelectorAll('svg')].map(e=>e.innerHTML).join();
try{for(let i=0;i<L.length;i++){Deck.show(i);while(D().step<D().last)key(' ');await wait(150);
 const R=[...L[i].querySelectorAll('input[type=range]')];R.forEach(r=>{const v=r.value;for(const w of[r.min||0,r.max||100,v]){r.value=w;r.dispatchEvent(new Event('input',{bubbles:true}))}});
 const a=snap(L[i]);let n=0,g=1;requestAnimationFrame(function f(){n++;if(g)requestAnimationFrame(f)});await wait(500);g=0;
 ok(`slide ${i+1}: ${D().last} steps, ${R.length} sliders, ${n*2} fps, ${a!==snap(L[i])?'moving':'still'}`,n>=12&&D().step===D().last);
 if(L[i].querySelector('canvas[data-scene]'))ok(`slide ${i+1}: 3D scene is drawn`,[...L[i].querySelectorAll('canvas[data-scene]')].filter(c=>!c.closest('.hidden')).every(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let j=3;j<d.length;j+=404)if(d[j])return true}));}
 let k=0;Deck.show(0);while((D().current<L.length-1||D().step<D().last)&&k++<500)key('ArrowRight');const u=D().current;let j=0;while((D().current||D().step)&&j++<500)key('ArrowLeft');ok('start to end '+k+' key presses, back '+j,u===L.length-1&&!D().current);
 key('o');ok('overview thumbnails',document.querySelectorAll('#thumbs>button').length===L.length);key('Escape');ok('no JS errors '+D().errors.join(' ; '),!D().errors.length)}catch(e){o.push('FAIL  '+e.message+' '+D().errors.join(' ; '))}
fetch('/done?'+encodeURIComponent(o.join('\n')))});</script>"""


def run(path, browser):
    page = pathlib.Path(path).read_text(encoding="utf-8").replace("</body></html>", TEST + "</body></html>").encode()
    done, result = threading.Event(), []

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(s):
            if s.path.startswith("/done"):
                result.append(urllib.parse.unquote(s.path[6:])); done.set()
            s.send_response(200); s.send_header("Content-Type", "text/html; charset=utf-8"); s.end_headers()
            s.wfile.write(page if s.path == "/" else b"")
        def log_message(*a): pass

    v = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=v.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        c = subprocess.Popen([browser, "--headless=new", f"--user-data-dir={d}", "--no-first-run", "--window-size=1640,1000",
                              f"http://127.0.0.1:{v.server_port}/"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        done.wait(60); c.terminate(); c.wait()
    v.shutdown()
    m = result[0] if result else "FAIL  the test did not finish in 60 s (JS error or a very long deck)"
    return "FAIL" not in m, "LIVE TEST\n" + m


if __name__ == "__main__":
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    from build import BROWSER
    good, m = run(sys.argv[1], BROWSER); print(m); sys.exit(0 if good else 1)
