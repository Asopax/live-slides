/* live-slides engine. Interaction inside a slide: Deck.setup('slide-id', s => ({step(n,instant){}, frame(t,dt){}, reset(){}})) */
(()=>{
const $=(s,k=document)=>k.querySelector(s),$$=(s,k=document)=>[...k.querySelectorAll(s)];
const config=JSON.parse($('#deck').textContent),query=new URLSearchParams(location.search),TR=config.lang==='tr',ui=(eng,kind)=>TR?kind:eng,LOCALE=TR?'tr-TR':'en-US'; /* button language: "lang" in the deck settings, English unless "tr" */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slides=$$('#scene>.slide'),N=slides.length,setups={},controllers=new Map(),errors=[];
addEventListener('error',e=>errors.push(e.message+' @'+(e.lineno||'?')));
let current=0,step=0,dialog=null,startTime=0,frameT=0,frameId=0,presenter=null;
const still=()=>document.body.classList.contains('still');
function motion(){const d=document.body.classList.toggle('still');$('#motion').textContent=d?'▶':'❙❙';$('#motion').title=d?ui('Play animation (M)','Animasyonu başlat (M)'):ui('Pause animation (M)','Animasyonu durdur (M)');}
const no=s=>Number(s.dataset.section||0),title=s=>s.dataset.title||$('h1',s)?.textContent||'';
document.body.dataset.theme=config.theme||'navy';document.title=config.title;
/* skeleton */
$$('.idea').forEach(f=>{const p=document.createElement('p');p.style.margin=0;p.append(...f.childNodes);f.append(p)}); /* keeps formulas inline */
slides.forEach((s,i)=>{
 s.id=s.id||'s'+(i+1);s.setAttribute('aria-label',(i+1)+'. '+title(s));
 const type=s.dataset.type||'question';s.dataset.type=type;if(type==='cover')return;
 const b=no(s),sec=config.sections[b-1],header=document.createElement('header');header.className='header';
 header.innerHTML=`<div class="crumb">${b?`<b>${String(b).padStart(2,'0')}</b><strong>${esc(sec.name)}</strong>`:''}<span${b?'':' style="border:0;padding:0"'}>${esc(config.header||config.title)}</span></div><h1>${s.dataset.title||''}</h1>`;
 s.prepend(header);
 if(config.logo){const l=new Image();l.src=config.logo;l.className='logo';l.alt='';s.append(l);}
 if(type==='contents'){const d=document.createElement('div');d.className='toc'+(config.sections[0].scene?' illustrated':'');
  d.innerHTML=config.sections.map((x,k)=>{const u=slides.map((q,j)=>no(q)===k+1?j:-1).filter(j=>j>=0);return `<button data-goto="${u[0]}" data-step="1" class="stagger" style="--g:${k*.12}s">${x.scene?`<canvas data-scene="${x.scene}"></canvas>`:''}<i>${k+1}</i><b>${esc(x.name)}</b><span>${esc(x.description||'')}</span><em>${u[0]+1}${u.length>1?'–'+(u.at(-1)+1):''}</em></button>`}).join('');
  s.append(d);s.dataset.open='1';}
 const foot=document.createElement('footer'),ref=$('aside.sources',s);foot.className='foot';
 foot.innerHTML=`<div class="track">${config.sections.map((_,k)=>`<i class="${k+1===b?'current':''}"></i>`).join('')}</div><div class="source">${ref&&ref.dataset.short?ui('Source: ','Kaynak: ')+esc(ref.dataset.short):''}</div><div class="page">${i+1} / ${N}</div>`;s.append(foot);
});
/* after the slide scripts ran: collect steps, prepare line drawing and arrowheads */
let stepEls=[],last=[];
function prepare(){if($('canvas[data-scene]')&&!window.Scene3D)errors.push('the deck has a 3D scene but scene3d.js is not loaded');slides.forEach((_,i)=>controller(i));
$$('.draw').forEach(p=>p.setAttribute('pathLength','1'));
$$('path[data-arrow]').forEach(p=>{const u=p.getTotalLength(),b=Number(p.dataset.arrow)||15,a=p.getPointAtLength(Math.max(0,u-b)),e=p.getPointAtLength(u),ang=Math.atan2(e.y-a.y,e.x-a.x);
 const o=document.createElementNS('http://www.w3.org/2000/svg','path'),q=(x,y)=>[e.x+x*Math.cos(ang)-y*Math.sin(ang),e.y+x*Math.sin(ang)+y*Math.cos(ang)].map(v=>v.toFixed(1)).join(' ');
 o.setAttribute('d',`M${q(b*.55,0)} L${q(-b*.75,b*.62)} L${q(-b*.75,-b*.62)}Z`);o.setAttribute('class','arrowhead');o.style.fill=getComputedStyle(p).stroke;if(p.style.getPropertyValue('--g'))o.style.setProperty('--g','calc('+p.style.getPropertyValue('--g')+' + 1s)');p.after(o);});
stepEls=slides.map(s=>$$('[data-step]',s));
last=slides.map((s,i)=>s.dataset.open?0:Math.max(Number(s.dataset.steps||0),...stepEls[i].map(e=>Number(e.dataset.step)),0));
$$('[data-count]').forEach(e=>write(e,+e.dataset.count));
}
/* counting numbers */
const write=(e,v)=>e.textContent=(e.dataset.prefix||'')+v.toLocaleString(LOCALE,{minimumFractionDigits:+(e.dataset.decimals||0),maximumFractionDigits:+(e.dataset.decimals||0)})+(e.dataset.suffix||'');
function count(e){const h=+e.dataset.count,t0=performance.now(),j=e._j=(e._j||0)+1;if(still())return write(e,h);(function f(t){if(e._j!==j)return;const p=Math.min(1,Math.max(0,(t-t0)/1100));write(e,h*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)})(t0);}
/* display */
function apply(i,a,live){stepEls[i].forEach(e=>{const n=Number(e.dataset.step),visible=(last[i]===0||n<=a)&&a<Number(e.dataset.out||99),fresh=live&&n===a;e.classList.toggle('hidden',!visible);e.classList.toggle('enter',!!fresh);if(fresh){if(e.dataset.count)count(e);$$('[data-count]',e).forEach(count);}});
 $$('[data-dim]',slides[i]).forEach(e=>e.classList.toggle('dimmed',a>=Number(e.dataset.dim)&&a<Number(e.dataset.dimLast||99)));}
function controller(i){const s=slides[i];if(!controllers.has(i))controllers.set(i,setups[s.id]?(setups[s.id](s)||{}):{});return controllers.get(i);}
function show(i,all=false,track=true){i=Math.max(0,Math.min(N-1,i));current=i;step=all?last[i]:0;
 slides.forEach((s,j)=>{s.classList.toggle('active',j===i);s.setAttribute('aria-hidden',j!==i)});
 const d=controller(i);if(!all)d.reset?.();apply(i,step,false);d.step?.(step,true);bar();draw3d();
 if(track)try{history.replaceState(null,'','#'+(i+1))}catch(_){}
}
/* 3D canvases: drawn once per change, and on every tick while animation is on */
let time3d=2;const draw3d=(i=current,a=step,h=false)=>window.Scene3D?.slide(slides[i],time3d,a,h);
function next(){if(!startTime)startTime=Date.now();if(step<last[current]){step++;apply(current,step,true);controller(current).step?.(step,still());bar();draw3d();}else if(current<N-1)show(current+1);}
function back(){if(step>0){step--;apply(current,step,false);controller(current).step?.(step,true);bar();draw3d();}else if(current>0)show(current-1,true);}
function goToStep(n){n=Math.max(0,Math.min(last[current],n));if(n===step+1)return next();step=n;apply(current,n,true);controller(current).step?.(n,still());bar();draw3d();}
/* continuous animation runs only on the visible slide */
function loop(t){const dt=Math.min(.05,(t-frameT)/1000||0);frameT=t;if(!still()&&!document.hidden){controllers.get(current)?.frame?.(t/1000,dt);time3d+=dt;draw3d();}frameId=requestAnimationFrame(loop);}
function fit(){const r=$('#stage').getBoundingClientRect(),full=document.fullscreenElement?0:20;document.documentElement.style.setProperty('--scale',Math.min((r.width-full)/1600,(r.height-full)/900));}
/* bottom controls */
$('#bar').innerHTML=`<div>${config.sections.map((b,k)=>`<button class="secbtn" data-no="${k+1}" data-goto="${slides.findIndex(s=>no(s)===k+1)}">${esc(b.short||b.name)}</button>`).join('')}</div><div><button id="back" aria-label="${ui('Back','Geri')}">‹ ${ui('Back','Geri')}</button><span id="counter"></span><button id="next" aria-label="${ui('Next','İleri')}">${ui('Next','İleri')} ›</button><div id="dots"></div></div><div><button id="timer" title="${ui('Reset timer','Süreyi sıfırla')}">00:00</button><button id="motion" title="${ui('Pause animation (M)','Animasyonu durdur (M)')}" aria-label="${ui('Pause or play animation','Animasyonu durdur veya başlat')}">❙❙</button><button data-dialog="overview" title="O">${ui('Slides','Slaytlar')}</button><button data-dialog="notes" title="N">${ui('Notes','Notlar')}</button><button id="presenter" title="P">${ui('Presenter view','Sunucu ekranı')}</button><button id="full" title="F">${ui('Full screen','Tam ekran')}</button></div>`;
document.body.insertAdjacentHTML('beforeend',`<div class="dialog" id="overview" role="dialog" aria-label="${ui('Slides','Slaytlar')}"><section><button class="close" aria-label="${ui('Close','Kapat')}">×</button><h2>${ui('Slides','Slaytlar')}</h2><div id="thumbs"></div></section></div><div class="dialog" id="notes" role="dialog" aria-label="${ui('Speaker notes','Konuşma notları')}"><section><button class="close" aria-label="${ui('Close','Kapat')}">×</button><h2 id="notes-title"></h2><div id="notes-text"></div><div id="notes-source"></div></section></div><div id="zoom"></div><div id="laser"></div>`);
const noteOf=i=>($('aside.notes',slides[i])?.textContent||'').trim().replace(/[ \t]*\n[ \t]*/g,'\n');
function bar(){$('#counter').textContent=(current+1)+' / '+N;$('#progress').style.width=(current+1)/N*100+'%';$('#back').disabled=current===0&&step===0;$('#next').disabled=current===N-1&&step===last[current];
 $('#dots').innerHTML=Array.from({length:last[current]},(_,k)=>`<i class="${k<step?'open':''}"></i>`).join('');$$('.secbtn').forEach((b,k)=>b.classList.toggle('current',k+1===no(slides[current])));if(dialog==='notes')fillNotes();updatePresenter();}
function fillNotes(){$('#notes-title').textContent=(current+1)+'. '+title(slides[current]);$('#notes-text').textContent=noteOf(current)||ui('No notes for this slide.','Bu slaytta not yok.');$('#notes-source').innerHTML=$('aside.sources',slides[current])?.innerHTML||'';}
function openDialog(id){close();dialog=id;$('#'+id).classList.add('open');if(id==='notes')fillNotes();else buildThumbs();}
function close(){if(dialog)$('#'+dialog).classList.remove('open');dialog=null;$('#zoom').classList.remove('open');$('#zoom').replaceChildren();}
function buildThumbs(){const k=$('#thumbs');if(!k.children.length)slides.forEach((s,i)=>{const d0=controller(i);if(i!==current){apply(i,last[i],false);d0.step?.(last[i],true);draw3d(i,last[i],true);}const b=document.createElement('button'),c=s.cloneNode(true);c.removeAttribute('id');c.classList.remove('active');$$('.hidden',c).forEach(e=>e.classList.remove('hidden'));$$('script,aside',c).forEach(e=>e.remove());$$('.enter',c).forEach(e=>e.classList.remove('enter'));const kt=$$('canvas',s);$$('canvas',c).forEach((e,j)=>{if(kt[j].width){e.width=kt[j].width;e.height=kt[j].height;e.getContext('2d').drawImage(kt[j],0,0)}});const d=document.createElement('div');d.className='thumb';d.inert=true;d.append(c);b.append(d);b.insertAdjacentHTML('beforeend',`<p>${i+1}. ${esc(title(s))}</p>`);b.onclick=()=>{close();show(i)};k.append(b);});
 $$('.thumb',k).forEach(d=>d.firstChild.style.transform=`scale(${d.clientWidth/1600})`);[...k.children].forEach((b,i)=>b.classList.toggle('current',i===current));}
/* presenter view: notes and the upcoming slide in a separate window */
function openPresenter(){presenter=open('','live-slides-presenter','width=900,height=720');if(!presenter)return;presenter.document.body.innerHTML='<style>body{font:22px/1.5 "Segoe UI";margin:26px;background:#15181d;color:#eef}h2{margin:0;font-size:29px}#n{white-space:pre-line;margin:18px 0}#s{color:#ffb4a8}#t{float:right;font-size:33px}</style><div id="t"></div><h2 id="b"></h2><div id="s"></div><div id="n"></div>';presenter.document.onkeydown=onKey;updatePresenter();}
function updatePresenter(){if(!presenter||presenter.closed)return;const g=x=>presenter.document.getElementById(x);g('b').textContent=(current+1)+'. '+title(slides[current]);g('s').textContent=`${ui('Step','Adım')} ${step}/${last[current]} · ${ui('Next','Sıradaki')}: ${current<N-1?title(slides[current+1]):ui('end','son')}`;g('n').textContent=noteOf(current);}
setInterval(()=>{const s=startTime?Math.floor((Date.now()-startTime)/1000):0,y=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');$('#timer').textContent=y;if(presenter&&!presenter.closed)presenter.document.getElementById('t').textContent=y;},500);
/* magnifier */
function zoom(e){const k=e.cloneNode(true),m=$('#zoom'),r=e.getBoundingClientRect();k.removeAttribute('class');const w=r.width,h=r.height;k.style.width=w+'px';k.style.height=h+'px';m.replaceChildren(k);m.classList.add('open');let z=Math.min(innerWidth/w,innerHeight/h)*.95,x=(innerWidth-w*z)/2,y=(innerHeight-h*z)/2,b=null,moved=0;const c=()=>k.style.transform=`translate(${x}px,${y}px) scale(${z})`;c();
 m.onwheel=q=>{q.preventDefault();const f=Math.exp(-q.deltaY*.0015);x=q.clientX-(q.clientX-x)*f;y=q.clientY-(q.clientY-y)*f;z*=f;c()};m.onpointerdown=q=>{b=[q.clientX-x,q.clientY-y];moved=0;m.setPointerCapture(q.pointerId)};m.onpointermove=q=>{if(b){moved++;x=q.clientX-b[0];y=q.clientY-b[1];c()}};m.onpointerup=()=>{b=null;if(moved<4)close()};}
const toggleFull=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
function onKey(e){if(e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key;if(dialog||$('#zoom').classList.contains('open')){if(k==='Escape')close();return;}
 if(e.target.matches?.('input')&&k.startsWith('Arrow'))return;if((k===' '||k==='Enter')&&e.target.matches?.('button,.stop'))return;
 if(['ArrowRight','ArrowDown','PageDown',' '].includes(k)){e.preventDefault();if(!e.repeat)next();}else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();if(!e.repeat)back();}
 else if(k==='Home')show(0);else if(k==='End')show(N-1);else switch(k.toLowerCase()){case'o':openDialog('overview');break;case'n':openDialog('notes');break;case'p':openPresenter();break;case'f':toggleFull();break;case'r':show(current);break;case'm':motion();break;case'l':document.body.classList.toggle('laser');break;}}
addEventListener('keydown',onKey);addEventListener('resize',()=>{fit();draw3d()});document.addEventListener('fullscreenchange',fit);
document.addEventListener('pointermove',e=>{if(document.body.classList.contains('laser')){$('#laser').style.left=e.clientX+'px';$('#laser').style.top=e.clientY+'px';}});
document.addEventListener('click',e=>{const g=e.target.closest('[data-goto]'),a=e.target.closest('[data-dialog]'),d=e.target.closest('[data-tostep]'),b=e.target.closest('.zoomable');
 if(g){show(+g.dataset.goto);g.blur();}else if(a)openDialog(a.dataset.dialog);else if(d)goToStep(+d.dataset.tostep);else if(b&&!e.target.closest('#zoom'))zoom(b);else if(e.target.closest('.close')||e.target.classList.contains('dialog'))close();});
document.addEventListener('keydown',e=>{const d=e.target.closest?.('.stop');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();goToStep(+d.dataset.tostep);}});
$('#next').onclick=e=>{next();e.currentTarget.blur()};$('#back').onclick=e=>{back();e.currentTarget.blur()};$('#full').onclick=toggleFull;$('#motion').onclick=e=>{motion();e.currentTarget.blur()};$('#presenter').onclick=openPresenter;$('#timer').onclick=()=>startTime=Date.now();
let dx=null,dy;$('#stage').addEventListener('touchstart',e=>{dx=e.target.closest('input')?null:e.changedTouches[0].clientX;dy=e.changedTouches[0].clientY},{passive:true});$('#stage').addEventListener('touchend',e=>{if(dx===null)return;const x=e.changedTouches[0].clientX-dx,y=e.changedTouches[0].clientY-dy;if(Math.abs(x)>60&&Math.abs(x)>1.4*Math.abs(y))x<0?next():back();},{passive:true});
addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1));if(n&&n-1!==current)show(n-1,false,false)});
$$('input[type=range]').forEach(r=>r.addEventListener('pointerup',()=>r.blur()));
/* automatic check (?check=1): overflow, overlap, small text, missing notes or sources */
function check(){document.body.classList.add('still');document.documentElement.style.setProperty('--scale',1);const R=[],count=(i,a,t,m)=>R.push({slide:i+1,step:a,kind:t,message:m});
 slides.forEach((s,i)=>{const type=s.dataset.type;if(!noteOf(i)&&type!=='contents')count(i,0,'NO NOTES',title(s));if(['question','side','full'].includes(type)&&!$('aside.sources',s))count(i,0,'NO SOURCE',title(s));
  const stagger=[...new Set(stepEls[i].map(e=>+e.dataset.step))];for(let a=1;a<=last[i];a++)if(!stagger.includes(a)&&!s.dataset.steps)count(i,a,'EMPTY STEP','nothing opens in this step');
  const seen=new Set(),once=(a,t,m)=>{const k=t+m;if(!seen.has(k)){seen.add(k);count(i,a,t,m)}};
  for(let a=0;a<=last[i];a++){if(a===0)show(i,false,false);else{step=a;apply(i,a,false);controller(i).step?.(a,true);draw3d(i,a);}
   const S=$('#scene').getBoundingClientRect(),visible=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true});
   $$('.idea,h1,.toc button,.references,.slider,.btn',s).filter(visible).forEach(e=>{if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)once(a,'TEXT OVERFLOWS',e.textContent.trim().slice(0,60))});
   const T=$$('svg text,.header h1,.idea,.slider,.btn,.foot .page',s).filter(e=>visible(e)&&e.textContent.trim()).map(e=>({e,r:e.getBoundingClientRect(),m:e.textContent.trim().slice(0,45)}));
   T.forEach((p,x)=>{if(p.r.left<S.left-1||p.r.right>S.right+1||p.r.top<S.top-1||p.r.bottom>S.bottom+1)once(a,'OUTSIDE SLIDE',p.m);
    if(p.e.tagName==='text'){const px=parseFloat(getComputedStyle(p.e).fontSize)*(p.e.getScreenCTM()?Math.hypot(p.e.getScreenCTM().a,p.e.getScreenCTM().b):1);if(px<16.5)once(a,'TEXT TOO SMALL',p.m+' ('+px.toFixed(1)+'px)');}
    T.slice(x+1).forEach(q=>{const w=Math.min(p.r.right,q.r.right)-Math.max(p.r.left,q.r.left),h=Math.min(p.r.bottom,q.r.bottom)-Math.max(p.r.top,q.r.top);if(w>3&&h>0&&h>.28*Math.min(p.r.height,q.r.height))once(a,'TEXT OVERLAP',p.m+' ↔ '+q.m);});});
   $$('svg [data-fit]',s).filter(visible).forEach(e=>{const k=e.parentNode.querySelector('.box,.fill,.fill-accent,.fill-blue,.soft,.soft-accent')?.getBoundingClientRect(),r=e.getBoundingClientRect();if(k&&(r.left<k.left+5||r.right>k.right-5||r.top<k.top||r.bottom>k.bottom))once(a,'LEAVES ITS BOX',e.textContent.trim().slice(0,50))});
  }});
 const p=document.createElement('script');p.type='application/json';p.id='report';p.textContent=JSON.stringify({slide:N,step:last.reduce((x,y)=>x+y,0),errors,issues:R});document.body.append(p);}
window.Deck={setup:(id,f)=>setups[id]=f,next,back,show,goToStep,state:()=>({current,step,last:last[current],errors}),still};
addEventListener('DOMContentLoaded',()=>{prepare();fit();
 if(query.has('check'))return check();
 if(query.has('print')){document.body.classList.add('print','still');slides.forEach((s,i)=>{apply(i,last[i],false);controller(i).step?.(last[i],true);draw3d(i,last[i],true)});return;}
 const n=parseInt(location.hash.slice(1))||1;show(n-1,false,false);
 if(query.has('step'))document.body.classList.add('still');
 if(query.has('step'))for(let k=0;k<+query.get('step');k++)next();
 requestAnimationFrame(loop);});
})();
