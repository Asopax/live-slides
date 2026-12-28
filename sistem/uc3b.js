/* Çevrimdışı 3B çizici. Eksenler: X ileri, Y sol, Z yukarı (metre).
   Uc.sahneler.ad=(t,adim,tuval)=>({kamera:{goz,hedef,fov},gok,arazi:{z,kay,olcek},izgara:{z,renk},taban:{...},golge:z,ucak:[{konum,yon:[sapma,yunuslama,yatış]°,olcek,kanatcik,elevator,dumen,vurgu,tel,alfa}],serit:[{n:[[x,y,z]..],renk,en,kesik,kay,alfa}]})
   HTML: <canvas data-sahne="ad">. */
window.Uc=(()=>{
const R=Math.PI/180,gc=document.createElement('canvas');let gl=null,ag=null;const sahneler={};
/* matris (sütun öncelikli) */
const carp=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];return o};
const cik=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vek=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nok=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],bir=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function kamera(k,o){const f=bir(cik(k.hedef,k.goz)),r=bir(vek(f,k.ust||[0,0,1])),u=vek(r,f),g=k.goz,yk=k.yakin||.05,uz=k.uzak||900,q=1/Math.tan((k.fov||30)*R/2);
 const V=new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-nok(r,g),-nok(u,g),nok(f,g),1]),P=new Float32Array([q/o,0,0,0,0,q,0,0,0,0,(uz+yk)/(yk-uz),-1,0,0,2*uz*yk/(yk-uz),0]);return{VP:carp(P,V),f,r,u,q,o,goz:g}}
function govde(u){const[y,p,r]=(u.yon||[0,0,0]).map(v=>v*R),s=u.olcek||1,k=u.konum||[0,0,0],cy=Math.cos(-y),sy=Math.sin(-y),cp=Math.cos(-p),sp=Math.sin(-p),cr=Math.cos(r),sr=Math.sin(r);
 const m=[[cy*cp,cy*sp*sr-sy*cr,cy*sp*cr+sy*sr],[sy*cp,sy*sp*sr+cy*cr,sy*sp*cr-cy*sr],[-sp,cp*sr,cp*cr]];return new Float32Array([m[0][0]*s,m[1][0]*s,m[2][0]*s,0,m[0][1]*s,m[1][1]*s,m[2][1]*s,0,m[0][2]*s,m[1][2]*s,m[2][2]*s,0,k[0],k[1],k[2],1])}
const GOK=`vec3 gokyuzu(vec3 d){float u=max(d.z,0.);vec3 c=mix(vec3(.86,.91,.94),vec3(.20,.45,.72),pow(smoothstep(0.,.75,u),.62));vec3 g=normalize(vec3(.55,.75,.42));float s=max(dot(d,g),0.);return c+vec3(1.,.86,.66)*(.22*pow(s,6.)+.5*pow(s,90.));}`;
const YUK=`float ks(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ks(i),ks(i+vec2(1,0)),f.x),mix(ks(i+vec2(0,1)),ks(i+vec2(1,1)),f.x),f.y);}
float yuk(vec2 p){float a=0.,g=.5;vec2 q=p*.021;for(int i=0;i<5;i++){a+=g*gr(q);q=mat2(1.6,1.2,-1.2,1.6)*q;g*=.47;}return a;}
float tepe(vec2 w,vec2 k){float h=yuk(w+k);float uz=smoothstep(uSirt.x,uSirt.y,w.y);return (h-.42)*7.+uz*uz*pow(h,1.7)*uSirt.z;}`;
const K={ucak:[`#version 300 es
in vec3 p;in vec3 n;in float k;uniform mat4 VP,M;uniform vec4 uKum;uniform float uYer;out vec3 b,w,nn;flat out int kk;
void main(){vec3 q=p*vec3(.00004);kk=int(k+.5);b=q;float s=sign(q.y);
if(kk==1&&q.x<-.12&&abs(q.y)>.42&&abs(q.y)<.74)q.z-=(-.12-q.x)*tan(uKum.x)*s;
if(kk==2&&q.x<-.90&&abs(q.y)>.045)q.z-=(-.90-q.x)*tan(uKum.y);
if(kk==3&&q.x<-.90&&q.z>.06)q.y-=(-.90-q.x)*tan(uKum.z);
vec4 e=M*vec4(q,1);if(uYer>-9e3){vec2 g=e.xy-vec2(.45,.62)*(e.z-uYer)*.55;e=vec4(g,uYer,1);}w=e.xyz;nn=mat3(M)*n;gl_Position=VP*e;}`,
`#version 300 es
precision highp float;in vec3 b,w,nn;flat in int kk;uniform vec3 uGoz;uniform vec4 uKum;uniform vec4 uStil;/*x:tel,y:kesim,z:alfa,w:parlaklık*/uniform vec3 uTel;uniform float uYer;out vec4 o;
vec3 cev(vec3 d){float u=d.z;vec3 c=mix(vec3(.05,.055,.065),vec3(.50,.55,.61),smoothstep(-.35,.12,u));c=mix(c,vec3(.17,.24,.33),smoothstep(.12,.95,u));
c+=vec3(1.,.97,.92)*2.6*smoothstep(.80,.90,dot(d,normalize(vec3(.35,.55,.76))));c+=vec3(.75,.87,1.)*1.15*smoothstep(.16,.05,abs(d.y+.42))*smoothstep(.05,.4,u);return c;}
void main(){if(uYer>-9e3){o=vec4(0,0,0,uStil.z);return;}
vec3 N=normalize(nn),V=normalize(uGoz-w);if(dot(N,V)<0.)N=-N;float fr=pow(1.-max(dot(N,V),0.),4.);
bool yz=(kk==1&&b.x<-.12&&abs(b.y)>.42&&abs(b.y)<.74)||(kk==2&&b.x<-.90&&abs(b.y)>.045)||(kk==3&&b.x<-.90&&b.z>.06);
if(uStil.x>.5){if(b.x>uStil.y)discard;vec2 g=kk==0||kk==4?vec2(b.x,atan(b.z+.02,b.y)*.09):kk==3?b.xz:b.xy;g/=.07;vec2 f=abs(fract(g-.5)-.5)/fwidth(g);float c=1.-min(min(f.x,f.y),1.);float a=c*.62+fr*.6+.09;o=vec4(uTel*(1.+c*.35),1.)*min(a,1.)*uStil.z;return;}
if(b.x<uStil.y)discard;
vec3 t=kk==4?vec3(.05,.06,.08):vec3(.40,.42,.45);float pr=kk==4?.55:.0;
float cam=kk==0?smoothstep(.004,-.004,abs(b.x-.235)-.095-.25*(b.z-.09))*smoothstep(.062,.070,b.z):0.;t=mix(t,vec3(.02,.05,.09),cam);pr+=.25*cam;if(kk==0)t=mix(t,vec3(.02,.16,.42),smoothstep(.006,.004,abs(b.z+.004)));
float iz=min(abs(abs(b.y)-.42),abs(abs(b.y)-.74)),ek=1e9;if(kk==1&&abs(b.y)>.415&&abs(b.y)<.745&&b.x<-.115)ek=min(b.x>-.125?abs(b.x+.12):1.,iz);if(kk==2&&abs(b.y)>.04)ek=abs(b.x+.90);if(kk==3&&b.z>.055)ek=abs(b.x+.90);
float px=length(fwidth(b));if(kk==1){t=mix(t,vec3(.02,.16,.42),smoothstep(-px,px,abs(b.y)-.76));t=mix(t,vec3(.95,.45,.05),smoothstep(px,-px,abs(abs(b.y)-.752)-.005));}if(kk==3)t=mix(t,vec3(.02,.16,.42),smoothstep(-px,px,b.z-.20));
if(yz)t=mix(t,vec3(.72,.045,.03),uKum.w);
vec3 L=normalize(vec3(.35,.55,.76));float d=max(dot(N,L),0.);vec3 am=mix(vec3(.30,.28,.26),vec3(.80,.90,1.02),N.z*.5+.5);
vec3 r=cev(reflect(-V,N));vec3 c=t*(am*1.15+d*2.6)+r*(.075+pr+.7*fr);c*=mix(1.,.25,smoothstep(.0022,.0008,ek));
c=1.-exp(-c*1.55*uStil.w);o=vec4(pow(c,vec3(.4545)),1.)*uStil.z;}`],
gok:[`#version 300 es
in vec2 p;out vec2 u;void main(){u=p;gl_Position=vec4(p,.9999,1);}`,`#version 300 es
precision highp float;in vec2 u;uniform vec3 F,Sg,Us;uniform vec2 Q;out vec4 o;${GOK}void main(){vec3 d=normalize(F+Sg*u.x*Q.x+Us*u.y*Q.y);o=vec4(gokyuzu(d),1);}`],
arazi:[`#version 300 es
in vec2 p;uniform mat4 VP;uniform vec4 uA;/*z,kayX,kayY,olcek*/uniform vec3 uSirt;out vec3 w,nn;out float h;${YUK}
void main(){vec2 q=sign(p)*pow(abs(p),vec2(1.7))*uA.w;vec2 k=uA.yz;float e=.6;h=tepe(q,k);nn=normalize(vec3(h-tepe(q+vec2(e,0),k),h-tepe(q+vec2(0,e),k),e));w=vec3(q,uA.x+h);gl_Position=VP*vec4(w,1);}`,`#version 300 es
precision highp float;in vec3 w,nn;in float h;uniform vec3 uGoz;uniform vec4 uA;uniform float uSis;out vec4 o;${GOK}${YUK.split('float yuk')[0]}
void main(){vec3 N=normalize(nn),L=normalize(vec3(.55,.75,.42));vec2 q=w.xy+uA.yz;float uk=length(w-uGoz),ya=exp(-uk*.012);float n1=gr(q*.9),n2=gr(q*3.1+7.),n3=gr(q*.16+3.);N=normalize(N+vec3(n1-.5+(n2-.5)*.6,gr(q*.9+19.)-.5+(gr(q*3.1+31.)-.5)*.6,0.)*.42*ya);float d=max(dot(N,L),0.);float dik=smoothstep(.93,.72,N.z);
vec3 c=mix(vec3(.36,.46,.27),vec3(.68,.62,.40),smoothstep(-2.,5.,h));c=mix(c,vec3(.43,.38,.33),dik);c=mix(c,vec3(.93,.94,.95),smoothstep(17.,24.,h)*smoothstep(.55,.8,N.z));
c*=.84+.32*n3+.24*(n2-.5)*ya;c=mix(c,c*vec3(.62,.78,.55),smoothstep(.56,.70,gr(q*.33+11.))*(1.-dik)*.8*smoothstep(.55,.12,max(fwidth(q.x),fwidth(q.y))*.33));c*=mix(vec3(.40,.47,.58),vec3(1.42,1.30,1.12),d);
vec3 v=w-uGoz;float m=length(v);vec3 s=gokyuzu(normalize(vec3(v.xy,max(v.z,0.)+.01)));c=mix(c,s,1.-exp(-pow(m*uSis,1.6)));o=vec4(c,1);}`],
duz:[`#version 300 es
in vec2 p;uniform mat4 VP;uniform vec4 uY;/*x0,x1,y0,y1*/uniform float uZ;out vec3 w;out vec2 u;void main(){u=p*.5+.5;w=vec3(mix(uY.x,uY.y,u.x),mix(uY.z,uY.w,u.y),uZ);gl_Position=VP*vec4(w,1);}`,`#version 300 es
precision highp float;in vec3 w;in vec2 u;uniform vec4 uR;uniform vec4 uI;/*aralık,solma r,dolgu,kay*/uniform vec2 uM;out vec4 o;
void main(){vec2 g=(w.xy+vec2(uI.w,0))/uI.x,f=abs(fract(g-.5)-.5)/fwidth(g);float c=1.-min(min(f.x,f.y),1.);float s=1.-smoothstep(uI.y*.35,uI.y,length(w.xy-uM));vec2 k=min(u,1.-u)/fwidth(u);float ke=1.-smoothstep(1.,2.5,min(k.x,k.y));o=vec4(uR.rgb,1.)*uR.a*max((c*.8+uI.z)*s,uI.z>.0?ke:0.);}`],
serit:[`#version 300 es
in vec3 p;in vec2 s;uniform mat4 VP;out vec2 u;void main(){u=s;gl_Position=VP*vec4(p,1);}`,`#version 300 es
precision highp float;in vec2 u;uniform vec4 uR;uniform vec4 uD;/*periyot,doluluk,kay,uç solması*/uniform float uU;out vec4 o;
void main(){float a=1.-pow(abs(u.y),3.);if(uD.x>0.){float f=fract((u.x-uD.z)/uD.x);a*=smoothstep(0.,.06,f)*(1.-smoothstep(uD.y-.06,uD.y,f));}if(uD.w>0.)a*=smoothstep(0.,uD.w,u.x)*smoothstep(0.,uD.w,uU-u.x);o=vec4(uR.rgb,1.)*uR.a*a;}`],
perv:[`#version 300 es
in vec2 p;uniform mat4 VP,M;out vec2 u;void main(){u=p;gl_Position=VP*M*vec4(.655,p*.17,1);}`,`#version 300 es
precision highp float;in vec2 u;uniform float uT,uAl;out vec4 o;void main(){float r=length(u);if(r>1.||r<.1)discard;float a=atan(u.y,u.x)+uT;float k=pow(abs(cos(a)),14.);float al=(.10+.42*k)*smoothstep(1.,.96,r);o=vec4(vec3(.13,.14,.16),1.)*al*uAl;}`]};
const prog={};
function kur(){gl=gc.getContext('webgl2',{alpha:true,antialias:true,stencil:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)return false;
 for(const ad in K){const P=gl.createProgram();K[ad].forEach((k,i)=>{const s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(s,k);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3B '+ad+': '+gl.getShaderInfoLog(s));gl.attachShader(P,s)});
  ['p','n','k','s'].forEach((a,i)=>gl.bindAttribLocation(P,i,a));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error('3B '+ad+': '+gl.getProgramInfoLog(P));const u={};for(let i=0;i<gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i++){const x=gl.getActiveUniform(P,i);u[x.name]=gl.getUniformLocation(P,x.name)}prog[ad]={P,u};}
 const ham=document.getElementById('model3b');if(ham){const b=Uint8Array.from(atob(ham.textContent.trim()),c=>c.charCodeAt(0)),dv=new DataView(b.buffer),nv=dv.getUint32(0,true),ni=dv.getUint32(4,true);ag=yap(b.subarray(8,8+nv*10),()=>{at(0,3,gl.SHORT,false,10,0);at(1,3,gl.BYTE,true,10,6);at(2,1,gl.UNSIGNED_BYTE,false,10,9)},b.slice(8+nv*10));ag.n=ni;}
 kare2=yap(new Float32Array([-1,-1,1,-1,-1,1,1,1]),()=>at(0,2,gl.FLOAT,false,8,0));
 const G=260,v=[],ix=[];for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)v.push(i/G*2-1,j/G*2-1);for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=j*(G+1)+i;ix.push(a,a+1,a+G+1,a+1,a+G+2,a+G+1)}
 yer=yap(new Float32Array(v),()=>at(0,2,gl.FLOAT,false,8,0),new Uint32Array(ix));yer.n=ix.length;
 sb=gl.createBuffer();sv=gl.createVertexArray();gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);at(0,3,gl.FLOAT,false,20,0);at(3,2,gl.FLOAT,false,20,12);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);return true;}
let kare2,yer,sb,sv;const at=(i,n,t,k,a,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,k,a,o)};
function yap(d,f,ix){const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);f();if(ix){const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW)}return{v}}
const kul=(ad,VP)=>{const x=prog[ad];gl.useProgram(x.P);gl.uniformMatrix4fv(x.u.VP,false,VP);return x.u};
const rgb=(r,a=1)=>{if(Array.isArray(r))return[...r,a];const n=parseInt(r.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255,a]};
function serit(r,C){const N=r.n,v=[];let u=0;for(let i=0;i<N.length;i++){const a=N[Math.max(0,i-1)],b=N[Math.min(N.length-1,i+1)],t=cik(b,a),y=bir(vek(t,cik(C.goz,N[i]))),e=(r.en||.01)/2*(r.ince?Math.min(1,.15+i/N.length):1);if(i)u+=Math.hypot(...cik(N[i],N[i-1]));for(const s of[-1,1])v.push(N[i][0]+y[0]*e*s,N[i][1]+y[1]*e*s,N[i][2]+y[2]*e*s,u,s);}
 const U=kul('serit',C.VP);gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STREAM_DRAW);gl.uniform4fv(U.uR,rgb(r.renk||'#2c7fb8',r.alfa??1));gl.uniform4f(U.uD,r.kesik||0,r.dolu||.55,r.kay||0,r.uc||0);gl.uniform1f(U.uU,u);gl.drawArrays(gl.TRIANGLE_STRIP,0,N.length*2)}
function ciz(c,S,t){if(gl===null)try{gl=kur()?gl:undefined}catch(e){gl=undefined;setTimeout(()=>{throw e})}if(!gl){c.classList.add('yok3b');return;}
 const kt=Math.max(1,Math.min(2,(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--olcek'))||1)*devicePixelRatio)),W=Math.round(c.clientWidth*kt),H=Math.round(c.clientHeight*kt);if(!W||!H)return;if(c.width!==W||c.height!==H){c.width=W;c.height=H}if(gc.width<W||gc.height<H){gc.width=Math.max(gc.width,W);gc.height=Math.max(gc.height,H)}
 const C=kamera(S.kamera,W/H);c._k=C;gl.viewport(0,gc.height-H,W,H);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,gc.height-H,W,H);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.disable(gl.CULL_FACE);
 if(S.gok){gl.disable(gl.DEPTH_TEST);const U=prog.gok.u;gl.useProgram(prog.gok.P);gl.uniform3fv(U.F,C.f);gl.uniform3fv(U.Sg,C.r);gl.uniform3fv(U.Us,C.u);gl.uniform2f(U.Q,C.o/C.q,1/C.q);gl.bindVertexArray(kare2.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 if(S.arazi){const a=S.arazi,U=kul('arazi',C.VP);gl.uniform4f(U.uA,a.z,...(a.kay||[0,0]),a.olcek||260);gl.uniform3fv(U.uSirt,a.sirt||[40,190,60]);gl.uniform3fv(U.uGoz,C.goz);gl.uniform1f(U.uSis,a.sis||.0042);gl.bindVertexArray(yer.v);gl.drawElements(gl.TRIANGLES,yer.n,gl.UNSIGNED_INT,0)}
 const duz=(d,dol)=>{const U=kul('duz',C.VP),m=d.merkez||[0,0];gl.uniform4fv(U.uY,d.alan||[m[0]-d.r,m[0]+d.r,m[1]-d.r,m[1]+d.r]);gl.uniform1f(U.uZ,d.z);gl.uniform4fv(U.uR,rgb(d.renk||'#5f7183',d.alfa??.5));gl.uniform4f(U.uI,d.aralik||.25,d.solma||d.r,dol,d.kay||0);gl.uniform2fv(U.uM,m);gl.depthMask(false);gl.bindVertexArray(kare2.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true)};
 if(S.izgara)duz(S.izgara,0);
 const uc=(u,yer,tel)=>{if(!ag)throw Error('3B uçak için deste ayarına "model":"ornek_ucak.bin" yaz');const U=kul('ucak',C.VP),s=u.tel;gl.uniformMatrix4fv(U.M,false,govde(u));gl.uniform4f(U.uKum,(u.kanatcik||0)*R,(u.elevator||0)*R,(u.dumen||0)*R,u.vurgu||0);gl.uniform4f(U.uStil,tel?1:0,s===true?(tel?99:99):typeof s==='number'?s:tel?-99:-99,yer>-9e3?.26*(u.alfa??1):u.alfa??1,u.isik||1);gl.uniform3fv(U.uTel,rgb(u.renk||'#2c7fb8').slice(0,3));gl.uniform1f(U.uYer,yer);gl.uniform3fv(U.uGoz,C.goz);gl.bindVertexArray(ag.v);gl.drawElements(gl.TRIANGLES,ag.n,gl.UNSIGNED_SHORT,0)};
 (S.ucak||[]).forEach(u=>{if(S.golge!==undefined&&u.golge!==false){gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);gl.depthMask(false);uc(u,S.golge);gl.depthMask(true);gl.disable(gl.STENCIL_TEST)}});
 (S.ucak||[]).forEach(u=>{if(u.tel!==true)uc(u,-1e4)});
 gl.depthMask(false);(S.serit||[]).filter(r=>!r.on).forEach(r=>serit(r,C));gl.depthMask(true);
 (S.ucak||[]).forEach(u=>{if(u.tel!==undefined){gl.depthMask(false);uc(u,-1e4,true);gl.depthMask(true)}if(u.pervane!==false){const U=kul('perv',C.VP);gl.uniformMatrix4fv(U.M,false,govde(u));gl.uniform1f(U.uT,t*31);gl.uniform1f(U.uAl,u.alfa??1);gl.depthMask(false);gl.bindVertexArray(kare2.v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true)}});
 if(S.taban)duz(S.taban,.16);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);(S.serit||[]).filter(r=>r.on).forEach(r=>serit(r,C));gl.depthMask(true);
 const x=c.getContext('2d');x.clearRect(0,0,W,H);x.drawImage(gc,0,0,W,H,0,0,W,H);}
/* dünya noktası -> tuvaldeki yer (css pikseli) */
function yer2(c,p){const m=c._k?.VP;if(!m)return[0,0];const q=[0,1,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);return[(q[0]/q[2]*.5+.5)*c.clientWidth,(.5-q[1]/q[2]*.5)*c.clientHeight]}
function slayt(s,t,adim,hepsi){s.querySelectorAll('canvas[data-sahne]').forEach(c=>{if(!hepsi&&c.closest('.gizli'))return;const f=sahneler[c.dataset.sahne];if(!f)throw Error('3B sahne yok: '+c.dataset.sahne);const S=f(t,adim,c);ciz(c,S,t);S.sonra?.(c)})}
return{sahneler,slayt,ciz,yer:yer2,var:()=>!!gl}})();

/* sahne yardımcıları: k kamera, dizi nokta dizisi, kar karışım, yum yumuşak 0-1, hava akış çizgileri */
window.Y3={k:(goz,hedef=[0,0,0],fov=30,ek={})=>({goz,hedef,fov,...ek}),
 dizi:(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n)),kar:(p,q,u)=>p+(q-p)*u,yum:u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u)),
 hava:(faz,hiz,al,Y,Z,o={})=>Y.flatMap(y=>Z.map(z=>({n:Y3.dizi(60,u=>{const x=1.5-u*3.3,k=Math.abs(y)<.8?1:.25,a=al*Math.PI/180;return[x,y,z+k*(Math.sign(z)*.055*Math.exp(-(((x+.05)/.26)**2))*Math.exp(-Math.abs(z)*4)+(.03+a*.7)*(Math.exp(-(((x-.35)/.4)**2))*.35-Math.max(0,-x-.1)*.55)*Math.exp(-Math.abs(z)*1.6))]}),renk:o.renk||'#ffffff',en:o.en||.009,kesik:.34+hiz*.012,dolu:.66,kay:faz+y*3.1+z*5.7,uc:.7,alfa:o.alfa??.8})))};
