// Wszystkie modele gry: słoń, przedmioty, budynki. Jeden wspólny obrazek z wzorami (atlas) = mało pracy dla telefonu.
import * as T from 'three';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
import DATA from './elephant-data.js';

// ---------- wyginanie świata (zakręty i zjazdy) ----------
export const bend={value:new T.Vector2(0,0)};
const PROJ='#include <project_vertex>\n{float q=max(0.,-mvPosition.z-15.);mvPosition.xy+=uBend*q*q;gl_Position=projectionMatrix*mvPosition;}';
export function bendy(m,gloss){m.onBeforeCompile=s=>{s.uniforms.uBend=bend;
  s.vertexShader='uniform vec2 uBend;'+(gloss?'attribute float gl;varying float vGl;':'')+'\n'+s.vertexShader.replace('#include <project_vertex>',PROJ+(gloss?'vGl=gl;':''));
  if(gloss)s.fragmentShader='varying float vGl;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.78,.2,vGl);')};
  m.customProgramCacheKey=()=>'bend'+(gloss?1:0);return m}

// dziura w kształcie słonia: piksele ściany i drzwi w tym miejscu po prostu się nie rysują. x: środek, y: wielkość, z: włączona
export const holeU={value:new T.Vector3(0,.8,0)};
export function holey(m){const b=m.onBeforeCompile;m.onBeforeCompile=s=>{b(s);s.uniforms.uHole=holeU;
  s.vertexShader='varying vec2 vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=vec2((modelMatrix*vec4(position,1.)).x,position.y);');
  s.fragmentShader=`varying vec2 vH;uniform vec3 uHole;
float el(vec2 p,float x,float y,float a,float b){return length((p-vec2(x,y))/vec2(a,b));}
float eleph(vec2 p){p.x=abs(p.x);return min(min(el(p,0.,1.42,1.16,1.05),el(p,1.42,1.85,.66,.62)),min(el(p,.52,.42,.4,.5),el(p,0.,2.5,.12,.34)));}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
if(uHole.z>.5){vec2 p=vec2(vH.x-uHole.x,vH.y-.05)/uHole.y;float a=atan(p.y-1.3,p.x),d=eleph(p)+.05*abs(fract(a*5.5)-.5)+.03*sin(a*23.);if(d<1.)discard;if(d<1.1)diffuseColor.rgb=vec3(1.,.9,.74);}`)};
 m.side=T.DoubleSide;m.customProgramCacheKey=()=>'holey';return m}

// ---------- atlas wzorów i kolorów ----------
const COL={white:'#ffffff',cream:'#fff6e6',blue:'#3568c9',teal:'#3dbfae',gold:'#ffc21f',pig:'#ffb83a',wood:'#b8713f',wood2:'#83492a',red:'#ec6248',ink:'#2b2140',mint:'#a9dcc3',mint2:'#6fb79a',green:'#2f8a72',green2:'#3fa487',stone:'#77748a',stone2:'#55526a',steel:'#8d9bb0',steel2:'#4d596e',leaf:'#58b368',pot:'#e0784f',card:'#dca668',card2:'#c48a4c',bill:'#8fd6a0',butter:'#ffe25e',ball:'#7d4bd0',butter2:'#ffd23a',foil:'#dfe9f5',brown:'#a4513c',brown2:'#bd6a50',sky:'#9cc7ef',sky2:'#5f93d6',pink:'#ff9db0',screen:'#bff3ff'};
const names=Object.keys(COL),PAT=['wave','dots','flower','inv','orange','no'];
const uvOf={};
export function eleIcon(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#2e2a3a';const E=(a,b,p,q)=>{c.beginPath();c.ellipse(a,b,p,q,0,0,7);c.fill()};E(38,-2,92,66);E(-62,-30,54,52);for(const q of[-28,14,62,98])c.fillRect(q,30,32,78);c.strokeStyle='#2e2a3a';c.lineCap='round';c.lineWidth=27;c.beginPath();c.moveTo(-98,-22);c.bezierCurveTo(-128,20,-112,78,-138,84);c.stroke();c.lineWidth=9;c.beginPath();c.moveTo(126,-16);c.quadraticCurveTo(152,10,142,44);c.stroke();c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.ellipse(-36,-26,34,42,.2,-1.7,2.5);c.stroke();c.restore()}
export function makeAtlas(){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
 const pat=(i,bg,fg,f)=>{g.save();g.beginPath();g.rect(i%2*512,(i>>1)*256,512,256);g.clip();g.translate(i%2*512,(i>>1)*256);g.fillStyle=bg;g.fillRect(0,0,512,256);g.fillStyle=g.strokeStyle=fg;f();g.restore()};
 const wave=()=>{g.lineWidth=11;g.beginPath();for(let x=-8;x<=520;x+=6)g.lineTo(x,128+20*Math.sin(x/512*6.283*7));g.stroke();g.fillRect(0,66,512,11);g.fillRect(0,182,512,11)};
 const dots=()=>{for(let y=0;y<4;y++)for(let x=-1;x<9;x++){g.beginPath();g.arc((x+(y%2)/2+.25)*64,38+y*61,15,0,7);g.fill()}};
 pat(0,'#fff',COL.blue,wave);pat(1,'#fff',COL.blue,dots);
 pat(2,'#fff',COL.blue,()=>{for(let x=0;x<5;x++){const cx=(x+.5)*102.4;g.fillStyle=COL.blue;for(let i=0;i<5;i++){const a=i*1.2566;g.beginPath();g.arc(cx+Math.cos(a)*23,128+Math.sin(a)*23,14,0,7);g.fill()}g.fillStyle=COL.gold;g.beginPath();g.arc(cx,128,12,0,7);g.fill()}g.fillStyle=COL.blue;g.fillRect(0,38,512,11);g.fillRect(0,206,512,11)});
 pat(3,COL.blue,'#fff',dots);pat(4,'#ffe9d6','#ff6a3d',()=>{wave();g.fillRect(0,20,512,16);g.fillRect(0,220,512,16)});
 pat(5,'#fff','#e5322d',()=>{g.translate(128,128);g.scale(.49,.49);eleIcon(g,0,6,1);g.lineWidth=46;g.beginPath();g.arc(0,0,214,0,7);g.stroke();g.beginPath();g.moveTo(-150,-150);g.lineTo(150,150);g.stroke()});
 names.forEach((n,i)=>{const x=i%16*64,y=768+(i>>4)*64;g.fillStyle=COL[n];g.fillRect(x,y,64,64);uvOf[n]=[(x+32)/1024,1-(y+32)/1024]});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}

// ---------- budowniczy: skleja części w jedną siatkę ----------
const q0=new T.Quaternion,e0=new T.Euler,v0=new T.Vector3,v1=new T.Vector3;
class Build{constructor(){this.P=[];this.N=[];this.U=[];this.G=[];this.I=[]}
 add(g,c,p=[0,0,0],r=[0,0,0],s=1,gloss=0){const m=new T.Matrix4().compose(v0.set(...p),q0.setFromEuler(e0.set(...r)),Array.isArray(s)?v1.set(...s):v1.set(s,s,s)),nm=new T.Matrix3().getNormalMatrix(m),a=g.attributes,b=this.P.length/3,v=new T.Vector3,pi=PAT.indexOf(c);
  for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m);this.P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();this.N.push(v.x,v.y,v.z);
   if(pi>=0){const k=pi===5?.5:1;this.U.push((pi%2+.004+.992*k*Math.min(1,a.uv.getX(i)))/2,1-((pi>>1)+.01+.98*(1-a.uv.getY(i)))/4)}else this.U.push(...uvOf[c]);this.G.push(gloss)}
  const n=g.index?g.index.count:a.position.count;for(let i=0;i<n;i++)this.I.push(b+(g.index?g.index.getX(i):i));return this}
 box(w,h,d,c,p,r,gl=0,rad=.05){return this.add(new RoundedBoxGeometry(w,h,d,1,Math.min(rad,w/2.1,h/2.1,d/2.1)),c,p,r,1,gl)}
 cyl(a,b,h,c,p,r,gl=0,n=14){return this.add(new T.CylinderGeometry(a,b,h,n),c,p,r,1,gl)}
 sph(c,p,s,gl=0,r,n=14){return this.add(new T.SphereGeometry(1,n,Math.ceil(n*.7)),c,p,r,s,gl)}
 get geo(){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.U,2));g.setAttribute('gl',new T.Float32BufferAttribute(this.G,1));g.setIndex(this.I);return g}}
const B=()=>new Build,sm=(p,n=7)=>new T.SplineCurve(p.map(a=>new T.Vector2(...a))).getPoints(n).map(v=>new T.Vector2(Math.max(v.x,0),v.y));
const PV=sm([[0,0],[.22,0],[.36,.3],[.3,.62],[.13,.82],[.13,.95],[.2,1.04]],9),P2=sm([[0,0],[.2,0],[.27,.16],[.3,.5],[.24,.72],[.27,.8]]),PP=sm([[0,0],[.18,.01],[.34,.05],[.42,.1]],4),PC=sm([[0,0],[.12,.01],[.2,.12],[.23,.32]],5);
// naczynia mają grubość, więc nie trzeba rysować ich od środka
const lathe=(p,n=15,a=0,l=Math.PI*2)=>new T.LatheGeometry([...p,...[...p].reverse().filter((v,i,a)=>i%3===0||i===a.length-1).map(v=>new T.Vector2(Math.max(0,v.x-.022),v.y+(v.y<.05?.03:0)))],n,a,l);
const L={v:lathe(PV),v2:lathe(P2),p:lathe(PP,16),c:lathe(PC,12)},HN=new T.TorusGeometry(.09,.03,6,12);
function ware(b,k,pat,p=[0,0,0],r=[0,0,0],s=1){const M=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(s,s,s)),sub=B();
 if(k==='t'){sub.sph(pat,[0,.3,0],[.34,.3,.34],1,undefined,14);sub.sph(pat,[0,.63,0],.065,1,undefined,8);const c=new T.CatmullRomCurve3([[.28,.25,0],[.48,.35,0],[.58,.55,0]].map(a=>new T.Vector3(...a)));sub.add(new T.TubeGeometry(c,6,.06,8),'white',undefined,undefined,1,1);sub.add(new T.TorusGeometry(.17,.04,6,14),'white',[-.36,.33,0],undefined,1,1)}
 else{sub.add(L[k],pat,undefined,undefined,1,1);if(k==='c')sub.add(HN,'white',[.25,.18,0],undefined,1,1)}
 const nm=new T.Matrix3().getNormalMatrix(M),o=b.P.length/3,v=new T.Vector3;for(let i=0;i<sub.P.length;i+=3){v.fromArray(sub.P,i).applyMatrix4(M);b.P.push(v.x,v.y,v.z);v.fromArray(sub.N,i).applyMatrix3(nm).normalize();b.N.push(v.x,v.y,v.z)}b.U.push(...sub.U);b.G.push(...sub.G);for(const i of sub.I)b.I.push(i+o);return b}
const W=(k,pat,s)=>ware(B(),k,pat,undefined,undefined,s).geo;

export function makeProps(){const pi=Math.PI,o={};
 o.cup=W('c','wave',1.9);o.cup2=W('c','dots',1.9);o.pot=W('t','wave',1.35);o.pot2=W('t','dots',1.35);o.vase=W('v','flower',1.4);o.vase2=W('v2','inv',1.5);o.vaseO=W('v','orange',1.65);
 {const b=B();for(let i=0;i<7;i++)ware(b,'p',['dots','wave','flower'][i%3],[Math.sin(i*2)*.05,i*.1,Math.cos(i*3)*.05],[0,i,0],1.35);o.plates=b.geo}
 {const b=B();for(let i=0;i<4;i++)ware(b,'c',['wave','dots','orange','inv'][i],[Math.sin(i*1.4)*.09,i*.42,0],[0,i*1.3,Math.sin(i*1.3)*.1],1.5);o.tower=b.geo}
 o.chair=(()=>{const b=B(),c='red';b.box(.9,.12,.85,c,[0,.8,0]);for(const x of[-.36,.36]){for(const z of[-.33,.33])b.box(.12,.8,.12,c,[x,.4,z]);b.box(.12,1,.12,c,[x,1.3,-.36])}b.box(.8,.18,.1,c,[0,1.68,-.36]);b.box(.8,.12,.08,c,[0,1.32,-.36]);return b.geo})();
 o.carton=B().box(.95,.75,.85,'card',[0,.375,0],undefined,0,.03).box(.2,.77,.87,'card2',[0,.376,0],undefined,0,.01).geo;
 o.sign=B().box(.12,1.5,.12,'wood',[0,.75,0]).cyl(.42,.46,.1,'wood2',[0,.05,0]).add(new T.CylinderGeometry(.74,.74,.07,28),'white',[0,1.85,0],[pi/2,0,0]).add(new T.CircleGeometry(.68,28),'no',[0,1.85,.045]).geo;
 const shelf=(a)=>{const b=B();b.box(.1,3.5,2.3,'wood2',[.42,1.75,0],undefined,0,.01);for(const k of[-1.13,1.13])b.box(.95,3.55,.12,'wood',[0,1.77,k]);let n=a;for(const y of[.15,1.25,2.35,3.5]){b.box(.97,.12,2.3,'wood',[0,y,0]);for(let i=0;i<3;i++){n=(n*16807+11)%2147483647;const k=['v','v2','c','p','t','v'][n%6],p=['wave','dots','flower','inv','orange','wave','dots'][(n>>4)%7];ware(b,k,p,[-.08,y+.07+(k==='p'?.43:0),-.72+i*.72],k==='p'?[0,0,1.25]:[0,(n>>7)%5*.3,0],k==='v'?.9:k==='t'?.85:1.1)}}return b.geo};
 o.shelf=shelf(77);o.shelf2=shelf(4242);
 {const b=B();b.box(2.1,1.5,.9,'sky2',[0,.75,0]);for(const x of[-.5,.5]){b.box(.85,1.1,.06,'sky',[x,.78,.46]);b.sph('gold',[x*.3,.8,.52],.07,1,undefined,8)}b.box(2.3,.14,1.05,'cream',[0,1.55,0]);ware(b,'t','orange',[-.6,1.62,0],[0,.4,0],1.2);ware(b,'v','flower',[.15,1.62,0],[0,0,0],1.2);ware(b,'v2','inv',[.75,1.62,0],[0,0,0],1.1);o.kredens=b.geo}
 {const b=B();b.box(2.5,1.45,1.15,'stone',[0,.72,0],undefined,.2,.12);b.box(2.75,.26,1.35,'stone2',[0,1.5,0],undefined,.45,.1);b.box(2.65,.22,1.3,'stone2',[0,.11,0],undefined,.2);o.lada=b.geo}
 const column=(a,b2)=>{const b=B();b.cyl(.5,.56,4.6,a,[0,2.4,0],undefined,.35,18);b.box(1.5,.34,1.5,b2,[0,.17,0],undefined,.3);b.box(1.35,.22,1.35,b2,[0,.44,0],undefined,.3);b.box(1.45,.36,1.45,b2,[0,4.7,0],undefined,.3);return b.geo};o.filar=column('stone','stone2');
 {const b=B();b.sph('pig',[0,.5,0],[.45,.42,.55],.75,undefined,18);b.cyl(.15,.16,.16,'pig',[0,.5,.56],[pi/2,0,0],.6);for(const s of[-1,1]){b.sph('ink',[s*.06,.5,.645],[.03,.05,.01],0,undefined,6);b.sph('white',[s*.17,.7,.42],[.1,.12,.06],.3,undefined,10);b.sph('ink',[s*.17,.7,.475],.05,.5,undefined,8);b.add(new T.ConeGeometry(.13,.22,10),'pig',[s*.27,.92,.15],[.2,0,-s*.3],1,.6);for(const z of[-.3,.3])b.cyl(.1,.1,.26,'pig',[s*.24,.13,z],undefined,.6,10)}b.box(.06,.03,.28,'ink',[0,.92,-.02]);o.pig=b.geo;o.pig.scale(1.5,1.5,1.5)}
 {const b=B();b.cyl(.34,.26,.5,'pot',[0,.25,0],undefined,.3);for(let i=0;i<8;i++){const a=i*2.4,t=.45+(i%3)*.22;b.sph(i%2?'leaf':'green2',[Math.sin(a)*t*.55,.72+(i%4)*.2,Math.cos(a)*t*.55],[.13,.48,.05],.1,[Math.cos(a)*t,a,-Math.sin(a)*t],8)}o.plant=b.geo}
 {const b=B();for(const x of[-.75,.75]){b.cyl(.06,.06,1.05,'gold',[x,.55,0],undefined,.8,10);b.cyl(.26,.3,.08,'gold',[x,.04,0],undefined,.8);b.sph('gold',[x,1.12,0],.1,.8,undefined,8)}b.add(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-.75,.98,0),new T.Vector3(0,.5,0),new T.Vector3(.75,.98,0)),10,.05,6),'red',undefined,undefined,1,.2);o.rope=b.geo}
 {const b=B();for(let i=0;i<9;i++){const x=(i%3-1)*.5*(i>5?.5:1),y=i<6?.14+(i<3?0:.27):.68,z=i<3?-.2:i<6?.2:0;b.box(.48,.25,.34,'bill',[x,i<3?.14:y,z],[0,(i%2)*.12,0],0,.02);b.box(.14,.26,.35,'cream',[x,i<3?.14:y,z],[0,(i%2)*.12,0],0,.01)}o.cash=b.geo}
 {const b=B();b.box(1.25,2.3,.95,'sky2',[0,1.15,0],undefined,.25,.1);b.box(1.3,.34,1,'gold',[0,2.2,0],undefined,.3,.08);b.box(.85,.55,.06,'screen',[0,1.5,.48],undefined,.7);b.box(.9,.1,.3,'steel',[0,1.1,.55]);b.box(.6,.1,.06,'ink',[0,.75,.49]);b.box(.45,.02,.25,'bill',[0,.76,.6]);o.atm=b.geo}
 {const b=B();b.box(2.2,.14,1.05,'wood',[0,1.12,0]);b.box(.5,1.05,.95,'wood2',[-.75,.53,0]);b.box(.5,1.05,.95,'wood2',[.75,.53,0]);b.box(1.1,.7,.06,'wood2',[0,.72,-.4]);b.cyl(.05,.05,.5,'gold',[-.7,1.4,-.1],undefined,.7,8);b.add(new T.CylinderGeometry(.13,.3,.28,14,1),'green',[-.7,1.68,-.1],undefined,1,.3);for(let i=0;i<4;i++)b.box(.6,.07,.42,i%2?'cream':'white',[.45,1.23+i*.07,0],[0,i*.15,0],0,.01);o.desk=b.geo}
 {const b=B();b.box(1.7,1.8,1.35,'steel2',[0,.98,0],undefined,.45,.12);b.box(1.35,1.4,.1,'stone2',[0,1,.68],undefined,.5,.05);b.add(new T.TorusGeometry(.27,.05,8,20),'steel',[.1,1.05,.82],undefined,1,.8);for(let i=0;i<3;i++)b.box(.56,.07,.07,'steel',[.1,1.05,.82],[0,0,i*1.047],.8);b.cyl(.14,.14,.1,'steel',[-.42,1.05,.76],[pi/2,0,0],.8);for(const x of[-.6,.6])b.box(.3,.14,1.2,'ink',[x,.07,0]);o.safe=b.geo}
 {const b=B();b.add(new T.SphereGeometry(1,30,22),'ball',undefined,undefined,1,1);b.add(new T.TorusGeometry(.965,.07,10,40),'cream',undefined,[0,.5,0],1,.9);for(const[a,c]of[[-.2,.3],[.2,.3],[0,-.08]]){const v=new T.Vector3(a+.62,c+.3,.75).normalize().multiplyScalar(.955);b.sph('ink',[v.x,v.y,v.z],.1,.2,undefined,10)}o.ball=b.geo}
 o.butter=B().cyl(.95,.8,.1,'white',[0,.06,0],undefined,.9,24).box(1.25,.5,.66,'butter',[0,.38,0],undefined,.55,.1).box(.5,.56,.72,'foil',[-.42,.38,0],undefined,.6,.08).box(.14,.3,.62,'butter2',[.78,.27,.02],[0,0,-.5],.55,.05).geo;o.smear=B().add(new T.SphereGeometry(1,12,6),'butter',[0,.02,0],undefined,[.5,.03,.75],.8).geo;o.plaster=B().add(new T.DodecahedronGeometry(.34),'cream').geo;
 o.ladder=(()=>{const b=B();for(const s of[-1,1]){b.box(.11,3.1,.16,'wood',[s*.55,1.5,.55],[-.28,0,0]);b.box(.09,3.05,.12,'wood2',[s*.5,1.5,-.5],[.3,0,0])}for(let i=0;i<5;i++)b.box(1.1,.09,.28,'wood',[0,.45+i*.52,.83-i*.145]);b.box(1.25,.13,.75,'wood',[0,3,.05]);return b.geo})();
 o.bird=(()=>{const b=B();b.sph('steel',[0,.3,0],[.2,.2,.3],.1);b.sph('steel2',[0,.55,.18],.14,.4,undefined,10);b.add(new T.ConeGeometry(.045,.13,8),'gold',[0,.53,.36],[pi/2,0,0]);for(const s of[-1,1]){b.sph('gold',[s*.1,.6,.25],.05,.5,undefined,8);b.sph('ink',[s*.125,.6,.27],.028,.5,undefined,6);b.cyl(.015,.015,.16,'red',[s*.08,.08,0],undefined,0,6)}b.box(.16,.05,.3,'steel2',[0,.27,-.35],[.2,0,0]);return b.geo})();
 // odłamki
 o.shard=B().add(lathe(P2.slice(1,6),5,0,1.15),'wave',[0,-.35,-.25],undefined,1,.9).geo;o.shardB=B().add(lathe(PP.slice(1),5,0,1.3),'inv',[-.1,0,-.25],undefined,1.2,.9).geo;o.shardO=B().add(lathe(PV.slice(1,7),5,0,1.1),'orange',[0,-.45,-.25],undefined,1,.9).geo;
 o.plank=B().box(1.1,.1,.28,'wood',undefined,undefined,0,.02).geo;o.chip=B().box(.42,.1,.2,'card2',undefined,undefined,0,.02).geo;o.coin=B().cyl(.2,.2,.06,'gold',undefined,undefined,.7,16).geo;o.bill=B().box(.5,.02,.26,'bill',undefined,undefined,0,.005).geo;o.leafy=B().sph('leaf',undefined,[.1,.3,.03],.1,undefined,7).geo;o.metal=B().box(.5,.35,.08,'sky2',undefined,undefined,.3,.03).geo;o.stoney=B().add(new T.DodecahedronGeometry(.3),'stone').geo;
 return o}

// ---------- ściany ----------
export function makeWalls(){const mk=(a,b,c,d)=>{const k=B();k.box(.3,5.6,4,a,[0,2.8,0],undefined,0,.01);k.box(.36,.5,4,b,[0,.25,0],undefined,0,.01);k.box(.36,.2,4,c,[0,5.5,0],undefined,0,.01);k.box(.34,2.2,2.9,d,[-.02,3.6,0],undefined,0,.04);return k.geo};return{sklep:mk('card','pot','wood','card2'),bank:mk('mint','green2','cream','mint2')}}

// ---------- fasady z drzwiami ----------
const leaf=(dw,y0,arch,top)=>{const S=new T.Shape();S.moveTo(0,0);S.lineTo(dw/2,0);S.lineTo(dw/2,arch?y0+dw/2:top);if(arch)S.absarc(dw/2,y0,dw/2,Math.PI/2,Math.PI,false);else S.lineTo(0,top);S.closePath();return S};
export const DOOR=3.5;
export function makeFacade(kind,font){const bank=kind==='bank',w=5.6,dw=DOOR,y0=1.5,top=3.3,g=new T.Group,b=B(),st=bank?'mint':'cream',st2=bank?'mint2':'blue',col='white';
 const S=new T.Shape();S.moveTo(-w/2,0);S.lineTo(w/2,0);S.lineTo(w/2,4.6);S.lineTo(-w/2,4.6);S.closePath();const D=new T.Path();D.moveTo(-dw/2,0);D.lineTo(-dw/2,bank?top:y0);if(!bank)D.absarc(0,y0,dw/2,Math.PI,0,true);else D.lineTo(dw/2,top);D.lineTo(dw/2,0);D.closePath();S.holes.push(D);
 b.add(new T.ExtrudeGeometry(S,{depth:.5,bevelEnabled:false,curveSegments:16}),st,[0,0,-.25]);
 for(const q of[-2.3,2.3]){b.cyl(.25,.28,3.3,col,[q,2.1,.68],undefined,.2,16);for(const y of[.2,3.8])b.box(.74,y<1?.4:.2,.74,col,[q,y,.68])}
 b.box(w+.1,.72,1.15,st2,[0,4.27,.38]);const F=new T.Shape();F.moveTo(-w/2-.1,0);F.lineTo(0,1.5);F.lineTo(w/2+.1,0);F.closePath();b.add(new T.ExtrudeGeometry(F,{depth:.8,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2}),st,[0,4.66,-.05]);b.add(new T.ExtrudeGeometry(F,{depth:.04,bevelEnabled:false}),st2,[0,4.8,.82],undefined,[.78,.74,1]);
 g.userData.geo=b;const P=makeFacade.props;g.userData.top=P[bank?'pig':'pot'];
 const c=document.createElement('canvas');c.width=1024;c.height=140;const x=c.getContext('2d');x.fillStyle=bank?'#6fb79a':'#3568c9';x.fillRect(0,0,1024,140);x.font='112px '+font;x.textAlign='center';x.textBaseline='middle';x.fillStyle=bank?'#fff3c4':'#fff';x.letterSpacing='12px';x.fillText(bank?'BANK':'PORCELANA',518,76);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 g.userData.sign=t;
 const shut=B(),H=.18,ex=(s,o)=>new T.ExtrudeGeometry(s,{depth:H,bevelEnabled:false,curveSegments:14,...o});
 const full=new T.Shape();full.moveTo(-dw/2,0);full.lineTo(dw/2,0);full.lineTo(dw/2,top);full.lineTo(-dw/2,top);full.closePath();
 shut.add(ex(full),'green',[0,0,-.1]);for(const s of[-1,1])for(const[y,h]of[[.85,1],[2.35,1.3]])shut.box(1.2,h,.08,'green2',[s*.86,y,.1]);for(const s of[-1,1])shut.sph('gold',[s*.18,1.5,.2],.1,.7);shut.box(.04,top,.03,'ink',[0,top/2,.1]);
 const lf=B().add(ex(leaf(dw-.06,y0,1,top)),'sky2',[0,0,-.09]).box(1,1,.08,'sky',[dw*.25,.8,.12]).sph('gold',[dw*.44,1.3,.17],.1,.7).geo;
 g.userData.parts={body:b.geo,shut:shut.geo,leaf:lf};return g}

// ---------- słoń ----------
const dec=(s,C)=>{const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return new C(u.buffer)};
export class Elephant{constructor(){const G={};for(const n in DATA){const d=DATA[n],g=new T.BufferGeometry,p=dec(d.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/32767*d.m;const c=dec(d.c,Uint8Array),C=new Float32Array(c.length);for(let i=0;i<c.length;i++)C[i]=(c[i]/255)**2;g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(dec(d.n,Int8Array),3,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(dec(d.i,Uint16Array),1));G[n]=g}
  const M=this.mat=bendy(new T.MeshStandardMaterial({vertexColors:true,roughness:.62})),flat=(c,r=.5)=>bendy(new T.MeshStandardMaterial({color:c,roughness:r}));
  const add=(g,m,p,pos,s)=>{const x=new T.Mesh(g,m);if(pos)x.position.set(...pos);if(s!=null)Array.isArray(s)?x.scale.set(...s):x.scale.setScalar(s);x.castShadow=true;x.receiveShadow=true;p.add(x);return x};
  const r=this.root=new T.Group,b=this.body=new T.Group;r.add(b);add(G.body,M,b);this.tail=add(G.tail,M,b,[0,1.24,-1.22]);
  this.legs=[[-.46,.34],[.46,.34],[-.48,-.85],[.48,-.85]].map(([x,z])=>add(G.leg,M,b,[x,.88,z]));
  const h=this.head=new T.Group;h.position.set(0,2,.52);h.rotation.order='YXZ';b.add(h);add(G.head,M,h);
  this.ears=[1,-1].map(s=>{const e=new T.Group;e.position.set(s*.62,0,0);e.scale.x=s;h.add(e);const m=add(G.ear,M,e);return m});
  const S=new T.SphereGeometry(1,20,14),hair=flat('#57496a',.7),wh=flat('#fffdf9',.5),dk=flat('#1a1626',.35),hl=bendy(new T.MeshBasicMaterial({color:'#fff'})),tusk=flat('#fff4dd',.4);
  for(const s of[-1,1]){const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[s*.26,-.44,.56],[s*.34,-.56,.78],[s*.36,-.5,.96]].map(a=>new T.Vector3(...a))),6,.06,8),tusk);h.add(t);add(S,tusk,h,[s*.36,-.5,.96],.06)}
  this.eyes=[-1,1].map(s=>{const e=new T.Group;e.position.set(s*.4,.1,.64);e.rotation.y=s*.42;h.add(e);const w=add(S,wh,e,[0,0,0],[.2,.25,.12]),p=new T.Group;e.add(p);add(S,dk,p,[0,0,0],[.1,.12,.05]);const l=new T.Mesh(S,hl);l.position.set(-.035,.05,.045);l.scale.setScalar(.03);p.add(l);const br=new T.Mesh(new T.CapsuleGeometry(.045,.24,4,8),hair);br.rotation.z=Math.PI/2;const bg=new T.Group;bg.position.set(s*.4,.47,.66);bg.add(br);h.add(bg);return{s,w,p,bg}});
  const cv=(pts,r)=>new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),6,r,6),hair);for(const[a,z]of[[-.5,.1],[.15,.05],[.6,-.05]])h.add(cv([[0,.82,z],[a*.15,1.02,z],[a*.5,1.14,z+.08]],.045));
  this.mood('run')}
 mood(m){if(this.m===m)return;this.m=m;for(const e of this.eyes){let x=0,y=-.02,k=1,w=[.2,.25,.12],b=.05,t=-.12;
   if(m==='run'){k=1.25}if(m==='panic'){k=.62;w=[.23,.3,.13];b=.16;t=-.4}if(m==='guilty'){x=.07;y=.1;k=.95;b=.1;t=-.45}if(m==='rage'){k=.8;t=.5;b=-.07}if(m==='bonk'){x=-e.s*.1;y=-.03;k=.6;b=.12;t=-.3}if(m==='happy'){k=1.35;b=.12}
   e.w.scale.set(...w);e.p.position.set(x,y,Math.sqrt(Math.max(0,1-(x/w[0])**2-(y/w[1])**2))*w[2]-.005);e.p.scale.setScalar(k);e.bg.position.y=.47+b;e.bg.rotation.z=e.s*t}}
 // t: faza biegu; pose: run | slide | ladder | fall
 pose(p,t,a=1){const s=Math.sin,L=this.legs,B=this.body,E=this.ears;const flap=(v)=>{E[0].rotation.y=E[1].rotation.y=v};
  if(p==='run'){const g=t;L[0].rotation.x=s(g)*.95*a;L[1].rotation.x=s(g+.6)*.95*a;L[2].rotation.x=s(g+3.3)*.95*a;L[3].rotation.x=s(g+3.9)*.95*a;for(const l of L)l.rotation.z=0;B.position.y=Math.abs(s(g*.5+.4))*.34*a;B.rotation.x=s(g+1)*.11*a;flap(.35+s(g*1)*.32*a);this.tail.rotation.x=.3+s(g)*.35}
  if(p==='slide'){L[0].rotation.set(-1.5,0,-.5);L[1].rotation.set(-1.5,0,.5);L[2].rotation.set(1.4,0,-.5);L[3].rotation.set(1.4,0,.5);B.position.y=-.35+s(t*3)*.03;B.rotation.x=-.06;flap(.75+s(t*6)*.12)}
  if(p==='fall'){L.forEach((l,i)=>l.rotation.set(s(t*26+i*1.7)*1.1,0,(i%2?1:-1)*.45));flap(-.15+s(t*30)*.3)}}}
