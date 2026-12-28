/* slayt-yap motoru. Slayt içi etkileşim: Slayt.kur('slayt-id', s => ({adim(n,aninda){}, kare(t,dt){}, sifirla(){}})) */
(()=>{
const $=(s,k=document)=>k.querySelector(s),$$=(s,k=document)=>[...k.querySelectorAll(s)];
const ayar=JSON.parse($('#deste').textContent),sorgu=new URLSearchParams(location.search),EN=ayar.dil==='en',c_=(tr,en)=>EN?en:tr,YEREL=EN?'en-US':'tr-TR'; /* arayüz dili: deste ayarında "dil":"en" */
const kacis=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slaytlar=$$('#sahne>.slayt'),N=slaytlar.length,kurulum={},denetci=new Map(),hatalar=[];
addEventListener('error',e=>hatalar.push(e.message+' @'+(e.lineno||'?')));
let su=0,adim=0,pencere=null,basla=0,kareT=0,kareNo=0,sunucu=null;
const duragan=()=>document.body.classList.contains('duragan');
function hareket(){const d=document.body.classList.toggle('duragan');$('#hareket').textContent=d?'▶':'❙❙';$('#hareket').title=d?c_('Animasyonu başlat (M)','Play animation (M)'):c_('Animasyonu durdur (M)','Pause animation (M)');}
const no=s=>Number(s.dataset.bolum||0),baslik=s=>s.dataset.baslik||$('h1',s)?.textContent||'';
document.body.dataset.tema=ayar.tema||'ders';document.title=ayar.baslik;
/* iskelet */
$$('.fikir').forEach(f=>{const p=document.createElement('p');p.style.margin=0;p.append(...f.childNodes);f.append(p)}); /* formül satır içinde kalsın */
slaytlar.forEach((s,i)=>{
 s.id=s.id||'s'+(i+1);s.setAttribute('aria-label',(i+1)+'. '+baslik(s));
 const tip=s.dataset.tip||'soru';s.dataset.tip=tip;if(tip==='kapak')return;
 const b=no(s),bol=ayar.bolumler[b-1],ust=document.createElement('header');ust.className='ust';
 ust.innerHTML=`<div class="kunye">${b?`<b>${String(b).padStart(2,'0')}</b><strong>${kacis(bol.ad)}</strong>`:''}<span${b?'':' style="border:0;padding:0"'}>${kacis(ayar.ust||ayar.baslik)}</span></div><h1>${s.dataset.baslik||''}</h1>`;
 s.prepend(ust);
 if(ayar.logo){const l=new Image();l.src=ayar.logo;l.className='logo';l.alt='';s.append(l);}
 if(tip==='icindekiler'){const d=document.createElement('div');d.className='dizin'+(ayar.bolumler[0].sahne?' resimli':'');
  d.innerHTML=ayar.bolumler.map((x,k)=>{const u=slaytlar.map((q,j)=>no(q)===k+1?j:-1).filter(j=>j>=0);return `<button data-git="${u[0]}" data-adim="1" class="sira" style="--g:${k*.12}s">${x.sahne?`<canvas data-sahne="${x.sahne}"></canvas>`:''}<i>${k+1}</i><b>${kacis(x.ad)}</b><span>${kacis(x.aciklama||'')}</span><em>${u[0]+1}${u.length>1?'–'+(u.at(-1)+1):''}</em></button>`}).join('');
  s.append(d);s.dataset.acik='1';}
 const alt=document.createElement('footer'),kay=$('aside.kaynaklar',s);alt.className='alt';
 alt.innerHTML=`<div class="iz">${ayar.bolumler.map((_,k)=>`<i class="${k+1===b?'su':''}"></i>`).join('')}</div><div class="dayanak">${kay&&kay.dataset.kisa?c_('Kaynak: ','Source: ')+kacis(kay.dataset.kisa):''}</div><div class="sayfa">${i+1} / ${N}</div>`;s.append(alt);
});
/* slayt betikleri çalıştıktan sonra: adımları topla, çizgi izi ve ok uçlarını kur */
let parca=[],son=[];
function hazirla(){if($('canvas[data-sahne]')&&!window.Uc)hatalar.push('3B sahne var ama deste ayarında "model" yok');slaytlar.forEach((_,i)=>denet(i));
$$('.ciz').forEach(p=>p.setAttribute('pathLength','1'));
$$('path[data-ok]').forEach(p=>{const u=p.getTotalLength(),b=Number(p.dataset.ok)||15,a=p.getPointAtLength(Math.max(0,u-b)),e=p.getPointAtLength(u),ac=Math.atan2(e.y-a.y,e.x-a.x);
 const o=document.createElementNS('http://www.w3.org/2000/svg','path'),q=(x,y)=>[e.x+x*Math.cos(ac)-y*Math.sin(ac),e.y+x*Math.sin(ac)+y*Math.cos(ac)].map(v=>v.toFixed(1)).join(' ');
 o.setAttribute('d',`M${q(b*.55,0)} L${q(-b*.75,b*.62)} L${q(-b*.75,-b*.62)}Z`);o.setAttribute('class','okucu');o.style.fill=getComputedStyle(p).stroke;if(p.style.getPropertyValue('--g'))o.style.setProperty('--g','calc('+p.style.getPropertyValue('--g')+' + 1s)');p.after(o);});
parca=slaytlar.map(s=>$$('[data-adim]',s));
son=slaytlar.map((s,i)=>s.dataset.acik?0:Math.max(Number(s.dataset.adimlar||0),...parca[i].map(e=>Number(e.dataset.adim)),0));
$$('[data-say]').forEach(e=>yaz(e,+e.dataset.say));
}
/* sayan rakamlar */
const yaz=(e,v)=>e.textContent=(e.dataset.on||'')+v.toLocaleString(YEREL,{minimumFractionDigits:+(e.dataset.hane||0),maximumFractionDigits:+(e.dataset.hane||0)})+(e.dataset.ek||'');
function say(e){const h=+e.dataset.say,t0=performance.now(),j=e._j=(e._j||0)+1;if(duragan())return yaz(e,h);(function f(t){if(e._j!==j)return;const p=Math.min(1,Math.max(0,(t-t0)/1100));yaz(e,h*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)})(t0);}
/* gösterim */
function uygula(i,a,canli){parca[i].forEach(e=>{const n=Number(e.dataset.adim),gor=(son[i]===0||n<=a)&&a<Number(e.dataset.cik||99),yeni=canli&&n===a;e.classList.toggle('gizli',!gor);e.classList.toggle('giris',!!yeni);if(yeni){if(e.dataset.say)say(e);$$('[data-say]',e).forEach(say);}});
 $$('[data-solma]',slaytlar[i]).forEach(e=>e.classList.toggle('soluk',a>=Number(e.dataset.solma)&&a<Number(e.dataset.solmaSon||99)));}
function denet(i){const s=slaytlar[i];if(!denetci.has(i))denetci.set(i,kurulum[s.id]?(kurulum[s.id](s)||{}):{});return denetci.get(i);}
function goster(i,hepsi=false,iz=true){i=Math.max(0,Math.min(N-1,i));su=i;adim=hepsi?son[i]:0;
 slaytlar.forEach((s,j)=>{s.classList.toggle('etkin',j===i);s.setAttribute('aria-hidden',j!==i)});
 const d=denet(i);if(!hepsi)d.sifirla?.();uygula(i,adim,false);d.adim?.(adim,true);cubuk();uc();
 if(iz)try{history.replaceState(null,'','#'+(i+1))}catch(_){}
}
/* 3B tuvaller: adım değişince bir kez, animasyon açıkken her karede çizilir */
let uct=2;const uc=(i=su,a=adim,h=false)=>window.Uc?.slayt(slaytlar[i],uct,a,h);
function ileri(){if(!basla)basla=Date.now();if(adim<son[su]){adim++;uygula(su,adim,true);denet(su).adim?.(adim,duragan());cubuk();uc();}else if(su<N-1)goster(su+1);}
function geri(){if(adim>0){adim--;uygula(su,adim,false);denet(su).adim?.(adim,true);cubuk();uc();}else if(su>0)goster(su-1,true);}
function adimaGit(n){n=Math.max(0,Math.min(son[su],n));if(n===adim+1)return ileri();adim=n;uygula(su,n,true);denet(su).adim?.(n,duragan());cubuk();uc();}
/* sürekli animasyon yalnız etkin slaytta çalışır */
function dongu(t){const dt=Math.min(.05,(t-kareT)/1000||0);kareT=t;if(!duragan()&&!document.hidden){denetci.get(su)?.kare?.(t/1000,dt);uct+=dt;uc();}kareNo=requestAnimationFrame(dongu);}
function olc(){const r=$('#alan').getBoundingClientRect(),tam=document.fullscreenElement?0:20;document.documentElement.style.setProperty('--olcek',Math.min((r.width-tam)/1600,(r.height-tam)/900));}
/* alt çubuk */
$('#cubuk').innerHTML=`<div>${ayar.bolumler.map((b,k)=>`<button class="blm" data-no="${k+1}" data-git="${slaytlar.findIndex(s=>no(s)===k+1)}">${kacis(b.kisa||b.ad)}</button>`).join('')}</div><div><button id="geri" aria-label="${c_('Geri','Back')}">‹ ${c_('Geri','Back')}</button><span id="sayac"></span><button id="ileri" aria-label="${c_('İleri','Next')}">${c_('İleri','Next')} ›</button><div id="noktalar"></div></div><div><button id="sure" title="${c_('Süreyi sıfırla','Reset timer')}">00:00</button><button id="hareket" title="${c_('Animasyonu durdur (M)','Pause animation (M)')}" aria-label="${c_('Animasyonu durdur veya başlat','Pause or play animation')}">❙❙</button><button data-ac="genel" title="O">${c_('Slaytlar','Slides')}</button><button data-ac="notlar" title="N">${c_('Notlar','Notes')}</button><button id="sunucu" title="P">${c_('Sunucu ekranı','Presenter view')}</button><button id="tam" title="F">${c_('Tam ekran','Full screen')}</button></div>`;
document.body.insertAdjacentHTML('beforeend',`<div class="pencere" id="genel" role="dialog" aria-label="${c_('Slaytlar','Slides')}"><section><button class="kapat" aria-label="${c_('Kapat','Close')}">×</button><h2>${c_('Slaytlar','Slides')}</h2><div id="kucukler"></div></section></div><div class="pencere" id="notlar" role="dialog" aria-label="${c_('Konuşma notları','Speaker notes')}"><section><button class="kapat" aria-label="${c_('Kapat','Close')}">×</button><h2 id="not-baslik"></h2><div id="not-metin"></div><div id="not-kaynak"></div></section></div><div id="mercek"></div><div id="lazer"></div>`);
const notu=i=>($('aside.not',slaytlar[i])?.textContent||'').trim().replace(/[ \t]*\n[ \t]*/g,'\n');
function cubuk(){$('#sayac').textContent=(su+1)+' / '+N;$('#ilerleme').style.width=(su+1)/N*100+'%';$('#geri').disabled=su===0&&adim===0;$('#ileri').disabled=su===N-1&&adim===son[su];
 $('#noktalar').innerHTML=Array.from({length:son[su]},(_,k)=>`<i class="${k<adim?'acik':''}"></i>`).join('');$$('.blm').forEach((b,k)=>b.classList.toggle('su',k+1===no(slaytlar[su])));if(pencere==='notlar')notDoldur();sunucuYaz();}
function notDoldur(){$('#not-baslik').textContent=(su+1)+'. '+baslik(slaytlar[su]);$('#not-metin').textContent=notu(su)||c_('Bu slaytta not yok.','No notes for this slide.');$('#not-kaynak').innerHTML=$('aside.kaynaklar',slaytlar[su])?.innerHTML||'';}
function ac(id){kapat();pencere=id;$('#'+id).classList.add('acik');if(id==='notlar')notDoldur();else kucuk();}
function kapat(){if(pencere)$('#'+pencere).classList.remove('acik');pencere=null;$('#mercek').classList.remove('acik');$('#mercek').replaceChildren();}
function kucuk(){const k=$('#kucukler');if(!k.children.length)slaytlar.forEach((s,i)=>{const d0=denet(i);if(i!==su){uygula(i,son[i],false);d0.adim?.(son[i],true);uc(i,son[i],true);}const b=document.createElement('button'),c=s.cloneNode(true);c.removeAttribute('id');c.classList.remove('etkin');$$('.gizli',c).forEach(e=>e.classList.remove('gizli'));$$('script,aside',c).forEach(e=>e.remove());$$('.giris',c).forEach(e=>e.classList.remove('giris'));const kt=$$('canvas',s);$$('canvas',c).forEach((e,j)=>{if(kt[j].width){e.width=kt[j].width;e.height=kt[j].height;e.getContext('2d').drawImage(kt[j],0,0)}});const d=document.createElement('div');d.className='kck';d.inert=true;d.append(c);b.append(d);b.insertAdjacentHTML('beforeend',`<p>${i+1}. ${kacis(baslik(s))}</p>`);b.onclick=()=>{kapat();goster(i)};k.append(b);});
 $$('.kck',k).forEach(d=>d.firstChild.style.transform=`scale(${d.clientWidth/1600})`);[...k.children].forEach((b,i)=>b.classList.toggle('su',i===su));}
/* sunucu ekranı: ayrı pencerede notlar + sıradaki slayt */
function sunucuAc(){sunucu=open('','slayt-sunucu','width=900,height=720');if(!sunucu)return;sunucu.document.body.innerHTML='<style>body{font:22px/1.5 "Segoe UI";margin:26px;background:#15181d;color:#eef}h2{margin:0;font-size:29px}#n{white-space:pre-line;margin:18px 0}#s{color:#ffb4a8}#t{float:right;font-size:33px}</style><div id="t"></div><h2 id="b"></h2><div id="s"></div><div id="n"></div>';sunucu.document.onkeydown=tus;sunucuYaz();}
function sunucuYaz(){if(!sunucu||sunucu.closed)return;const g=x=>sunucu.document.getElementById(x);g('b').textContent=(su+1)+'. '+baslik(slaytlar[su]);g('s').textContent=`${c_('Adım','Step')} ${adim}/${son[su]} · ${c_('Sıradaki','Next')}: ${su<N-1?baslik(slaytlar[su+1]):c_('son','end')}`;g('n').textContent=notu(su);}
setInterval(()=>{const s=basla?Math.floor((Date.now()-basla)/1000):0,y=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');$('#sure').textContent=y;if(sunucu&&!sunucu.closed)sunucu.document.getElementById('t').textContent=y;},500);
/* büyüteç */
function mercek(e){const k=e.cloneNode(true),m=$('#mercek'),r=e.getBoundingClientRect();k.removeAttribute('class');const w=r.width,h=r.height;k.style.width=w+'px';k.style.height=h+'px';m.replaceChildren(k);m.classList.add('acik');let z=Math.min(innerWidth/w,innerHeight/h)*.95,x=(innerWidth-w*z)/2,y=(innerHeight-h*z)/2,b=null,kay=0;const c=()=>k.style.transform=`translate(${x}px,${y}px) scale(${z})`;c();
 m.onwheel=q=>{q.preventDefault();const f=Math.exp(-q.deltaY*.0015);x=q.clientX-(q.clientX-x)*f;y=q.clientY-(q.clientY-y)*f;z*=f;c()};m.onpointerdown=q=>{b=[q.clientX-x,q.clientY-y];kay=0;m.setPointerCapture(q.pointerId)};m.onpointermove=q=>{if(b){kay++;x=q.clientX-b[0];y=q.clientY-b[1];c()}};m.onpointerup=()=>{b=null;if(kay<4)kapat()};}
const tamEkran=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
function tus(e){if(e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key;if(pencere||$('#mercek').classList.contains('acik')){if(k==='Escape')kapat();return;}
 if(e.target.matches?.('input')&&k.startsWith('Arrow'))return;if((k===' '||k==='Enter')&&e.target.matches?.('button,.durak'))return;
 if(['ArrowRight','ArrowDown','PageDown',' '].includes(k)){e.preventDefault();if(!e.repeat)ileri();}else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();if(!e.repeat)geri();}
 else if(k==='Home')goster(0);else if(k==='End')goster(N-1);else switch(k.toLowerCase()){case'o':ac('genel');break;case'n':ac('notlar');break;case'p':sunucuAc();break;case'f':tamEkran();break;case'r':goster(su);break;case'm':hareket();break;case'l':document.body.classList.toggle('lazer');break;}}
addEventListener('keydown',tus);addEventListener('resize',()=>{olc();uc()});document.addEventListener('fullscreenchange',olc);
document.addEventListener('pointermove',e=>{if(document.body.classList.contains('lazer')){$('#lazer').style.left=e.clientX+'px';$('#lazer').style.top=e.clientY+'px';}});
document.addEventListener('click',e=>{const g=e.target.closest('[data-git]'),a=e.target.closest('[data-ac]'),d=e.target.closest('[data-adima]'),b=e.target.closest('.buyut');
 if(g){goster(+g.dataset.git);g.blur();}else if(a)ac(a.dataset.ac);else if(d)adimaGit(+d.dataset.adima);else if(b&&!e.target.closest('#mercek'))mercek(b);else if(e.target.closest('.kapat')||e.target.classList.contains('pencere'))kapat();});
document.addEventListener('keydown',e=>{const d=e.target.closest?.('.durak');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();adimaGit(+d.dataset.adima);}});
$('#ileri').onclick=e=>{ileri();e.currentTarget.blur()};$('#geri').onclick=e=>{geri();e.currentTarget.blur()};$('#tam').onclick=tamEkran;$('#hareket').onclick=e=>{hareket();e.currentTarget.blur()};$('#sunucu').onclick=sunucuAc;$('#sure').onclick=()=>basla=Date.now();
let dx=null,dy;$('#alan').addEventListener('touchstart',e=>{dx=e.target.closest('input')?null:e.changedTouches[0].clientX;dy=e.changedTouches[0].clientY},{passive:true});$('#alan').addEventListener('touchend',e=>{if(dx===null)return;const x=e.changedTouches[0].clientX-dx,y=e.changedTouches[0].clientY-dy;if(Math.abs(x)>60&&Math.abs(x)>1.4*Math.abs(y))x<0?ileri():geri();},{passive:true});
addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1));if(n&&n-1!==su)goster(n-1,false,false)});
$$('input[type=range]').forEach(r=>r.addEventListener('pointerup',()=>r.blur()));
/* otomatik kontrol (?kontrol=1): taşma, çakışma, küçük yazı, eksik not/kaynak */
function kontrol(){document.body.classList.add('duragan');document.documentElement.style.setProperty('--olcek',1);const R=[],say=(i,a,t,m)=>R.push({slayt:i+1,adim:a,tur:t,mesaj:m});
 slaytlar.forEach((s,i)=>{const tip=s.dataset.tip;if(!notu(i)&&tip!=='icindekiler')say(i,0,'NOT YOK',baslik(s));if(['soru','yan','tam'].includes(tip)&&!$('aside.kaynaklar',s))say(i,0,'KAYNAK YOK',baslik(s));
  const sira=[...new Set(parca[i].map(e=>+e.dataset.adim))];for(let a=1;a<=son[i];a++)if(!sira.includes(a)&&!s.dataset.adimlar)say(i,a,'BOŞ ADIM','bu adımda açılan öğe yok');
  const gorulen=new Set(),bir=(a,t,m)=>{const k=t+m;if(!gorulen.has(k)){gorulen.add(k);say(i,a,t,m)}};
  for(let a=0;a<=son[i];a++){if(a===0)goster(i,false,false);else{adim=a;uygula(i,a,false);denet(i).adim?.(a,true);uc(i,a);}
   const S=$('#sahne').getBoundingClientRect(),gor=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true});
   $$('.fikir,h1,.dizin button,.kaynakca,.surgu,.dugme',s).filter(gor).forEach(e=>{if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)bir(a,'KUTUYA SIĞMIYOR',e.textContent.trim().slice(0,60))});
   const T=$$('svg text,.ust h1,.fikir,.surgu,.dugme,.alt .sayfa',s).filter(e=>gor(e)&&e.textContent.trim()).map(e=>({e,r:e.getBoundingClientRect(),m:e.textContent.trim().slice(0,45)}));
   T.forEach((p,x)=>{if(p.r.left<S.left-1||p.r.right>S.right+1||p.r.top<S.top-1||p.r.bottom>S.bottom+1)bir(a,'SAHNE DIŞI',p.m);
    if(p.e.tagName==='text'){const px=parseFloat(getComputedStyle(p.e).fontSize)*(p.e.getScreenCTM()?Math.hypot(p.e.getScreenCTM().a,p.e.getScreenCTM().b):1);if(px<16.5)bir(a,'YAZI KÜÇÜK',p.m+' ('+px.toFixed(1)+'px)');}
    T.slice(x+1).forEach(q=>{const w=Math.min(p.r.right,q.r.right)-Math.max(p.r.left,q.r.left),h=Math.min(p.r.bottom,q.r.bottom)-Math.max(p.r.top,q.r.top);if(w>3&&h>0&&h>.28*Math.min(p.r.height,q.r.height))bir(a,'YAZI ÇAKIŞMASI',p.m+' ↔ '+q.m);});});
   $$('svg [data-sigdir]',s).filter(gor).forEach(e=>{const k=e.parentNode.querySelector('.kutu,.dolu,.dolu-v,.dolu-m,.hafif,.hafif-v')?.getBoundingClientRect(),r=e.getBoundingClientRect();if(k&&(r.left<k.left+5||r.right>k.right-5||r.top<k.top||r.bottom>k.bottom))bir(a,'KUTUDAN TAŞIYOR',e.textContent.trim().slice(0,50))});
  }});
 const p=document.createElement('script');p.type='application/json';p.id='rapor';p.textContent=JSON.stringify({slayt:N,adim:son.reduce((x,y)=>x+y,0),hatalar,sorunlar:R});document.body.append(p);}
window.Slayt={kur:(id,f)=>kurulum[id]=f,ileri,geri,goster,adimaGit,durum:()=>({su,adim,son:son[su],hatalar}),duragan};
addEventListener('DOMContentLoaded',()=>{hazirla();olc();
 if(sorgu.has('kontrol'))return kontrol();
 if(sorgu.has('baski')){document.body.classList.add('baski','duragan');slaytlar.forEach((s,i)=>{uygula(i,son[i],false);denet(i).adim?.(son[i],true);uc(i,son[i],true)});return;}
 const n=parseInt(location.hash.slice(1))||1;goster(n-1,false,false);
 if(sorgu.has('adim'))document.body.classList.add('duragan');
 if(sorgu.has('adim'))for(let k=0;k<+sorgu.get('adim');k++)ileri();
 requestAnimationFrame(dongu);});
})();
