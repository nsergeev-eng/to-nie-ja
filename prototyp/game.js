// „To nie ja!” prototyp. Logika gry, kamera, lawina, scenka startowa i dźwięk. Modele są w models.js.
import * as T from 'three';
import {RoomEnvironment} from './lib/RoomEnvironment.js';
import {makeAtlas,makeProps,makeWalls,makeFacade,Elephant,bend,bendy,holey,holeU,DOOR} from './models.js';
const $=i=>document.getElementById(i),R=Math.random,rr=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)],cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mixf=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t,0,1);return t*t*(3-2*t)},damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));

// ================= USTAWIENIA DO STROJENIA =================
const CFG={
 speed:12.5,speedMax:22,speedUp:.07,      // prędkość słonia: start, maksimum, przyrost na sekundę
 // lawina: gapRest = zwykła odległość (na początku i po 110 s), bigPull i hardPull = o ile metrów zbliża ją duża rzecz i zderzenie,
 // recover = ile metrów na sekundę słoń odrabia, gdy nie popełnia błędów, danger = poniżej tej odległości drugie zderzenie kończy rundę
 gapStart:2.3,gapRest:[5.7,3.1],gapRide:7,bigPull:.95,hardTo:1.5,recover:[1.25,.28],recoverWait:.9,danger:2.7,
 bigSlow:.62,bigTime:.3,hardSlow:.25,hardTime:.5, // chwilowe zwolnienie słonia
 combo2:40,combo3:120,comboTime:2,          // po ilu trafieniach x2 i x3, po ilu sekundach przerwy mnożnik spada
 rideTime:10,rideSpeed:1.3,rideW:1.55,ballMax:3,ball:.48, // kula do kręgli: czas jazdy, prędkość, szerokość, ile można mieć, szansa na kulę w jednym miejscu
 spinTime:1.7,spinR:2.9,butter:.6, // masło: czas wirowania, zasięg, szansa na masło w jednym miejscu
 zlNaMonete:100,                           // 1000 zł strat = 10 monet
 section:230,                              // długość miejsca w metrach
 half:5.6,limit:4.25};                     // połowa szerokości korytarza i zakres ruchu słonia
const FX=[{n:.45,shake:.35,slow:0},{n:1,shake:1,slow:1},{n:1.8,shake:1.8,slow:1}];

// rodzaje rzeczy: k: L mała, B duża, H nie do zbicia; v: złote; w,d: połowa szerokości i głębokości; s: odłamki [rodzaj, ile]; top: przewraca się w całości
const ITEMS={
 cup:{n:'Filiżanka',k:'L',v:2,w:.45,s:[['shard',4]]},cup2:{n:'Filiżanka',k:'L',v:2,w:.45,s:[['shard',4]]},
 plates:{n:'Stos talerzy',k:'L',v:6,w:.55,s:[['shardB',8]]},pot:{n:'Czajniczek',k:'L',v:6,w:.55,s:[['shard',6]]},pot2:{n:'Czajniczek',k:'L',v:6,w:.55,s:[['shard',6]]},
 vase:{n:'Wazon',k:'L',v:8,w:.55,s:[['shard',7]]},vase2:{n:'Wazon',k:'L',v:8,w:.55,s:[['shardB',7]]},vaseO:{n:'Wazon malowany',k:'L',v:20,w:.6,s:[['shardO',12],['shard',3]],hot:1},
 tower:{n:'Wieża filiżanek',k:'L',v:8,w:.5,s:[['shard',5],['shardB',4],['shardO',2]]},chair:{n:'Krzesło',k:'L',v:10,w:.6,top:1,s:[]},carton:{n:'Karton',k:'L',v:3,w:.6,top:1,s:[['chip',2]]},
 ball:{n:'Kula',k:'L',v:0,w:.8,d:.7,s:[]},
 butter:{n:'Masło',k:'L',v:5,w:.95,d:.8,s:[]},
 sign:{n:'Zakaz słoni',k:'L',v:12,w:.6,top:1,s:[]},
 shelf:{n:'Regał porcelany',k:'B',v:30,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},shelf2:{n:'Regał porcelany',k:'B',v:30,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},
 kredens:{n:'Kredens',k:'B',v:50,w:1.15,d:.55,s:[['plank',10],['metal',8],['shard',8],['shardO',5]]},
 lada:{k:'H',w:1.35,d:.65},filar:{k:'H',w:.7,d:.7},safe:{k:'H',w:.9,d:.7},
 pig:{n:'Skarbonka',k:'L',v:15,w:.7,s:[['coin',16]],hot:1},plant:{n:'Kwiatek',k:'L',v:6,w:.5,s:[['leafy',8],['chip',3]]},rope:{n:'Barierka',k:'L',v:6,w:.95,top:1,s:[]},cash:{n:'Paczka banknotów',k:'L',v:10,w:.7,s:[['bill',18]],hot:1},
 atm:{n:'Bankomat',k:'B',v:80,w:.75,d:.6,s:[['metal',10],['bill',22],['coin',8]],hot:1},desk:{n:'Biurko',k:'B',v:40,w:1.1,d:.55,s:[['plank',10],['bill',6]]}};
const PLACES={
 sklep:{light:['cup','cup2','cup','plates','pot','pot2','vase','vase2','tower','carton','chair'],hot:['vaseO'],big:['kredens'],wall:['shelf','shelf2'],hard:['lada','filar'],pw:.4,ph:.2,pb:.16,floor:['#f8e2bc','#ecc894'],fog:'#ffd9a0',walls:'sklep'},
 bank:{light:['plant','chair','rope','carton','plant','cash'],hot:['pig','pig','cash'],big:['desk','atm'],wall:['atm','desk'],hard:['safe','filar'],pw:.22,ph:.3,pb:.2,floor:['#fbf6e6','#bfe0cd'],fog:'#ffe7ae',walls:'bank'}};

// ================= SCENA =================
const cv=$('c'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
const sc=new T.Scene,cam=new T.PerspectiveCamera(60,1,.3,110);sc.fog=new T.Fog('#ffd9a0',26,82);sc.background=new T.Color('#ffd9a0');
{const p=new T.PMREMGenerator(ren);sc.environment=p.fromScene(new RoomEnvironment,.05).texture;sc.environmentIntensity=.5;p.dispose()}
sc.add(new T.HemisphereLight('#ffeed8','#c08f8a',1.15));
const sun=new T.DirectionalLight('#ffdca8',2.5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-11,right:11,top:20,bottom:-14,near:1,far:46});sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;sun.shadow.radius=4;sc.add(sun,sun.target);
let dpr=Math.min(devicePixelRatio||1,2);
let baseFov=60;function fit(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=baseFov=cl(2*Math.atan(9/(32*cam.aspect))*57.3,40,66);cam.updateProjectionMatrix()}addEventListener('resize',fit);

const atlas=makeAtlas(),MAT=bendy(new T.MeshStandardMaterial({map:atlas,roughness:.5}),1),HMAT=holey(bendy(new T.MeshStandardMaterial({map:atlas,roughness:.5}),1)),props=makeProps();makeFacade.props=props;
// pula: jedna siatka rysowana wiele razy
const M4=new T.Matrix4,Z4=new T.Matrix4().makeScale(0,0,0),VP=new T.Vector3,VS=new T.Vector3,QT=new T.Quaternion,EU=new T.Euler,pools={};
function pool(name,geo,n,mat=MAT,sh=true){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);return pools[name]={m,n,c:0}}
function put(name,x,y,z,rx,ry,rz,s,sy=s){const p=pools[name];if(p.c>=p.n)return;M4.compose(VP.set(x,y,z),QT.setFromEuler(EU.set(rx,ry,rz)),VS.set(s,sy,s));p.m.setMatrixAt(p.c++,M4)}
const CAP={shard:330,shardB:220,shardO:110,coin:170,bill:150,plank:110,chip:60,metal:90,leafy:60,stoney:60,plaster:60,smear:40,shelf:34,shelf2:34,cup:60,cup2:50,vase:50,vase2:50,pot:40,pot2:40,chair:60,carton:40,pig:40};
for(const k in props)pool(k,props[k],CAP[k]||24);
{const w=makeWalls();pool('w_sklep',w.sklep,70,MAT,false);pool('w_bank',w.bank,70,MAT,false)}
// kurz
const dustT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),G=g.createRadialGradient(28,26,2,32,32,31);G.addColorStop(0,'rgba(255,248,232,.75)');G.addColorStop(.6,'rgba(250,226,192,.4)');G.addColorStop(1,'rgba(245,210,170,0)');g.fillStyle=G;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
pool('dust',new T.PlaneGeometry(1,1),90,bendy(new T.MeshBasicMaterial({map:dustT,transparent:true,depthWrite:false})),false).m.receiveShadow=false;
const starT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);const G=g.createRadialGradient(0,0,4,0,0,62);G.addColorStop(0,'rgba(255,255,255,1)');G.addColorStop(.45,'rgba(255,240,190,.95)');G.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=G;g.beginPath();for(let i=0;i<18;i++){const a=i/18*6.283,q=i%2?24:i%4?62:48;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();return new T.CanvasTexture(c)})();
pool('flash',new T.PlaneGeometry(1,1),30,bendy(new T.MeshBasicMaterial({map:starT,transparent:true,depthWrite:false,depthTest:false,fog:false})),false).m.receiveShadow=false;pools.flash.m.renderOrder=5;
// podłogi
const floors={};for(const k in PLACES){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),[a,b]=PLACES[k].floor;g.fillStyle=a;g.fillRect(0,0,256,256);g.fillStyle=b;g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);g.strokeStyle='#00000014';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,30);t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(CFG.half*2,CFG.half*20,1,60),bendy(new T.MeshStandardMaterial({map:t,roughness:.75})));m.rotation.x=-Math.PI/2;m.receiveShadow=true;m.frustumCulled=false;m.visible=false;sc.add(m);floors[k]=m}
const TILE=CFG.half*2/3;
// lawina: ciemne wnętrze pod rzeczami
const core=new T.Mesh(new T.SphereGeometry(1,28,16),bendy(new T.MeshStandardMaterial({color:'#b79c8a',roughness:.9})));core.frustumCulled=false;sc.add(core);
const tobo=new Elephant;sc.add(tobo.root);tobo.root.traverse(o=>o.frustumCulled=false);

// ================= STAN =================
let S,state='load',items=[],bits=[],dust=[],heap=[],gate=null,facades={},fx=1,sndOn=true,best=0,coins=0,tiltX=0,keys={},last=0,acc=0,shake=0,T0=0,pops=[];
try{best=+localStorage.getItem('tnj-rekord')||0;coins=+localStorage.getItem('tnj-monety')||0;const f=localStorage.getItem('tnj-efekty');if(f!==null)fx=cl(+f,0,2);sndOn=localStorage.getItem('tnj-dzwiek')!=='0'}catch{}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function reset(){S={d:0,x:0,tx:0,vx:0,t:0,v:CFG.speed,gap:CFG.gapStart,spin:0,ang:0,dizzy:0,pull:0,safe:0,boost:0,punch:0,slow:0,slowK:1,combo:0,ct:0,sum:0,shown:0,balls:0,ride:0,hop:0,roll:0,tip:0,place:'sklep',next:0,end:0,lane:2,row:0,curve:0,ev:null,evs:[],phase:0,count:{},bonk:0,sign:0,hint:3.2,near:0,over:0,rooms:1,bumpT:0,walls:[]};items=[];bits=[];dust=[];pops.forEach(p=>p.e.remove());pops=[];bend.value.set(0,0);hideGate();room('sklep',0,1);drawHud(1)}
function room(place,from,first){S.place=place;S.start=from;S.end=from+CFG.section;S.next=from+(first?22:15);S.wallNext=from+(first?-16:1);S.bigNext=S.next+18;S.hardNext=S.next+(first?45:12);
 S.ballAt=first?from+38:R()<CFG.ball?from+rr(25,185):1e9;
 S.butterAt=R()<CFG.butter?from+rr(first?55:40,170):1e9;
 // zakręty, esy i zjazdy w losowej kolejności
 S.evs=[];let e=from+(first?46:34),pv='';while(e<S.end-62){const q=R();let k=q<.37?'turn':q<.555?'s':'slide';if(k===pv&&k!=='turn')k='turn';pv=k;const l={turn:36,s:62,slide:44}[k];if(e+l>S.end-22)break;S.evs.push({k,a:e,b:e+l,dir:R()<.5?-1:1});e+=l+rr(21,34)}
 S.walls=S.walls.filter(w=>w.b>S.d-22);S.walls.push({a:first?from-40:from,b:S.end,p:place})}
const LX=[-3.1,-1.55,0,1.55,3.1];
const add=(t,x,d,o={})=>items.push({t,x,d,y:0,rx:0,ry:0,rz:0,s:1,on:1,...o});
// rozkłada rzeczy przed słoniem; zawsze zostawia bezpieczny szlak z małych rzeczy
// strefa zakrętu (z zapasem przed wejściem i po wyjściu): tylko małe rzeczy na podłodze
const inTurn=d=>S.evs.some(e=>e.k!=='slide'&&d>e.a-7&&d<e.b+13);
const crv=(e,d)=>{const u=(d-e.a)/(e.b-e.a);return e.dir*.92*(e.k==='s'?Math.sin(u*6.283):Math.sin(u*3.1416))};
// masło i dużo rzeczy za nim, żeby było co zbijać podczas wirowania
function butterZone(d){S.butterAt=1e9;const P=PLACES[S.place],l=S.lane<2?3:S.lane>2?1:pick([1,3]);add('butter',LX[l],d+3,{ry:rr(-.4,.4)});add(pick(P.light),LX[S.lane],d+2,{});
 for(let q=d+7;q<d+29;q+=2.5){const tr=S.lane;for(let i=0;i<5;i++){if(i===tr||R()<.62)add(R()<.14?pick(P.hot):pick(P.light),LX[i]+rr(-.25,.25),q+rr(-.5,.5),{ry:rr(-.6,.6)})}if(R()<.3){const e=tr<2?4:0;add(pick(P.big),LX[e],q+1.2)}}
 S.next=d+32;S.hardNext=Math.max(S.hardNext,d+40);S.bigNext=Math.max(S.bigNext,d+38)}
// kula leży obok bezpiecznego szlaku, czasem za filarem, więc trzeba po nią skręcić
function ballSpot(d){S.ballAt=1e9;const P=PLACES[S.place],q=S.lane<2?1:S.lane>2?-1:pick([-1,1]);add('ball',LX[S.lane+2*q],d+4);for(const e of[0,4,8])add(pick(P.light),LX[S.lane],d+e,{ry:rr(-.6,.6)});if(S.t>12&&R()<.6)add('filar',LX[S.lane+q],d+4.5);S.next=d+11;S.hardNext=Math.max(S.hardNext,d+18);S.bigNext=Math.max(S.bigNext,d+14)}
function spawn(){const P=PLACES[S.place],far=S.d+78;
 while(S.next<Math.min(far,S.end-13)){if(S.next>S.ballAt&&!inTurn(S.next)&&!inTurn(S.next+10)&&S.next<S.end-26){ballSpot(S.next);continue}if(S.next>S.butterAt&&!S.evs.some(e=>S.next>e.a-34&&S.next<e.b+8)&&S.next<S.end-48){butterZone(S.next);continue}const d=S.next,inS=S.evs.find(e=>d>e.a-4&&d<e.b+4);
  if(R()<.55)S.lane=cl(S.lane+(R()<.5?-1:1),0,4);const hot=R()<.13,t=hot?pick(P.hot):pick(P.light);
  add(t,LX[S.lane]+rr(-.25,.25),d,{ry:t==='pig'?rr(-.5,.5):t==='rope'?0:rr(-.6,.6)});
  const free=[0,1,2,3,4].filter(l=>Math.abs(l-S.lane)>=2);
  const tz=inTurn(d);if(tz){if(free.length)add(R()<.16?pick(P.hot):pick(P.light),LX[pick(free)]+rr(-.3,.3),d+rr(-1,1),{ry:rr(-.6,.6)})}
  else if(d>S.hardNext&&free.length){let l=pick(free);const h=pick(P.hard),x=h==='lada'?(l<2?-3.1:l>2?3.1:0):LX[l];if(Math.abs(x-LX[S.lane])>2.5){add(h,x,d);S.hardNext=d+rr(10,18)*(1.25-.85*cl(S.t/110,0,1))/(1+P.ph)}}
  else if(d>S.bigNext&&free.length){const b=pick(P.big);add(b,LX[pick(free)],d,{});S.bigNext=d+rr(13,24)}
  else if(R()<.45&&free.length)add(pick(P.light),LX[pick(free)]+rr(-.3,.3),d+rr(-1,1),{ry:rr(-.6,.6)});
  if(!S.sign&&S.t>6&&R()<.02){S.sign=1;add('sign',S.lane<2?3.6:-3.6,d+1.5,{})}
  S.next+=inS?2.5:3.1}
 while(S.wallNext<Math.min(far,S.end-5)){for(const s of[-1,1])if(R()<P.pw){const t=pick(P.wall),sh=t.startsWith('shelf');add(t,s*(sh?5:4.75),S.wallNext,{ry:sh?(s>0?0:Math.PI):-s*Math.PI/2,wall:s,w:sh?.5:.5,dd:sh?1.15:t==='desk'?1.1:.75})}S.wallNext+=2.75}
 if(!gate&&S.end<S.d+80)showGate()}

// ================= DRZWI =================
function buildFacades(){for(const k of['bank','sklep']){const f=makeFacade(k,'Szyld'),p=f.userData.parts,mk=(g,par=f,mt=HMAT)=>{const m=new T.Mesh(g,mt);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;par.add(m);return m};
  mk(p.body);const top=mk(f.userData.top,f,MAT);top.position.set(0,6.1,.35);top.scale.setScalar(k==='bank'?1.15:1.9);const s=new T.Mesh(new T.PlaneGeometry(4.6,.63),bendy(new T.MeshStandardMaterial({map:f.userData.sign,roughness:.7})));s.position.set(0,4.27,.97);s.frustumCulled=false;f.add(s);
  const bg=new T.Mesh(new T.PlaneGeometry(5.5,4.4),bendy(new T.MeshBasicMaterial({color:k==='bank'?'#ffe08a':'#ffe9c4'})));bg.position.set(0,2.2,-1.6);bg.frustumCulled=false;f.add(bg);
  const shut=mk(p.shut),lv=[-1,1].map(q=>{const h=new T.Group;h.position.set(q*DOOR/2,0,0);h.scale.x=-q;f.add(h);mk(p.leaf,h);h.userData.q=q;return h});
  f.visible=false;sc.add(f);facades[k]={f,bg,shut,lv,k}}}
function showGate(){holeU.value.z=0;const side=R()<.5?-1:1;gate={d:S.end,side,done:0,sink:0,t:0};for(const k in facades){const F=facades[k],s=k==='bank'?side:-side;F.s=s;F.f.visible=true;F.f.position.set(s*2.82,0,-gate.d);F.f.rotation.set(0,0,0);F.bg.visible=true;const closed=k==='bank';F.shut.visible=closed;for(const h of F.lv){h.visible=!closed;h.rotation.y=h.userData.q*.35}}}
function hideGate(){gate=null;for(const k in facades)facades[k].f.visible=false}
// Tobo biegnie tam, gdzie jest większa część dziury. Równo w drzwiach przechodzi drzwiami, obok nich przebija ścianę.
function passGate(){const side=S.x>=0?1:-1,k=side===gate.side?'bank':'sklep',F=facades[k],off=Math.abs(S.x-side*2.82),wall=off>1.05,shut=k==='bank';gate.done=1;gate.k=k;gate.wall=wall;S.rooms++;
 for(const q in facades)facades[q].bg.visible=false;
 if(wall||shut){holeU.value.set(S.x,S.ride>0?1.4:.86,1);burst(S.x,1.5,-gate.d,wall?[['plaster',18],['chip',8],['stoney',8]]:[['plank',16],['chip',10]],9);flash(S.x,1.6,-gate.d+.8,5.5);hitFx(wall?1.5:1.1);stop=.05*FX[fx].slow;S.punch=1;snd.crash(1.4);gain(wall?60:40,wall?'Ściana':'Drzwi banku');popup('+'+S.last+' zł',S.x,3.2)}else{snd.crash(.4);for(const h of F.lv)h.open=1}
 S.boost=1;for(let i=0;i<8;i++)puff(S.x+(i%2?1:-1)*rr(1.9,2.9),rr(.1,.9),-gate.d+rr(0,1),rr(1,1.7));
 S.pull=wall&&S.ride<=0&&S.spin<=0?CFG.bigPull:0;S.safe=0;S.evs=[];room(k,gate.d)}

// ================= ROZBIJANIE =================
function puff(x,y,z,s){if(dust.length<88)dust.push({x,y,z,s,t:0,l:rr(.5,.9),vy:rr(.4,1.4),vx:rr(-.8,.8)})}
function burst(x,y,z,list,pow=6){for(const[k,n]of list){const m=Math.max(1,Math.round(n*[.7,1.5,2.1][fx]));for(let i=0;i<m;i++){const a=rr(0,6.28),q=rr(.3,1)*pow*.62,light=k==='bill'||k==='leafy';bits.push({k,x:x+rr(-.4,.4),y:y+rr(-.3,.6),z:z+rr(-.4,.4),vx:Math.cos(a)*q,vy:rr(.35,1.25)*pow*(light?.9:1),vz:Math.sin(a)*q-S.v*(light?.55:rr(.35,1.05)),rx:rr(0,6),ry:rr(0,6),rz:rr(0,6),w:rr(-9,9),w2:rr(-9,9),s:k==='stoney'?rr(.5,1.1):R()<.25?rr(1.2,1.7):rr(.6,1.15),light,t:0})}}
 if(bits.length>700)bits.splice(0,bits.length-700)}
function gain(v,n){const m=S.combo>=CFG.combo3?3:S.combo>=CFG.combo2?2:1,a=v*m;S.sum+=a;S.last=a;const c=S.count[n]??=[0,0];c[0]++;c[1]+=a;return a}
const hitFx=k=>{shake=Math.max(shake,.16*k*FX[fx].shake)};
let stop=0,ring=0,flashes=[],nope=0,rode=0;try{rode=localStorage.getItem('tnj-kula')?1:0}catch{}
function flash(x,y,z,s){if(fx===0)s*=.6;if(flashes.length<10)flashes.push({x,y,z,s,t:0,r:rr(0,3)})}
function popup(t,x,y){while(pops.length>1)pops.shift().e.remove();for(const p of pops)p.y+=1.05;const e=document.createElement('div');e.className='pop';e.textContent=t;document.body.append(e);pops.push({e,x,y,d:S.d+1,t:0,a:rr(-9,9)});tagV+=rr(-1,1)>0?26:-26}
function hit(it){const I=ITEMS[it.t],ride=S.ride>0||S.hop>0,z=-it.d;
 if(it.t==='ball'){it.on=0;S.punch=.6;snd.ball();flash(it.x,1.2,z+.5,4);if(S.balls<CFG.ballMax){S.balls++;if(!rode)S.tip=5}else{gain(50,'Kula');popup('+'+S.last+' zł',it.x,2.6)}return}
 if(it.t==='butter'&&!ride){it.on=0;S.spin=CFG.spinTime;S.combo++;S.ct=CFG.comboTime;gain(5,'Masło');snd.slip();S.punch=1;for(let i=0;i<7;i++)bits.push({k:'smear',x:it.x+rr(-.5,.5),y:.3,z:z-rr(0,6),vx:0,vy:0,vz:0,rx:0,ry:rr(0,6),rz:0,w:0,w2:0,s:rr(.6,1.3),t:0,flat:1});return}
 if(I.k==='H'&&!ride&&!(S.spin>0)){S.x+=Math.sign(S.x-it.x||1)*.35;S.tx=S.x+Math.sign(S.x-it.x||1)*1.2;it.cool=1;if(S.gap-S.pull<CFG.danger)S.pull=S.gap+1;else S.pull=Math.max(S.pull,S.gap-CFG.hardTo);S.safe=CFG.recoverWait;stop=.06*FX[fx].slow;S.slow=CFG.hardTime;S.slowK=CFG.hardSlow;S.combo=0;S.ct=0;S.bonk=.9;S.bumpT=.35;hitFx(1);snd.bonk();puff(S.x,1.2,-S.d-1,1.6);return}
 it.on=0;S.combo++;S.ct=CFG.comboTime;
 if(I.k==='H'){S.punch=1;stop=.05*FX[fx].slow;flash(it.x,1.5,z+.6,5);burst(it.x,1.2,z,[['stoney',14],['metal',it.t==='safe'?8:0],['coin',it.t==='safe'?24:0]].filter(a=>a[1]),9);gain(40,it.t==='safe'?'Sejf':it.t==='filar'?'Filar':'Kamienna lada');popup('+'+S.last+' zł',it.x,2.6);snd.crash(1.4);hitFx(1.3);for(let i=0;i<5;i++)puff(it.x+rr(-1,1),rr(.3,2),z,2.2);return}
 const a=gain(I.v,I.n);
 if(I.k==='B'){if(!ride&&!(S.spin>0)&&!inTurn(it.d)){S.slow=CFG.bigTime;S.slowK=CFG.bigSlow;S.pull+=S.t-(S.lastBig??-9)<.9?CFG.bigPull*.25:CFG.bigPull;S.safe=CFG.recoverWait;S.lastBig=S.t}stop=.045*FX[fx].slow;S.punch=1;flash(it.x,1.5,z+.6,4.2);ring=1;for(const o of items)if(o.on&&o!==it&&ITEMS[o.t].k==='L'&&o.t!=='ball'&&o.t!=='butter'&&Math.abs(o.d-it.d)<2.1&&Math.abs(o.x-it.x)<2.3)o.fuse=.05+.05*Math.hypot(o.d-it.d,o.x-it.x);if(it.wall&&it.t.startsWith('shelf'))for(let i=0;i<5;i++)bits.push({k:pick(['pot','vase','cup','vase2','pot2']),x:it.x-it.wall*.5,y:rr(1.3,3.6),z:z+rr(-1,1),vx:-it.wall*rr(2,7),vy:rr(1,5),vz:-S.v*rr(.55,1),rx:0,ry:rr(0,6),rz:0,w:rr(-8,8),w2:rr(-8,8),s:.85,t:0,piv:.35,brk:1});popup('+'+a+' zł',it.x*.8,2.6);hitFx(.9);snd.crash(1);for(let i=0;i<5;i++)puff(it.x+rr(-.8,.8),rr(.2,2),z+rr(-.6,.6),rr(1.4,2.4))}else{snd.smash(it.t,S.combo);S.punch=Math.max(S.punch,I.hot?.8:.45);flash(it.x,.7,z+.5,I.hot?3:1.7);hitFx(I.hot?.4:.12);puff(it.x,.3,z,1.2);if(I.hot)stop=.025*FX[fx].slow}
  burst(it.x,I.k==='B'?1.4:.5,z,I.s,ride||S.spin>0?9:I.k==='B'?7.5:6.2);
 if(I.top){const o=Math.sign(it.x-S.x)||1;if(it.wall)bits.push({k:it.t,big:1,x:it.x,y:0,z,vx:0,vy:0,vz:-S.v*.25,rx:0,ry:it.ry,rz:0,w:0,w2:0,s:1,fall:it.wall,t:0});else bits.push({k:it.t,x:it.x,y:.5,z,vx:o*rr(1,3.6),vy:rr(4.5,7.5),vz:-S.v*rr(.75,1.1),rx:it.rx,ry:it.ry,rz:0,w:rr(-9,-4),w2:rr(-5,5),s:1,t:0,piv:.6})}}
// podwójne stuknięcie albo spacja: Tobo wskakuje na kulę
function useBall(){if(state!=='run'||paused||S.ride>0)return;if(!S.balls){nope=.4;return}S.balls--;S.ride=CFG.rideTime;S.rt=0;S.hop=0;S.spin=S.ang=S.dizzy=S.bonk=S.slow=S.pull=S.tip=0;S.punch=.8;if(!rode){rode=1;save('tnj-kula',1)}ringFx(1);flash(S.x,1,-S.d+.9,4);snd.ride()}
// pojawienie i zniknięcie kuli: pierścień gwiazdek i kurzu
function ringFx(y){for(let i=0;i<8;i++){const a=i/8*6.283+.3;flashes.push({x:S.x+Math.cos(a)*.7,y:y+Math.sin(a)*.5,z:-S.d+.9,s:rr(.7,1.15),t:0,r:rr(0,3),l:.42,vx:Math.cos(a)*5.5,vy:Math.sin(a)*5.5,run:1})}for(let i=0;i<7;i++)puff(S.x+rr(-1.3,1.3),rr(.2,1.5),-S.d+rr(-.8,.5),rr(1.4,2))}
const HOP=.55;function endRide(){S.ride=0;S.hop=HOP;S.pop=0;snd.o(500,1100,.3,.2,'triangle')}

// ================= LAWINA =================
const HK=['shard','shard','shard','shardB','shardB','plank','chair','cup','cup2','vase','vase2','pot','pot2','shardO','carton'],HB=['coin','coin','bill','bill','pig','metal','plank','chair','leafy'];
function makeHeap(){heap=[];for(let i=0;i<340;i++)heap.push({u:R(),x:rr(-5.5,5.5),k:pick(HK),r:rr(0,6),r2:rr(0,6),s:rr(.95,1.5),sp:rr(.75,1.25),j:rr(-.25,.35)})}
const heapH=()=>2.1+Math.min(1.7,S.sum/3200);
const hill=(q,x,H)=>q<0?0:H*ease(q/4.2)*(.86+.14*Math.sin(x*1.3+S.phase*.5))*(1-.25*Math.max(0,q-5)/4);
function drawHeap(z,roll,H,rise=1){const ov=state==='over'?ease(S.over/.9):0;core.position.set(0,-.7,z+4.9);core.scale.set(7.2,Math.max(.01,H*.95*(1-ov)*rise),4.2);core.visible=rise>.02&&ov<.9;
 for(const h of heap){h.u+=roll*.085*h.sp;if(h.u>1){h.u-=1;h.x=rr(-5.5,5.5);h.k=R()<(S.place==='bank'?.5:S.rooms>1?.15:0)?pick(HB):pick(HK)}
  const q=(8.5+ov*2.6)*(1-h.u)-.3,y=hill(q,h.x,H)*rise*(1-ov*ease((q-5.2)/6))+h.j*.6+Math.abs(Math.sin(S.phase*.9*h.sp+h.r))*.28*rise;h.r-=roll*.75*h.sp;const big=h.k==='chair'||h.k==='carton'||h.k==='pig'?.62:1,sm=h.k==='coin'||h.k==='bill'||h.k==='leafy'?1.25:1;put(h.k,h.x,y-(ov&&q>4.3&&Math.abs(h.x)<1.7?1.25*ov:0),z+q,h.r,h.r2,h.r2*1.7,h.s*big*sm*Math.min(1,rise*1.4)*(q<.6?.75:1))}}

// ================= DŹWIĘK (wszystko liczone w locie, bez plików) =================
let ac,noise,out,rum;const snd={
 init(){if(ac||!sndOn)return;try{ac=new(window.AudioContext||webkitAudioContext);out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.55;out.connect(g).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter();rum=ac.createGain();rum.gain.value=0;s.buffer=noise;s.loop=true;f.type='lowpass';f.frequency.value=170;s.connect(f).connect(rum).connect(out);s.start()}catch{ac=null}},
 n(f,q,v,l,type='bandpass',w=0){if(!ac||!sndOn||ac.state!=='running')return;const t=ac.currentTime+w,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(b).connect(g).connect(out);s.start(t,R()*.5,l+.02)},
 o(f,f2,v,l,type='sine',w=0){if(!ac||!sndOn||ac.state!=='running')return;const t=ac.currentTime+w,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(out);o.start(t);o.stop(t+l+.02)},
 smash(t,c){const k=2**([0,2,4,7,9][c%5]/12+Math.min(2,Math.floor(c/10)*.25));if(t==='pig'||t==='cash'){for(let i=0;i<5;i++)snd.o(1500*rr(.9,1.5),1400,.13,.16,'triangle',i*.045);snd.n(3000,1,.2,.1)}else if(ITEMS[t].top||t==='plant'){snd.o(190*k,90,.5,.1,'triangle');snd.n(900,1,.35,.09)}else{snd.o(150,55,.45,.09);snd.n(rr(1400,2200),1.2,.5,.07);snd.n(rr(3600,5600),2,.65,.2);for(let i=0;i<5;i++)snd.o(1250*k*rr(.98,1.5),900*k,.12,.12,'sine',i*.022)}},
 slip(){snd.o(500,1500,.35,.25);snd.o(1500,300,.35,.9,'sine',.22);snd.n(1800,3,.25,.5)},
 skid(){snd.o(900,620,.1,.35,'sawtooth');snd.n(1500,4,.25,.4)},
 crash(p){snd.o(75,32,1,.35);snd.n(700,.7,.9*Math.min(1,p),.4*p,'lowpass');snd.o(120,40,.8,.3);for(let i=0;i<7;i++)snd.n(rr(2000,6000),3,.3,.13,'bandpass',i*.04)},
 bonk(){snd.o(330,110,.9,.22,'triangle');snd.o(165,70,.7,.3);snd.o(700,420,.2,.5,'sine',.1)},
 ball(){[660,880,1320].forEach((f,i)=>snd.o(f,f,.28,.16,'triangle',i*.06))},
 ride(){snd.o(220,620,.45,.3,'sawtooth');snd.o(330,880,.3,.4,'sawtooth',.1);snd.n(260,.8,.7,1.2,'lowpass',.15)},
 sad(){[392,370,349,262].forEach((f,i)=>snd.o(f,f*.97,.35,i===3?.6:.2,'triangle',i*.2))}};

// ================= SCENKA STARTOWA =================
const CUT=2.75,PUT=1.2,FALL=1.72;let cut=null;
// konstrukcja na całą szerokość korytarza: kilka wież połączonych deskami
function startCut(){reset();state='menu';$('menu').classList.add('on');$('monety').firstChild.textContent=num(coins);$('monety').className=coins?'on':'';$('pause').style.display='none';S.d=0;const HH={chair:1.02,vase2:1.18,pot:.9,plates:.82,carton:.75,vase:1.44,cup:.6,cup2:.6,pot2:.9,vaseO:1.7,desk:1.2,kredens:1.62},tow=[];let n=0;
 const col=(x,z,P,main)=>{let y=0;for(const k of P){const w=k==='desk'||k==='kredens',s=w||k==='chair'||k==='carton'?1:.85,o={k,y,x:x+(w?0:Math.sin(n*1.9)*.14),z,s,r:k==='chair'?.3:w?0:rr(0,6),i:n++};y+=HH[k]*s*.95;tow.push(o)}for(const o of tow)if(o.H==null){o.H=y;o.main=main}return y};
 const H=col(-.95,1.3,['chair','vase2','pot','carton','vase','cup2'],1);
 col(-2.5,2,['kredens','carton','vase','plates','pot2']);col(-3.7,2.3,['carton','chair','vase2','pot']);col(-4.8,2.1,['desk','vaseO','plates','cup']);
 col(3.1,2.3,['desk','carton','pot2','vase']);col(4.5,2.2,['kredens','vase2','plates','cup2']);col(-1.9,3,['carton','pot','cup']);col(3.9,3.2,['chair','vaseO']);
 for(const[x,y,z,r]of[[-3.1,3.35,2.1,.05],[-4.2,2.95,2.2,-.06],[3.8,3,2.25,.04]])tow.push({k:'plank',x,y,z,s:1.9,r:0,rz:r,i:n++,H:5});
 cut={t:0,m:0,tow,H,fell:0}}
function start(){if(state!=='menu')return;snd.init();ac?.resume?.();state='cut';$('menu').classList.remove('on');$('monety').className='';$('start').blur();$('pause').style.display='';snd.o(1250,1180,.2,.14);snd.n(3200,2,.25,.06)}
function stepCut(dt){const C=cut;C.t+=dt;const t=C.t;S.phase+=dt*9;S.t=0;
 if(t>PUT&&!C.put){C.put=1;snd.o(2100,2050,.16,.25);snd.o(3150,3100,.07,.2)}if(t>FALL&&!C.fell){C.fell=1;C.tow.push({k:'cup',x:-.7,y:C.H+.05,z:1.3,s:.8,r:.5,i:99,H:C.H,main:1});snd.crash(1);S.sum+=120;hitFx(1.2);for(const o of C.tow){const h=o.y/o.H;o.vx=o.main?rr(.6,2.6)*(.5+h):-Math.sign(o.x)*rr(.3,2.2)*h;o.vy=rr(.5,3);o.vz=rr(.2,2.6);o.w=rr(-7,7);o.wz=rr(-6,2);o.rx=0;o.rz=o.rz||0;o.ph=1;o.w*=o.k==='desk'||o.k==='kredens'?.25:1}}
 if(C.fell)for(const o of C.tow){o.vy-=20*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.rx+=o.w*dt;o.rz+=o.wz*dt;if(o.y<0&&o.ph){o.ph=0;o.y=0;const I=ITEMS[o.k]||{top:1};if(I.top!==1){burst(o.x,.2,o.z,I.s,5);for(const b of bits)if(!b.cz){b.cz=1;b.vz+=S.v*.68+1.5}o.gone=1}else{o.vy=3;o.vx*=.4}if(ITEMS[o.k]&&o.i%3===0)snd.smash(o.k,o.i);puff(o.x,.3,o.z,1.6)}else if(o.y<0)o.y=0}
 if(t>=CUT)beginRun()}
const LADX=.5,LADY=4.2,LQ=new T.Quaternion,LE=new T.Euler;
// Tobo pochyla się na drabinie, powoli opuszcza filiżankę na szczyt i cofa trąbę. Chwila dumy, a potem wieża się przechyla.
function drawCut(){const C=cut,t=C.t,e=tobo.root,b=tobo.body,h=tobo.head,S0=.57,baseX=LADX,topY=LADY,idle=Math.exp(-t*7);
 const after=cl((t-PUT)/(FALL-PUT),0,1),w=C.fell?0:Math.sin(C.m*1.7)*.05*idle+Math.sin(t*9)*.018*ease(t)+Math.sin((t-PUT)*15)*.11*after*after+ease((after-.55)/.45)*.13;
 const lean=o=>w*(o.y/o.H)**1.6*(o.main?2.4:1.5*Math.sin(o.x*2));
 for(const o of C.tow)if(!o.gone){const l=C.fell?0:lean(o);if(o.y>.05||!C.fell||t<FALL+.48)put(o.k,o.x+l,o.y,o.z,o.rx||0,o.r,(o.rz||0)-l*.22,o.s)}
 const tipOf=()=>{e.updateMatrixWorld(true);return(C.tip||(C.tip=new T.Vector3)).set(.66,-1.24,1.34).applyMatrix4(h.matrixWorld)},top=C.H+.05;
 e.scale.setScalar(S0);b.rotation.z=0;
 if(t<FALL+.06){const reach=ease(t/.7),down=ease((t-.62)/(PUT-.62)),back=ease((t-PUT-.06)/.3),a=reach*(1-back*.75),k=C.m%5.2,lk=ease((k-2.4)/.3)*ease((4-k)/.3)*idle;
  tobo.mood(after>.5?'panic':t<PUT+.02&&t>.25?'run':'happy');tobo.pose('run',0,0);
  b.rotation.x=mixf(-.62,-.34,a)+Math.sin(C.m*1.7+.6)*.035*idle;b.rotation.z=Math.sin(C.m*1.1)*.03*idle;b.position.y=.15;
  tobo.legs[0].rotation.x=-1.1-a*.25+Math.sin(t*7)*.1*a;tobo.legs[1].rotation.x=-1.3+Math.sin(t*6+1)*.1*a;tobo.legs[2].rotation.x=.55-a*.3;tobo.legs[3].rotation.x=.55-a*.1;
  h.rotation.set(mixf(mixf(-.62,-.3,lk),-.42,a),mixf(.12,.95,Math.max(lk,ease((after-.1)/.3)*.6)),.12*lk);
  e.rotation.set(0,-1.2-a*.22,0);e.position.set(baseX,topY,1.1);
  // trąba trafia dokładnie nad szczyt wieży, więc filiżanka nigdy nie leci sama
  const q=reach*(1-back),tx=-.95+w*2.4+.05,ty=top+mixf(.42,0,down)+.1+Math.sin(t*34)*.012*reach*(1-down*.5),r0=b.rotation.x;
  if(q>0){let lo=-.95,hi=.1;for(let i=0;i<9;i++){const m=(lo+hi)/2;b.rotation.x=m;if(tipOf().y>ty)lo=m;else hi=m}b.rotation.x=mixf(r0,(lo+hi)/2,q)}
  const tip=tipOf();C.res=[tx-tip.x,ty-tip.y,1.3-tip.z,b.rotation.x];C.sx=(tx-tip.x)*q;e.position.x+=C.sx;e.position.z+=(1.3-tip.z)*q*.5;tipOf();
  if(t<PUT)put('cup',C.tip.x-.05,C.tip.y-.1,C.tip.z,0,.5,-w*.5,.8);else if(!C.fell)put('cup',-.95+w*2.4,top,1.3,0,.5,-w*.5,.8);
  C.ex=e.position.x;C.ey=e.position.y;C.rx=b.rotation.x}
 else{const q=cl((t-FALL-.06)/.56,0,1),y0=C.ey??topY;tobo.mood('panic');tobo.pose('fall',t);b.rotation.x=mixf(C.rx??-.5,0,q);b.position.y=0;e.position.set(mixf(C.ex??baseX,0,ease(q)),Math.max(0,y0+1.5*q-(y0+1.5)*q*q),mixf(1.1,0,q));h.rotation.set(-.05,0,0);e.rotation.set(0,-1.2+ease((q-.45)/.55)*(-Math.PI+1.2),Math.sin(q*3.14)*.5)}
 const lad=cl((t-FALL-.06)/.5,0,1),sx=(C.sx||0)*(1-lad);LE.setFromQuaternion(LQ.setFromEuler(LE.set(0,0,-sx/LADY-lad*lad*1.45)).multiply(QT.setFromEuler(EU.set(0,-1.15,0))));put('ladder',baseX+.05+lad*.5,0,1.1,LE.x,LE.y,LE.z,1.18*LADY/3.62)}
function beginRun(){state='run';S.gap=CFG.gapStart;tobo.pose('run',0);T0=0;S.hint=3.2}

// ================= KROK GRY =================
function step(dt){if(!(dt>0))return;if(state==='menu'){cut.m+=dt;S.phase+=dt*2;return}if(state==='cut'){stepCut(dt);bitsStep(dt);return}if(state==='over'){overStep(dt);bitsStep(dt);return}if(state!=='run')return;
 S.t+=dt;T0+=dt;S.hint-=dt;S.v=Math.min(CFG.speedMax,CFG.speed+S.t*CFG.speedUp);
 const ev=S.evs.find(e=>S.d>e.a&&S.d<e.b);S.ev=ev;
 S.slow=Math.max(0,S.slow-dt);S.bonk=Math.max(0,S.bonk-dt);if(S.spin>0){S.spin-=dt;S.ang+=dt*mixf(6,17,cl(S.spin/.9,0,1));S.tx+=Math.sin(S.spin*6)*2.2*dt;if(S.spin<=0){S.ang=0;S.dizzy=.7}}S.dizzy=Math.max(0,S.dizzy-dt);S.bumpT=Math.max(0,S.bumpT-dt);const sl=S.slow>0?S.slowK+(1-S.slowK)*(1-Math.min(1,S.slow/.25)):1;
 let k=sl*(ev?.k==='slide'?1.28:1);S.hop=Math.max(0,S.hop-dt);if(S.hop>0&&!S.pop&&S.hop<HOP*.55){S.pop=1;ringFx(1);flash(S.x,1,-S.d+.9,4.5);snd.o(900,180,.45,.16,'triangle');snd.n(2600,1.5,.35,.12)}if(S.ride>0&&S.ride<2){const q=Math.ceil(S.ride*2.5);if(q!==S.tk){S.tk=q;snd.o(780,780,.16,.07,'square')}}S.tip=Math.max(0,S.tip-dt);if(S.ride>0){S.ride-=dt;S.rt+=dt;k*=CFG.rideSpeed;if(S.ride<=0)endRide()}
 S.boost=Math.max(0,S.boost-dt);S.punch*=Math.exp(-11*dt);k*=1+.2*ease(S.boost/.6);if(ev&&ev.k!=='slide')k*=1.06;
 const v=S.v*k;S.cur=v;S.d+=v*dt;S.phase+=v*dt*.92;S.roll-=v*dt;
 // lawina: po błędzie podchodzi blisko, a bez kolejnych błędów słoń odzyskuje odległość
 const lv=cl(S.t/110,0,1),rest=S.ride>0?CFG.gapRide:mixf(CFG.gapRest[0],CFG.gapRest[1],lv);if(S.pull>0){const q=Math.min(S.pull,dt*7.5);S.pull-=q;S.gap-=q}else if((S.safe-=dt)<=0||S.ride>0)S.gap+=cl(rest-S.gap,-1*dt,(S.ride>0?4:S.t<4?1.6:mixf(CFG.recover[0],CFG.recover[1],lv))*dt);
 // sterowanie
 const kx=(keys.ArrowRight||keys.d||keys.D?1:0)-(keys.ArrowLeft||keys.a||keys.A?1:0);if(kx)S.tx=S.x+kx*2.1;else if(S.kx)S.tx=S.x;S.kx=kx;
 let lim=CFG.limit;const cv0=ev&&ev.k!=='slide'?crv(ev,S.d):0;S.tx-=cv0*.5*dt;if(ev!==S.lev){if(S.lev&&S.d>=S.lev.b-1)S.boost=.9;if(ev&&ev.k!=='slide')snd.skid();S.lev=ev}if(Math.abs(cv0)>.35&&R()<dt*26)puff(S.x+cv0*-.8,.2,-S.d+.8,1.1);S.tx=cl(S.tx,-lim,lim);
 const aim=S.tx; const ox=S.x;S.x=damp(S.x,aim,S.bonk>.5?4:S.spin>0?6:13,dt);S.vx=damp(S.vx,(S.x-ox)/dt,10,dt);
 // mnożnik
 if(S.ct>0){S.ct-=dt;if(S.ct<=0){S.combo=S.combo>=CFG.combo3?CFG.combo2:0;if(S.combo)S.ct=CFG.comboTime}}
 spawn();
 const rd=S.ride>0||S.hop>0,sp=S.spin>0||rd,hw=rd?CFG.rideW:sp?CFG.spinR:.62+.75*Math.abs(cv0),hd=rd?1.3:sp?2.3:.85;for(const it of items){if(!it.on||it.cool)continue;if(it.fuse&&(it.fuse-=dt)<=0){hit(it);continue}if(!sp&&ITEMS[it.t].k!=='L'&&Math.abs(it.x-S.x)>(it.w??ITEMS[it.t].w)+.62)continue;const I=ITEMS[it.t],dd=it.d-S.d;if(dd<hd+(it.dd??I.d??.4)&&dd>-(sp?1.6:hd)-.3&&Math.abs(it.x-S.x)<hw+(it.w??I.w))hit(it)}
 items=items.filter(i=>i.on&&i.d>S.d-S.gap-4);
 if(gate){if(!gate.done&&S.d>gate.d-1.1)passGate();if(gate.done){gate.t+=dt;if(gate.t>.28)gate.sink+=dt*(5+gate.sink*9);if(gate.sink>9)hideGate()}}
 for(const e of[S.ev])if(e?.k==='slide'&&R()<dt*16)puff(S.x+rr(-.8,.8),.2,-S.d+1,1);
 S.curve=cv0;S.dip=ev?.k==='slide'?Math.sin((S.d-ev.a)/(ev.b-ev.a)*3.14):0;
 const near=S.evs.find(e=>S.d>e.a-16&&S.d<e.b);const pre=near?cl((S.d-near.a+16)/22,0,1)*cl((near.b-S.d)/14,0,1):0;const nd=near&&near.k!=='slide'?near.dir*(near.k==='s'&&S.d>near.a+(near.b-near.a)*.4?-1:1):0;bend.value.x=damp(bend.value.x,nd*.0193*pre,4.5,dt);bend.value.y=damp(bend.value.y,near?.k==='slide'?-.0135*pre:-.0012,5,dt);
 if(rum&&ac)rum.gain.value=sndOn?.1+.9*cl(1-S.gap/7,0,1):0;
 if(S.gap<=.15)die();
 bitsStep(dt)}
function bitsStep(dt){const back=-S.d+S.gap+5;for(const b of bits){b.t+=dt;if(b.fall){if(b.t<.16)continue;b.a=(b.a||.05)+(b.va=(b.va||1)+9*dt)*dt;if(b.a>1.45){b.a=1.45;b.va*=-.25}continue}
  b.vy-=(b.light?7:21)*dt;if(b.light){b.vx*=1-1.6*dt;b.vy=Math.max(b.vy,-1.9);b.vz+=(0-b.vz)*.9*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.w*dt;b.rz+=b.w2*dt;const g=b.piv?.35:.08;if(b.rad?b.y<b.rad&&(b.y=b.rad,b.vy=Math.abs(b.vy)*.4,0):b.y<g){if(b.brk){b.dead=1;const q=ITEMS[b.k].s[0];burst(b.x,.2,b.z,[[q[0],3]],4);snd.smash(b.k,S.combo);continue}b.y=g;if(b.vy<-3&&!b.light){b.vy*=-.38;b.w*=.6;b.w2*=.6}else{b.vy=0;b.w=b.w2=0}b.vx*=.6;b.vz*=.62}if(b.flat)b.y=.02;if(Math.abs(b.x)>5.3){b.x=5.3*Math.sign(b.x);b.vx*=-.5}}
 bits=bits.filter(b=>b.z<back-(b.big?4:-2)&&b.t<9&&!b.dead);flashes=flashes.filter(f=>{if(f.run){f.x+=f.vx*dt;f.y+=f.vy*dt;f.z-=(S.cur||0)*dt}return(f.t+=dt)<(f.l||.13)});for(const p of dust){p.t+=dt;p.y+=p.vy*dt;p.x+=p.vx*dt}dust=dust.filter(p=>p.t<p.l)}
function die(){state='over';S.over=0;tobo.mood('panic');snd.crash(1.5);hitFx(1.4);if(rum)rum.gain.value=.5}
function overStep(dt){const a=S.over;S.over+=dt;if(gate?.done)hideGate();S.phase+=dt*12*Math.max(0,1-S.over/1.1);S.gap=damp(S.gap,-4.4,4,dt);bend.value.multiplyScalar(Math.exp(-4*dt));if(a<.9&&S.over>=.9){snd.o(160,520,.5,.16,'sine');if(rum)rum.gain.value=0;for(let i=0;i<8;i++)puff(S.x*.3+rr(-1,1),rr(2.4,3.4),-S.d+rr(-.5,1),1.5)}
 if(a<1.35&&S.over>=1.35)showEnd()}
// zapis rekordu i monet: po przegranej albo po wyjściu do menu
function bank(){const c=Math.floor(S.sum/CFG.zlNaMonete),rec=S.sum>best;if(rec){best=S.sum;save('tnj-rekord',best)}coins+=c;save('tnj-monety',coins);return{c,rec}}
function showEnd(){snd.sad();const{c:mon,rec}=bank();$('zar').textContent='Monety +'+mon;$('raz').textContent='razem '+num(coins);$('tot').textContent=fmt(S.sum);$('rek').className=rec?'on':'';$('best').textContent=rec?'':'Rekord: '+fmt(best);if(rec&&sndOn)setTimeout(()=>snd.o(150,60,.9,.14),1130);const ul=$('list');ul.textContent='';for(const[n,[c,v]]of Object.entries(S.count).sort((a,b)=>b[1][1]-a[1][1]).slice(0,3)){const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent=(c>1?c+' x ':'')+n.toLowerCase();b.textContent=fmt(v);li.append(a,b);ul.append(li)}const li=document.createElement('li');li.className='w';li.textContent=pick(['Świadek: gołąb. Odmawia zeznań.','Tobo twierdzi, że tylko przechodził.','Tobo twierdzi, że tak już było.','Podejrzany: duży, szary, niewinny.']);ul.append(li);$('end').classList.add('on');$('hud').style.opacity=0;$('pause').style.display='none'}
const num=n=>n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,' '):String(n),fmt=n=>num(n)+' zł';

// ================= RYSOWANIE =================
const CP=new T.Vector3(0,10,13),CL=new T.Vector3,cp=new T.Vector3,ct=new T.Vector3;
let DT=0;function view(dt){const CU=state==='cut'||state==='menu';DT=Math.min(dt,.05);const z=-S.d;for(const k in pools)pools[k].c=0;
 const P=PLACES[S.place];for(const k in floors)floors[k].visible=false;
 const first=S.walls.find(w=>w.b>S.d-14)||S.walls[0];
 // podłoga bieżącego miejsca (za drzwiami od razu nowa)
 {const f=floors[S.place];f.visible=true;const a=Math.ceil((S.d-16)/(TILE))*TILE;f.position.set(0,0,-a-CFG.half*10)}
 for(const w of S.walls)for(let d=Math.max(Math.floor(w.a/4)*4,Math.floor((S.d-20)/4)*4);d<Math.min(w.b,S.d+84);d+=4)for(const s of[-1,1])put('w_'+PLACES[w.p].walls,s*(CFG.half+.15),0,-d-2,0,s>0?0:Math.PI,0,1);
 S.walls=S.walls.filter(w=>w.b>S.d-24);
 for(const i of items)if(i.on){if(i.t==='ball')put('ball',i.x,.95+Math.sin(S.t*5)*.16,-i.d,.5,S.t*2.4,0,.72);else put(i.t,i.x,i.y,-i.d,i.rx,i.ry,i.rz,i.s)}
 for(const b of bits){if(b.fall){const s=b.fall;put(b.k,b.x-s*Math.sin(b.a)*.35,.12*Math.sin(b.a),b.z,0,b.ry,(s>0?1:1)*b.a*(1),1)}else if(b.piv){EU.set(b.rx,b.ry,b.rz);VP.set(0,-b.piv,0).applyEuler(EU);put(b.k,b.x+VP.x,b.y+b.piv*.3+VP.y+.3,b.z+VP.z,b.rx,b.ry,b.rz,b.s)}else put(b.k,b.x,b.y,b.z,b.rx,b.ry,b.rz,b.s*Math.min(1,(9-b.t)*2))}
 for(const p of dust){const q=p.t/p.l;put('dust',p.x,p.y,p.z,-.55,0,p.x*3,p.s*(.5+q)*(q>.6?(1-q)/.4:1))}
 for(const f of flashes){const q=f.t/(f.l||.13);put('flash',f.x,f.y,f.z,-.55,0,f.r,f.s*(.45+.75*Math.sqrt(q))*(q>.6?(1-q)/.4:1))}
 // lawina
 const rise=CU?ease((cut.t-FALL-.1)/.6):1,gz=CU?CFG.gapStart:S.gap>0&&cam.aspect>1?S.gap*.62:S.gap; // na szerokim ekranie dół obrazu jest bliżej słonia
 
 if(rise>.02)drawHeap(z+gz,(state==='run'?S.cur||S.v:state==='over'?10*Math.max(0,1-S.over/1.1):6)*dt,heapH(),rise);else core.visible=false;
 // słoń
 if(CU)drawCut();else{const e=tobo.root,panic=S.gap<2.6&&S.ride<=0;
  if(state==='over'&&S.over>.9){const q=S.over-.9,j=q<.3?ease(q/.3)*1.15:1.15-.15*ease((q-.3)/.15);tobo.mood('guilty');tobo.pose('run',0,0);e.scale.setScalar(.62);const H=heapH();e.position.set(0,H*.9-2.1+1.15*j,z+.6);e.rotation.set(0,0,0);tobo.head.rotation.set(-.12,Math.sin(q*1.6)*.28,.12);e.visible=true}
  else{e.visible=!(state==='over'&&S.over>.28);const sl=S.ev?.k==='slide',turn=S.curve||0;tobo.mood(S.bonk>0||S.spin>0||S.dizzy>0?'bonk':S.ride>0?'happy':panic||T0<.7?'panic':'run');if(sl)tobo.pose('slide',S.t);else tobo.pose('run',S.phase,S.slow>.3&&S.slowK<.2?.25:1);
   {const q=S.punch*.17;e.scale.set(.57*(1+q),.57*(1-q*.8),.57*(1+q*.5))}S.yaw=damp(S.yaw||0,cl(-S.vx*.055,-.5,.5)+turn*-1.05,10,dt);e.position.set(S.x,sl?.1:0,z+(S.bumpT>0?Math.sin(S.bumpT/.35*3.14)*.7:0));if(S.ride>0){const u=Math.min(1,S.rt/.32),p=Math.min(1,S.rt/.42),end=S.ride<2?Math.max(0,Math.sin(S.ride*15.7))*.09:0;put('ball',S.x,1,z,S.roll,0,0,(p<.6?1.22*ease(p/.6):1+.22*ease((1-p)/.4))+end);e.position.y=1.93*ease(u)+Math.sin(u*3.14)*1.1;tobo.pose('run',S.phase*1.25)}
   else if(S.hop>0){const u=1-S.hop/HOP,g=u<.25?1+.22*ease(u/.25):1.22*(1-ease((u-.25)/.3));if(g>.02)put('ball',S.x,1,z,S.roll,u*14,0,g);const w=cl((u-.1)/.9,0,1);e.position.y=1.93*(1-w*w)+Math.sin(w*3.14)*1.25;tobo.pose('fall',S.t*.5)}const wob=S.ride>0?Math.sin(S.t*7)*.09:0;if(S.spin>0){tobo.pose('fall',S.t*.6);e.position.y=.12}e.rotation.set((S.dip?-.12*S.dip:0)+(S.spin>0?Math.sin(S.ang*.8)*.2:0),Math.PI+S.yaw+S.ang,(S.spin>0?Math.cos(S.ang*.8)*.2:0)+(S.dizzy>0?Math.sin(S.dizzy*14)*.16:0)+cl(S.vx*.02,-.2,.2)+turn*.22+wob+(S.bonk>0?Math.sin(S.bonk*22)*.12:0));
   const back=panic||(S.t%9>7.6&&S.ride<=0)||T0<.5;S.look=damp(S.look||0,S.bonk>0?0:back?(S.x>0?-1.75:1.75):0,8,dt);tobo.head.rotation.set(S.ride>0?-.12:-.02,S.look,S.bonk>0?Math.sin(S.bonk*16)*.3:0)}}
 if(gate){for(const k in facades){const F=facades[k];F.f.position.y=-gate.sink;if(gate.done)F.f.rotation.x=-Math.min(.5,gate.sink*.1);if(k==='sklep')for(const h of F.lv)h.rotation.y=damp(h.rotation.y,h.userData.q*(gate.d-S.d<11?1.75:.35),9,dt)}}
 for(const k in pools){const p=pools[k];p.m.count=p.c;p.m.visible=p.c>0;if(p.c)p.m.instanceMatrix.needsUpdate=true}
 // kolor powietrza
 const fc=FC.set(P.fog);sc.fog.color.lerp(fc,1-Math.exp(-3*dt));sc.background.copy(sc.fog.color);
 // kamera
 const land=cam.aspect>1?1:0;
 if(CU){const q=ease((cut.t-FALL-.13)/.7);cp.set(mixf(.1,0,q),mixf(4.3,8.4,q),mixf(land?11.5:13,12.8,q));ct.set(mixf(.15,0,q),mixf(land?3.1:2.6,1.3,q),mixf(1,-4,q));CP.copy(cp);CL.copy(ct)}
 else if(state==='over'&&S.over>.3){cp.set(0,heapH()+2.5,z+(land?9:10.5));ct.set(0,heapH()+(land?-.6:-2.6),z);const k=1-Math.exp(-5*dt);CP.lerp(cp,k);CL.lerp(ct,k)}
 else{const rg=S.rg=damp(S.rg||0,S.ride>0?1:0,5,dt),dp=S.dip||0;cp.set(S.x*.42,9.6+rg*.9-dp*1.2,z+13.2+rg*1);ct.set(S.x*.34+(S.curve||0)*1.9,1-dp*.4,z-5.6);const k=T0<.9?1-Math.exp(-7*dt):1;const oz=CP.z;CP.lerp(cp,k);CL.lerp(ct,k);if(T0<.9){CP.z=mixf(oz-(S.cur||0)*dt,cp.z,1-Math.exp(-7*dt));CL.z=mixf(CL.z,ct.z,.4)}}
 shake*=Math.exp(-7*dt);const sh=shake;cam.position.copy(CP).add(VS.set(rr(-sh,sh),rr(-sh,sh),0));cam.up.set(Math.sin((S.curve||0)*.12),1,0);cam.lookAt(CL);
 sun.position.set(-7,17,z+5);sun.target.position.set(0,0,z-4);
 $('hud').style.opacity=CU||$('end').classList.contains('on')||state==='over'&&S.over>.8?0:1;drawHud();popStep(dt);$('danger').style.opacity=state==='run'?cl(1-S.gap/3,0,1)*.9:0;$('hint').style.opacity=state==='run'&&S.hint>0&&!S.moved?1:0;nope=Math.max(0,nope-dt);$('tap').style.opacity=state==='run'&&S.tip>0&&S.balls?1:0;
 // szerszy obraz przy większej prędkości
 const fk=state==='run'?cl((S.cur/S.v-1)*26,0,9):0;S.fov=damp(S.fov||0,fk,5,dt);cam.fov=baseFov+S.fov;cam.updateProjectionMatrix();
 ren.render(sc,cam)}
const FC=new T.Color;
function popStep(dt){for(const p of pops){p.t+=dt;VP.set(p.x,p.y+p.t*1.5,-Math.max(p.d,S.d-1)).project(cam);p.e.style.transform=`translate(${cl((VP.x+1)/2*innerWidth,58,innerWidth-58)}px,${(1-VP.y)/2*innerHeight}px) translate(-50%,-50%) rotate(${p.a}deg) scale(${p.t<.09?p.t*13:Math.max(1,1.17-(p.t-.09)*2)})`;p.e.style.opacity=cl((.9-p.t)*4,0,1)}pops=pops.filter(p=>p.t<.9||(p.e.remove(),0))}
let hs='',hm='',hb='',tagA=0,tagV=0;function drawHud(f){S.shown=S.sum-S.shown<2?S.sum:Math.ceil(S.shown+(S.sum-S.shown)*.3);const a=fmt(S.shown);if(a!==hs){if(a.length!==hs.length)$('sum').className=a.length>7?'d':'';$('sum').textContent=hs=a}const m=S.combo>=CFG.combo3?'x3':S.combo>=CFG.combo2?'x2':'';if(m!==hm||f){hm=m;if(m)$('mul').textContent=m;$('mul').className=m?'on':'';tagV+=m?70:0}const b=S.balls;if(b!==hb||f){const up=b>hb&&hb!=='';hb=b;if(b)KU.firstChild.textContent='x'+b;KU.className=b?'on'+(up?' hop':''):''}KU.style.opacity=state==='over'?0:1;
 tagV+=((-tagA*95-tagV*3.2)+(S.vx||0)*-5)*DT+(nope>0?60*DT:0);tagA=cl(tagA+tagV*DT,-9,9);TAG.style.transform=`rotate(${tagA.toFixed(2)}deg)`}
const KU=$('kule'),TAG=$('tag');KU.addEventListener('animationend',()=>KU.classList.remove('hop'));

// ================= STEROWANIE I EKRANY =================
let drag=null,taps=new Map,lastTap=-1e9;
// krótkie stuknięcie bez przesuwania; drugie w ciągu 0,33 s uruchamia kulę. Można też stukać drugim palcem, gdy pierwszy steruje.
cv.addEventListener('pointerdown',e=>{snd.init();ac?.resume?.();const n=performance.now();if(n-lastTap<330){lastTap=-1e9;useBall()}else taps.set(e.pointerId,{t:n,x:e.clientX,y:e.clientY});if(!drag)drag={id:e.pointerId,x:e.clientX};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||state!=='run')return;const w=Math.min(innerWidth,innerHeight*.62);S.tx=cl(S.tx+(e.clientX-drag.x)/w*13,-CFG.limit,CFG.limit);if(Math.abs(e.clientX-drag.x)>2)S.moved=1;drag.x=e.clientX});
const up=e=>{const p=taps.get(e.pointerId),n=performance.now();taps.delete(e.pointerId);if(e.type==='pointerup'&&p&&n-p.t<230&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<16)lastTap=n;if(drag?.id===e.pointerId)drag=null};for(const n of['pointerup','pointercancel'])cv.addEventListener(n,up);document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{snd.init();ac?.resume?.();keys[e.key]=1;if(/^Arrow[LR]|^[adAD]$/.test(e.key)&&S)S.moved=1;if(/^Arrow| /.test(e.key))e.preventDefault();if(e.repeat)return;if((e.key===' '||e.key==='Enter')&&state==='menu'){e.preventDefault();start()}else if((e.key===' '||e.key==='Enter')&&$('end').classList.contains('on')){e.preventDefault();again()}else if(e.key===' ')useBall();else if(e.key==='Escape'||e.key==='p')paused?resume():pause()});addEventListener('keyup',e=>keys[e.key]=0);addEventListener('blur',()=>{keys={}});
let paused=false;function pause(){if(state!=='run'&&state!=='cut')return;paused=true;if(rum)rum.gain.value=0;$('stop').classList.add('on')}function resume(){paused=false;last=performance.now();$('stop').classList.remove('on')}
function toMenu(){if(state==='run')bank();paused=false;$('stop').classList.remove('on');stop=shake=0;flashes=[];makeHeap();tobo.root.visible=true;last=performance.now();startCut()}
function again(){$('end').classList.remove('on');$('hud').style.opacity=1;$('pause').style.display='';reset();makeHeap();state='run';T0=.9;S.hint=0;S.gap=3.4;tobo.root.visible=true;CP.set(0,9.6,13.2);CL.set(0,1,-5.6)}
$('start').onclick=start;$('again').onclick=()=>{snd.init();ac?.resume?.();again()};$('pause').onclick=pause;$('resume').onclick=resume;$('domenu').onclick=toMenu;document.addEventListener('visibilitychange',()=>document.hidden&&pause());
const seg=(id,get,set)=>{const b=[...$(id).children],u=()=>b.forEach((x,i)=>x.setAttribute('aria-pressed',i===get()));b.forEach((x,i)=>x.onclick=()=>{set(i);u()});u()};seg('fx',()=>fx,i=>{fx=i;save('tnj-efekty',i)});seg('snd',()=>sndOn?0:1,i=>{sndOn=i===0;save('tnj-dzwiek',sndOn?1:0);if(sndOn)snd.init()});

// ================= PĘTLA =================
let slowF=0;function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(paused||document.hidden||window.tnjStop)return;
 // jeśli telefon nie nadąża, zmniejsz ostrość obrazu
 if(dt>.024)slowF++;else slowF=Math.max(0,slowF-.5);if(slowF>50&&dpr>1){dpr=Math.max(1,dpr-.35);slowF=0;fit()}
 if(!(dt>0))return; // pierwsza klatka po pauzie może mieć zerową długość
 if(stop>0){stop-=dt;dt*=.06}step(dt);view(dt)}
try{await Promise.all([document.fonts.load('40px Szyld','BANK'),document.fonts.load('40px Szyld','zł'),document.fonts.load('18px Kasa','aż')])}catch{}
buildFacades();makeHeap();fit();startCut();
// rozgrzewka: wszystko raz narysować, żeby gra nie szarpnęła w trakcie
for(const k in facades)facades[k].f.visible=true;for(const k in pools){pools[k].m.count=1;pools[k].m.visible=true;pools[k].m.setMatrixAt(0,Z4)}for(const k in floors)floors[k].visible=true;ren.compile(sc,cam);ren.render(sc,cam);hideGate();
view(0);window.tnj={cut:()=>cut,get S(){return S},get state(){return state},CFG,step,view,ren,again,items:()=>items,startCut,start,pause,resume,toMenu,useBall,setFx:i=>fx=i,gate:()=>gate};
requestAnimationFrame(()=>{$('load').style.opacity=0;setTimeout(()=>$('load').remove(),260);last=performance.now();requestAnimationFrame(frame)});
