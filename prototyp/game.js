// „To nie ja!” prototyp. Logika gry, kamera, lawina, scenka startowa i dźwięk. Modele są w models.js.
import * as T from 'three';
import {RoomEnvironment} from './lib/RoomEnvironment.js';
import {makeAtlas,makeProps,makeWalls,makeFacade,Elephant,bend,bendy,DOOR} from './models.js';
const $=i=>document.getElementById(i),R=Math.random,rr=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)],cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mixf=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t,0,1);return t*t*(3-2*t)},damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));

// ================= USTAWIENIA DO STROJENIA =================
const CFG={
 speed:12.5,speedMax:17,speedUp:.045,      // prędkość słonia: start, maksimum, przyrost na sekundę
 avStart:.95,avEnd:1.075,avTime:140,       // prędkość lawiny względem słonia: na początku, na końcu, po ilu sekundach
 mercy:.9,                                // gdy lawina jest tuż za słoniem, lekko zwalnia i daje szansę uciec
 gap:7,gapMax:8.5,                         // odległość lawiny na starcie i największa
 bigSlow:.42,bigTime:.38,hardSlow:.12,hardTime:.62, // hamowanie: duża rzecz, rzecz nie do zbicia
 combo2:30,combo3:90,comboTime:2,          // po ilu trafieniach x2 i x3, po ilu sekundach przerwy mnożnik spada
 rageLight:.0125,rageBig:.035,rageTime:5,rageSpeed:1.35,calm:6, // szał
 section:230,                              // długość miejsca w metrach
 half:5.6,limit:4.25};                     // połowa szerokości korytarza i zakres ruchu słonia
const FX=[{n:.45,shake:.35,slow:0},{n:1,shake:1,slow:1},{n:1.8,shake:1.8,slow:1}];

// rodzaje rzeczy: k: L mała, B duża, H nie do zbicia; v: złote; w,d: połowa szerokości i głębokości; s: odłamki [rodzaj, ile]; top: przewraca się w całości
const ITEMS={
 cup:{n:'Filiżanka',k:'L',v:2,w:.45,s:[['shard',4]]},cup2:{n:'Filiżanka',k:'L',v:2,w:.45,s:[['shard',4]]},
 plates:{n:'Stos talerzy',k:'L',v:6,w:.55,s:[['shardB',8]]},pot:{n:'Czajniczek',k:'L',v:8,w:.55,s:[['shard',6]]},pot2:{n:'Czajniczek',k:'L',v:8,w:.55,s:[['shard',6]]},
 vase:{n:'Wazon',k:'L',v:10,w:.55,s:[['shard',7]]},vase2:{n:'Wazon',k:'L',v:10,w:.55,s:[['shardB',7]]},vaseO:{n:'Wazon malowany',k:'L',v:25,w:.6,s:[['shardO',12],['shard',3]],hot:1},
 tower:{n:'Wieża filiżanek',k:'L',v:8,w:.5,s:[['shard',5],['shardB',4],['shardO',2]]},chair:{n:'Krzesło',k:'L',v:15,w:.6,top:1,s:[]},carton:{n:'Karton',k:'L',v:3,w:.6,top:1,s:[['chip',2]]},
 sign:{n:'Zakaz słoni',k:'L',v:12,w:.6,top:1,s:[]},
 shelf:{n:'Regał porcelany',k:'B',v:40,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},shelf2:{n:'Regał porcelany',k:'B',v:40,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},
 kredens:{n:'Kredens',k:'B',v:80,w:1.15,d:.55,s:[['plank',10],['metal',8],['shard',8],['shardO',5]]},
 lada:{k:'H',w:1.35,d:.65},filar:{k:'H',w:.7,d:.7},safe:{k:'H',w:.9,d:.7},
 pig:{n:'Skarbonka',k:'L',v:20,w:.7,s:[['coin',16]],hot:1},plant:{n:'Kwiatek',k:'L',v:6,w:.5,s:[['leafy',8],['chip',3]]},rope:{n:'Barierka',k:'L',v:6,w:.95,top:1,s:[]},cash:{n:'Paczka banknotów',k:'L',v:15,w:.7,s:[['bill',18]],hot:1},
 atm:{n:'Bankomat',k:'B',v:120,w:.75,d:.6,s:[['metal',10],['bill',22],['coin',8]],hot:1},desk:{n:'Biurko',k:'B',v:60,w:1.1,d:.55,s:[['plank',10],['bill',6]]}};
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
function fit(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=cl(2*Math.atan(9/(32*cam.aspect))*57.3,40,66);cam.updateProjectionMatrix()}addEventListener('resize',fit);

const atlas=makeAtlas(),MAT=bendy(new T.MeshStandardMaterial({map:atlas,roughness:.5}),1),props=makeProps();makeFacade.props=props;
// pula: jedna siatka rysowana wiele razy
const M4=new T.Matrix4,Z4=new T.Matrix4().makeScale(0,0,0),VP=new T.Vector3,VS=new T.Vector3,QT=new T.Quaternion,EU=new T.Euler,pools={};
function pool(name,geo,n,mat=MAT,sh=true){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);return pools[name]={m,n,c:0}}
function put(name,x,y,z,rx,ry,rz,s,sy=s){const p=pools[name];if(p.c>=p.n)return;M4.compose(VP.set(x,y,z),QT.setFromEuler(EU.set(rx,ry,rz)),VS.set(s,sy,s));p.m.setMatrixAt(p.c++,M4)}
const CAP={shard:330,shardB:220,shardO:110,coin:170,bill:150,plank:110,chip:60,metal:90,leafy:60,stoney:60,shelf:34,shelf2:34,cup:60,cup2:50,vase:50,vase2:50,pot:40,pot2:40,chair:60,carton:40,pig:40};
for(const k in props)pool(k,props[k],CAP[k]||24);
{const w=makeWalls();pool('w_sklep',w.sklep,70,MAT,false);pool('w_bank',w.bank,70,MAT,false)}
// kurz
const dustT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),G=g.createRadialGradient(28,26,2,32,32,31);G.addColorStop(0,'rgba(255,248,232,.75)');G.addColorStop(.6,'rgba(250,226,192,.4)');G.addColorStop(1,'rgba(245,210,170,0)');g.fillStyle=G;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
pool('dust',new T.PlaneGeometry(1,1),90,bendy(new T.MeshBasicMaterial({map:dustT,transparent:true,depthWrite:false})),false).m.receiveShadow=false;
// podłogi
const floors={};for(const k in PLACES){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),[a,b]=PLACES[k].floor;g.fillStyle=a;g.fillRect(0,0,256,256);g.fillStyle=b;g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);g.strokeStyle='#00000014';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,30);t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(CFG.half*2,CFG.half*20,1,60),bendy(new T.MeshStandardMaterial({map:t,roughness:.75})));m.rotation.x=-Math.PI/2;m.receiveShadow=true;m.frustumCulled=false;m.visible=false;sc.add(m);floors[k]=m}
const TILE=CFG.half*2/3;
// lawina: ciemne wnętrze pod rzeczami
const core=new T.Mesh(new T.SphereGeometry(1,28,16),bendy(new T.MeshStandardMaterial({color:'#b79c8a',roughness:.9})));core.frustumCulled=false;sc.add(core);
const tobo=new Elephant;sc.add(tobo.root);tobo.root.traverse(o=>o.frustumCulled=false);

// ================= STAN =================
let S,state='load',items=[],bits=[],dust=[],heap=[],gate=null,facades={},fx=1,sndOn=true,best=0,tiltX=0,keys={},last=0,acc=0,slowmo=0,shake=0,T0=0,pops=[];
try{best=+localStorage.getItem('tnj-rekord')||0;const f=localStorage.getItem('tnj-efekty');if(f!==null)fx=cl(+f,0,2);sndOn=localStorage.getItem('tnj-dzwiek')!=='0'}catch{}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function reset(){S={d:0,x:0,tx:0,vx:0,t:0,v:CFG.speed,gap:CFG.gap,slow:0,slowK:1,combo:0,ct:0,sum:0,shown:0,rage:0,raging:0,calm:0,big:1,place:'sklep',next:0,end:0,lane:2,row:0,curve:0,ev:null,evs:[],phase:0,count:{},bonk:0,sign:0,hint:3.2,near:0,over:0,rooms:1,bumpT:0,walls:[]};items=[];bits=[];dust=[];pops.forEach(p=>p.e.remove());pops=[];bend.value.set(0,0);hideGate();room('sklep',0,1);drawHud(1)}
function room(place,from,first){S.place=place;S.start=from;S.end=from+CFG.section;S.next=from+(first?22:15);S.wallNext=from+(first?-16:1);S.bigNext=S.next+18;S.hardNext=S.next+(first?45:12);
 S.evs=[{k:'turn',a:from+62,b:from+102,dir:R()<.5?-1:1},{k:'slide',a:from+135,b:from+180}];if(R()<.5)S.evs=[{k:'slide',a:from+62,b:from+106},{k:'turn',a:from+138,b:from+178,dir:R()<.5?-1:1}];
 S.walls=S.walls.filter(w=>w.b>S.d-22);S.walls.push({a:first?from-40:from,b:S.end,p:place})}
const LX=[-3.1,-1.55,0,1.55,3.1];
const add=(t,x,d,o={})=>items.push({t,x,d,y:0,rx:0,ry:0,rz:0,s:1,on:1,...o});
// rozkłada rzeczy przed słoniem; zawsze zostawia bezpieczny szlak z małych rzeczy
function spawn(){const P=PLACES[S.place],far=S.d+78;
 while(S.next<Math.min(far,S.end-13)){const d=S.next,inS=S.evs.find(e=>d>e.a-4&&d<e.b+4);
  if(R()<.55)S.lane=cl(S.lane+(R()<.5?-1:1),0,4);const hot=R()<.13,t=hot?pick(P.hot):pick(P.light);
  add(t,LX[S.lane]+rr(-.25,.25),d,{ry:t==='pig'?rr(-.5,.5):t==='rope'?0:rr(-.6,.6)});
  const free=[0,1,2,3,4].filter(l=>Math.abs(l-S.lane)>=2);
  if(d>S.hardNext&&free.length&&S.calm<=0){let l=pick(free);const h=pick(P.hard),x=h==='lada'?(l<2?-3.1:l>2?3.1:0):LX[l];if(Math.abs(x-LX[S.lane])>2.5){add(h,x,d);S.hardNext=d+rr(11,20)*(1.25-.5*cl(S.t/90,0,1))/(1+P.ph)}}
  else if(d>S.bigNext&&free.length){const b=pick(P.big);add(b,LX[pick(free)],d,{});S.bigNext=d+rr(13,24)}
  else if(R()<.45&&free.length)add(pick(P.light),LX[pick(free)]+rr(-.3,.3),d+rr(-1,1),{ry:rr(-.6,.6)});
  if(!S.sign&&S.t>6&&R()<.02){S.sign=1;add('sign',S.lane<2?3.6:-3.6,d+1.5,{})}
  S.next+=inS?2.5:3.1}
 while(S.wallNext<Math.min(far,S.end-5)){for(const s of[-1,1])if(R()<P.pw){const t=pick(P.wall),sh=t.startsWith('shelf');add(t,s*(sh?5:4.75),S.wallNext,{ry:sh?(s>0?0:Math.PI):-s*Math.PI/2,wall:s,w:sh?.5:.5,dd:sh?1.15:t==='desk'?1.1:.75})}S.wallNext+=2.75}
 if(!gate&&S.end<S.d+80)showGate()}

// ================= DRZWI =================
function buildFacades(){for(const k of['bank','sklep']){const f=makeFacade(k,'Lilita'),p=f.userData.parts,mk=(g,par=f)=>{const m=new T.Mesh(g,MAT);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;par.add(m);return m};
  mk(p.body);const top=mk(f.userData.top);top.position.set(0,6.1,.35);top.scale.setScalar(k==='bank'?1.15:1.9);const s=new T.Mesh(new T.PlaneGeometry(4.6,.63),bendy(new T.MeshStandardMaterial({map:f.userData.sign,roughness:.7})));s.position.set(0,4.27,.97);s.frustumCulled=false;f.add(s);
  const bg=new T.Mesh(new T.PlaneGeometry(5.5,4.4),bendy(new T.MeshBasicMaterial({color:k==='bank'?'#ffe08a':'#ffe9c4'})));bg.position.set(0,2.2,-1.6);bg.frustumCulled=false;f.add(bg);
  const shut=mk(p.shut),broke=mk(p.broke),lv=[-1,1].map(q=>{const h=new T.Group;h.position.set(q*DOOR/2,0,0);h.scale.x=-q;f.add(h);mk(p.leaf,h);h.userData.q=q;return h});
  f.visible=false;sc.add(f);facades[k]={f,bg,shut,broke,lv,k}}}
function showGate(){const side=R()<.5?-1:1;gate={d:S.end,side,done:0,sink:0,t:0};for(const k in facades){const F=facades[k],s=k==='bank'?side:-side;F.s=s;F.f.visible=true;F.f.position.set(s*2.82,0,-gate.d);F.f.rotation.set(0,0,0);F.bg.visible=true;const closed=k==='bank';F.shut.visible=closed;F.broke.visible=false;for(const h of F.lv){h.visible=!closed;h.rotation.y=h.userData.q*.35}}}
function hideGate(){gate=null;for(const k in facades)facades[k].f.visible=false}
function passGate(){const wall=S.raging>0&&Math.abs(S.x)<1.15,k=wall?pick(['bank','sklep']):S.x*gate.side>0?'bank':'sklep',F=facades[k];gate.done=1;gate.k=k;S.rooms++;
 for(const q in facades)facades[q].bg.visible=false;
 if(wall||k==='bank'){if(!wall){F.shut.visible=false;F.broke.visible=true}burst(S.x,1.3,-gate.d,[['plank',16],['chip',10],...(wall?[['stoney',16]]:[])],9);hitFx(1.2);snd.crash(1.3);if(wall){gain(150,'Ściana');popup('+'+S.last+' zł',S.x,3)}else gain(60,'Drzwi banku')}else{snd.crash(.4);for(const h of F.lv)h.open=1}
 if(FX[fx].slow)slowmo=.42;for(let i=0;i<14;i++)puff(S.x+rr(-2.4,2.4),rr(.3,2.6),-gate.d+rr(-1,1),rr(1.4,2.8));
 S.gap=Math.min(CFG.gapMax,S.gap+1.5);S.evs=[];room(k,gate.d)}

// ================= ROZBIJANIE =================
function puff(x,y,z,s){if(dust.length<88)dust.push({x,y,z,s,t:0,l:rr(.5,.9),vy:rr(.4,1.4),vx:rr(-.8,.8)})}
function burst(x,y,z,list,pow=6){for(const[k,n]of list){const m=Math.max(1,Math.round(n*[.6,1,1.4][fx]));for(let i=0;i<m;i++){const a=rr(0,6.28),q=rr(.3,1)*pow*.62,light=k==='bill'||k==='leafy';bits.push({k,x:x+rr(-.4,.4),y:y+rr(-.3,.6),z:z+rr(-.4,.4),vx:Math.cos(a)*q,vy:rr(.5,1)*pow*(light?.9:1),vz:Math.sin(a)*q-S.v*(light?.55:.68),rx:rr(0,6),ry:rr(0,6),rz:rr(0,6),w:rr(-9,9),w2:rr(-9,9),s:k==='stoney'?rr(.5,1.1):rr(.75,1.25),light,t:0})}}
 if(bits.length>560)bits.splice(0,bits.length-560)}
function gain(v,n){const m=S.raging>0?1:S.combo>=CFG.combo3?3:S.combo>=CFG.combo2?2:1,a=v*m;S.sum+=a;S.last=a;const c=S.count[n]??=[0,0];c[0]++;c[1]+=a;return a}
const hitFx=k=>{shake=Math.max(shake,.16*k*FX[fx].shake)};
function popup(t,x,y){while(pops.length>1)pops.shift().e.remove();const e=document.createElement('div');e.className='pop';e.textContent=t;document.body.append(e);pops.push({e,x,y,d:S.d+1,t:0})}
function hit(it){const I=ITEMS[it.t],rage=S.raging>0,z=-it.d;
 if(I.k==='H'&&!rage){S.x+=Math.sign(S.x-it.x||1)*.35;S.tx=S.x+Math.sign(S.x-it.x||1)*1.2;it.cool=1;S.slow=CFG.hardTime;S.slowK=CFG.hardSlow;S.combo=0;S.ct=0;S.bonk=.9;S.bumpT=.35;hitFx(1);snd.bonk();puff(S.x,1.2,-S.d-1,1.6);return}
 it.on=0;S.combo++;S.ct=CFG.comboTime;
 if(I.k==='H'){burst(it.x,1.2,z,[['stoney',14],['metal',it.t==='safe'?8:0],['coin',it.t==='safe'?24:0]].filter(a=>a[1]),9);gain(60,it.t==='safe'?'Sejf':it.t==='filar'?'Filar':'Kamienna lada');popup('+'+S.last+' zł',it.x,2.6);snd.crash(1.4);hitFx(1.3);for(let i=0;i<5;i++)puff(it.x+rr(-1,1),rr(.3,2),z,2.2);return}
 const a=gain(I.v,I.n);
 if(I.k==='B'){if(!rage){S.slow=CFG.bigTime;S.slowK=S.t-(S.lastBig||-9)<1?.68:CFG.bigSlow;S.lastBig=S.t}popup('+'+a+' zł',it.x*.8,2.6);hitFx(.9);snd.crash(1);for(let i=0;i<5;i++)puff(it.x+rr(-.8,.8),rr(.2,2),z+rr(-.6,.6),rr(1.4,2.4))}else{snd.smash(it.t,S.combo);if(I.hot)hitFx(.25);puff(it.x,.3,z,1.1)}
 if(!rage&&S.calm<=0)S.rage=Math.min(1,S.rage+(I.k==='B'?CFG.rageBig:CFG.rageLight));
 burst(it.x,I.k==='B'?1.4:.5,z,I.s,rage?9:I.k==='B'?7.5:6.2);
 if(I.top){const o=Math.sign(it.x-S.x)||1;if(it.wall)bits.push({k:it.t,big:1,x:it.x,y:0,z,vx:0,vy:0,vz:-S.v*.25,rx:0,ry:it.ry,rz:0,w:0,w2:0,s:1,fall:it.wall,t:0});else bits.push({k:it.t,x:it.x,y:.5,z,vx:o*rr(1,3.6),vy:rr(4.5,7.5),vz:-S.v*rr(.75,1.1),rx:it.rx,ry:it.ry,rz:0,w:rr(-9,-4),w2:rr(-5,5),s:1,t:0,piv:.6})}}
function startRage(){S.raging=CFG.rageTime;S.rage=1;hitFx(1);snd.rage();popup('!!!',S.x,3.4)}

// ================= LAWINA =================
const HK=['shard','shard','shard','shardB','shardB','plank','chair','cup','cup2','vase','vase2','pot','pot2','shardO','carton'],HB=['coin','coin','bill','bill','pig','metal','plank','chair','leafy'];
function makeHeap(){heap=[];for(let i=0;i<340;i++)heap.push({u:R(),x:rr(-5.5,5.5),k:pick(HK),r:rr(0,6),r2:rr(0,6),s:rr(.95,1.5),sp:rr(.75,1.25),j:rr(-.25,.35)})}
const heapH=()=>1.5+Math.min(2.1,S.sum/2600);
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
 smash(t,c){const k=2**([0,2,4,7,9][c%5]/12+Math.min(2,Math.floor(c/10)*.25));if(t==='pig'||t==='cash'){for(let i=0;i<5;i++)snd.o(1500*rr(.9,1.5),1400,.13,.16,'triangle',i*.045);snd.n(3000,1,.2,.1)}else if(ITEMS[t].top||t==='plant'){snd.o(190*k,90,.5,.1,'triangle');snd.n(900,1,.35,.09)}else{snd.n(rr(3200,5200),2.5,.5,.15);for(let i=0;i<3;i++)snd.o(1250*k*rr(.98,1.5),900*k,.12,.12,'sine',i*.022)}},
 crash(p){snd.n(700,.7,.9*Math.min(1,p),.4*p,'lowpass');snd.o(120,40,.8,.3);for(let i=0;i<7;i++)snd.n(rr(2000,6000),3,.3,.13,'bandpass',i*.04)},
 bonk(){snd.o(330,110,.9,.22,'triangle');snd.o(165,70,.7,.3);snd.o(700,420,.2,.5,'sine',.1)},
 rage(){snd.o(220,620,.45,.35,'sawtooth');snd.o(330,880,.35,.5,'sawtooth',.12);snd.n(500,1,.6,.5,'lowpass')},
 sad(){[392,370,349,262].forEach((f,i)=>snd.o(f,f*.97,.35,i===3?.6:.2,'triangle',i*.2))}};

// ================= SCENKA STARTOWA =================
const CUT=1.55;let cut=null;
function startCut(){reset();state='cut';S.d=0;const P=['chair','vase2','plates','pot','carton','vase','cup2'],HH={chair:1.02,vase2:1.18,pot:.9,plates:.82,carton:.75,vase:1.44,cup:.6,cup2:.6,pot2:.9,vaseO:1.7};let y=0;
 cut={t:0,tow:P.map((k,i)=>{const s=k==='chair'||k==='carton'?1:.8,o={k,y,x:-.95+Math.sin(i*1.9)*.14,s,r:rr(0,6),i,a:0};if(k==='chair')o.r=.3;y+=HH[k]*s*.93;return o}),H:0,fell:0};cut.H=y}
function stepCut(dt){const C=cut;C.t+=dt;const t=C.t;S.phase+=dt*9;S.t=0;
 if(t>.72&&!C.fell){C.fell=1;snd.crash(1);S.sum+=120;for(const o of C.tow){const h=o.y/C.H;o.vx=rr(1.2,3.6)*(.5+h);o.vy=rr(.5,3);o.vz=rr(-.8,2.2);o.w=rr(-7,7);o.wz=rr(-6,2);o.rx=0;o.rz=0;o.ph=1}}
 if(C.fell)for(const o of C.tow){o.vy-=20*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z=(o.z||1.2)+o.vz*dt;o.rx+=o.w*dt;o.rz+=o.wz*dt;if(o.y<0&&o.ph){o.ph=0;o.y=0;const I=ITEMS[o.k];if(!I.top){burst(o.x,.2,o.z,I.s,5);for(const b of bits)if(!b.cz){b.cz=1;b.vz+=S.v*.68+1.5}o.gone=1}else{o.vy=3;o.vx*=.4}snd.smash(o.k,o.i);puff(o.x,.3,o.z,1.6)}else if(o.y<0)o.y=0}
 if(t>=CUT)beginRun()}
function drawCut(){const C=cut,t=C.t,w=t<.72?Math.sin(t*17)*.05*ease(t/.72)*3+ease((t-.45)/.27)*.1:0;
 for(const o of C.tow)if(!o.gone){const lean=C.fell?0:w*(o.y/C.H)**1.6*2.4;put(o.k,o.x+lean,o.y,o.z??1.2,o.rx||0,o.r,(o.rz||0)-(C.fell?0:lean*.22),o.s)}
 // filiżanka w trąbie, potem na szczycie
 const up=ease((t-.16)/.26),top=C.H+.05;if(!C.fell){const q=C.tip||(C.tip=new T.Vector3);put('cup',mixf(q.x-.05,-.95+w*2.4,up),mixf(q.y-.1,top,up)+Math.sin(up*3.14)*.25,mixf(q.z,1.2,up),0,.5,-w*.5,.8)}
 const ft=cl((t-.78)/.5,0,1);put('ladder',1.3+ft*.7,0,1.1,0,-1.15,-ease(ft)*1.5,1.18);
 const e=tobo.root,b=tobo.body,S0=.57,topY=3.62;e.scale.setScalar(S0);
 if(t<.78){tobo.mood(t<.4?'happy':'panic');tobo.pose('run',0,0);b.rotation.x=-.62-.06*Math.sin(t*9);b.position.y=.15;tobo.legs[0].rotation.x=-1.1+Math.sin(t*20)*.2;tobo.legs[1].rotation.x=-1.3-Math.sin(t*20)*.2;tobo.legs[2].rotation.x=.55;tobo.legs[3].rotation.x=.55;{const a=ease((t-.42)/.12);tobo.head.rotation.set(mixf(-.62,.05,a),mixf(.12,.6,a),0)};e.position.set(1.25,topY,1.1);e.rotation.set(0,-1.2,0);e.updateMatrixWorld(true);(C.tip||(C.tip=new T.Vector3)).set(.66,-1.24,1.34).applyMatrix4(tobo.head.matrixWorld)}
 else{const q=cl((t-.78)/.52,0,1);tobo.mood('panic');tobo.pose('fall',t);b.rotation.x=mixf(-.62,0,q);b.position.y=0;e.position.set(mixf(1.25,0,ease(q)),Math.max(0,topY+1.5*q-(topY+1.5)*q*q),mixf(1.1,0,q));tobo.head.rotation.set(-.05,0,0);e.rotation.set(0,-1.2+ease((q-.45)/.55)*(-Math.PI+1.2),Math.sin(q*3.14)*.5)}}
function beginRun(){state='run';tobo.pose('run',0);T0=0;S.hint=3.2}

// ================= KROK GRY =================
function step(dt){if(state==='cut'){stepCut(dt);bitsStep(dt);return}if(state==='over'){overStep(dt);bitsStep(dt);return}if(state!=='run')return;
 S.t+=dt;T0+=dt;S.hint-=dt;S.v=Math.min(CFG.speedMax,CFG.speed+S.t*CFG.speedUp);
 const ev=S.evs.find(e=>S.d>e.a&&S.d<e.b);S.ev=ev;
 S.slow=Math.max(0,S.slow-dt);S.bonk=Math.max(0,S.bonk-dt);S.bumpT=Math.max(0,S.bumpT-dt);const sl=S.slow>0?S.slowK+(1-S.slowK)*(1-Math.min(1,S.slow/.25)):1;
 let k=sl*(ev?.k==='slide'?1.28:1);if(S.raging>0){S.raging-=dt;S.rage=Math.max(0,S.raging/CFG.rageTime);k*=CFG.rageSpeed;if(S.raging<=0){S.rage=0;S.calm=CFG.calm}}else if(S.calm>0)S.calm-=dt;
 if(S.rage>=1&&S.raging<=0)startRage();
 S.big=damp(S.big,S.raging>0?1.7:1,7,dt);
 const v=S.v*k,av=S.v*mixf(CFG.avStart,CFG.avEnd,cl(S.t/CFG.avTime,0,1))*(ev?.k==='slide'?1.27:1)*(S.raging>0?1.12:1)*(S.gap<2.6&&S.raging<=0?CFG.mercy-.12*cl(1-S.t/25,0,1)+.08*cl(S.t/90,0,1):1);
 S.cur=v;S.d+=v*dt;S.phase+=v*dt*.92;S.gap=Math.min(CFG.gapMax,S.gap+(v-av)*dt);
 // sterowanie
 const kx=(keys.ArrowRight||keys.d||keys.D?1:0)-(keys.ArrowLeft||keys.a||keys.A?1:0);if(kx)S.tx=S.x+kx*2.1;else if(S.kx)S.tx=S.x;S.kx=kx;
 let lim=CFG.limit;if(ev?.k==='turn')S.tx+=ev.dir*-2.2*dt*Math.sin((S.d-ev.a)/(ev.b-ev.a)*3.14);S.tx=cl(S.tx,-lim,lim);
 const dg=gate?gate.d-S.d:99;let aim=S.tx;if(gate&&!gate.done&&dg<13&&!(S.raging>0&&Math.abs(S.x)<1.15)){const c=(S.x>=0?1:-1)*2.82;aim=mixf(S.tx,c,ease((13-dg)/6));if(dg<7)S.tx=aim}
 const ox=S.x;S.x=damp(S.x,aim,S.bonk>.5?4:13,dt);S.vx=damp(S.vx,(S.x-ox)/dt,10,dt);
 // mnożnik
 if(S.ct>0){S.ct-=dt;if(S.ct<=0){S.combo=S.combo>=CFG.combo3?CFG.combo2:0;if(S.combo)S.ct=CFG.comboTime}}
 spawn();
 const hw=.62*S.big,hd=.85*S.big;for(const it of items){if(!it.on||it.cool)continue;const I=ITEMS[it.t],dd=it.d-S.d;if(dd<hd+(it.dd??I.d??.4)&&dd>-hd-.3&&Math.abs(it.x-S.x)<hw+(it.w??I.w))hit(it)}
 items=items.filter(i=>i.on&&i.d>S.d-S.gap-4);
 if(gate){if(!gate.done&&S.d>gate.d-1.1)passGate();if(gate.done){gate.t+=dt;if(gate.t>.28)gate.sink+=dt*(5+gate.sink*9);if(gate.sink>9)hideGate()}}
 for(const e of[S.ev])if(e?.k==='slide'&&R()<dt*16)puff(S.x+rr(-.8,.8),.2,-S.d+1,1);
 S.curve=ev?.k==='turn'?Math.sin((S.d-ev.a)/(ev.b-ev.a)*3.14)*ev.dir:0;S.dip=ev?.k==='slide'?Math.sin((S.d-ev.a)/(ev.b-ev.a)*3.14):0;
 const near=S.evs.find(e=>S.d>e.a-16&&S.d<e.b);const pre=near?cl((S.d-near.a+16)/22,0,1)*cl((near.b-S.d)/14,0,1):0;bend.value.x=damp(bend.value.x,near?.k==='turn'?near.dir*.0125*pre:0,5,dt);bend.value.y=damp(bend.value.y,near?.k==='slide'?-.0105*pre:-.0012,5,dt);
 if(rum&&ac)rum.gain.value=sndOn?.1+.9*cl(1-S.gap/6,0,1):0;
 if(S.gap<=.15)die();
 bitsStep(dt)}
function bitsStep(dt){const back=-S.d+S.gap+5;for(const b of bits){b.t+=dt;if(b.fall){if(b.t<.16)continue;b.a=(b.a||.05)+(b.va=(b.va||1)+9*dt)*dt;if(b.a>1.45){b.a=1.45;b.va*=-.25}continue}
  b.vy-=(b.light?7:21)*dt;if(b.light){b.vx*=1-1.6*dt;b.vy=Math.max(b.vy,-1.9);b.vz+=(0-b.vz)*.9*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.w*dt;b.rz+=b.w2*dt;const g=b.piv?.35:.08;if(b.y<g){b.y=g;if(b.vy<-3&&!b.light){b.vy*=-.38;b.w*=.6;b.w2*=.6}else{b.vy=0;b.w=b.w2=0}b.vx*=.6;b.vz*=.62}if(Math.abs(b.x)>5.3){b.x=5.3*Math.sign(b.x);b.vx*=-.5}}
 bits=bits.filter(b=>b.z<back-(b.big?4:-2)&&b.t<9);for(const p of dust){p.t+=dt;p.y+=p.vy*dt;p.x+=p.vx*dt}dust=dust.filter(p=>p.t<p.l)}
function die(){state='over';S.over=0;tobo.mood('panic');snd.crash(1.5);hitFx(1.4);if(rum)rum.gain.value=.5}
function overStep(dt){const a=S.over;S.over+=dt;if(gate?.done)hideGate();S.phase+=dt*12*Math.max(0,1-S.over/1.1);S.gap=damp(S.gap,-4.4,4,dt);bend.value.multiplyScalar(Math.exp(-4*dt));if(a<.9&&S.over>=.9){snd.o(160,520,.5,.16,'sine');if(rum)rum.gain.value=0;for(let i=0;i<8;i++)puff(S.x*.3+rr(-1,1),rr(2.4,3.4),-S.d+rr(-.5,1),1.5)}
 if(a<1.35&&S.over>=1.35)showEnd()}
function showEnd(){snd.sad();const rec=S.sum>best;if(rec){best=S.sum;save('tnj-rekord',best)}$('tot').textContent=fmt(S.sum);$('best').textContent=rec?'Nowy rekord!':'Rekord: '+fmt(best);const ul=$('list');ul.textContent='';for(const[n,[c,v]]of Object.entries(S.count).sort((a,b)=>b[1][1]-a[1][1]).slice(0,3)){const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent=n+(c>1?' × '+c:'');b.textContent=fmt(v);li.append(a,b);ul.append(li)}const li=document.createElement('li');li.textContent=pick(['Świadek: gołąb. Odmawia zeznań.','Tobo twierdzi, że tylko przechodził.','Tobo twierdzi, że tak już było.','Podejrzany: duży, szary, niewinny.']);ul.append(li);$('end').classList.add('on');$('hud').style.opacity=0;$('pause').style.display='none'}
const fmt=n=>(n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,' '):n)+' zł';

// ================= RYSOWANIE =================
const CP=new T.Vector3(0,10,13),CL=new T.Vector3,cp=new T.Vector3,ct=new T.Vector3;
function view(dt){const z=-S.d;for(const k in pools)pools[k].c=0;
 const P=PLACES[S.place];for(const k in floors)floors[k].visible=false;
 const first=S.walls.find(w=>w.b>S.d-14)||S.walls[0];
 // podłoga bieżącego miejsca (za drzwiami od razu nowa)
 {const f=floors[S.place];f.visible=true;const a=Math.ceil((S.d-16)/(TILE))*TILE;f.position.set(0,0,-a-CFG.half*10)}
 for(const w of S.walls)for(let d=Math.max(Math.floor(w.a/4)*4,Math.floor((S.d-20)/4)*4);d<Math.min(w.b,S.d+84);d+=4)for(const s of[-1,1])put('w_'+PLACES[w.p].walls,s*(CFG.half+.15),0,-d-2,0,s>0?0:Math.PI,0,1);
 S.walls=S.walls.filter(w=>w.b>S.d-24);
 for(const i of items)if(i.on)put(i.t,i.x,i.y,-i.d,i.rx,i.ry,i.rz,i.s);
 for(const b of bits){if(b.fall){const s=b.fall;put(b.k,b.x-s*Math.sin(b.a)*.35,.12*Math.sin(b.a),b.z,0,b.ry,(s>0?1:1)*b.a*(1),1)}else if(b.piv){EU.set(b.rx,b.ry,b.rz);VP.set(0,-b.piv,0).applyEuler(EU);put(b.k,b.x+VP.x,b.y+b.piv*.3+VP.y+.3,b.z+VP.z,b.rx,b.ry,b.rz,b.s)}else put(b.k,b.x,b.y,b.z,b.rx,b.ry,b.rz,b.s*Math.min(1,(9-b.t)*2))}
 for(const p of dust){const q=p.t/p.l;put('dust',p.x,p.y,p.z,-.55,0,p.x*3,p.s*(.5+q)*(q>.6?(1-q)/.4:1))}
 // lawina
 const rise=state==='cut'?ease((cut.t-1)/.55)*.55:state==='run'&&T0<.8?mixf(.55,1,T0/.8):1,gz=state==='cut'?mixf(4.5,CFG.gap,.3):S.gap;
 if(rise>.02)drawHeap(z+gz+(state==='run'&&T0<.8?(1-T0/.8)*-1.8:0),(state==='run'?S.cur||S.v:state==='over'?10*Math.max(0,1-S.over/1.1):6)*dt,heapH(),rise);else core.visible=false;
 // słoń
 if(state==='cut')drawCut();else{const e=tobo.root,panic=S.gap<2.6&&S.raging<=0;
  if(state==='over'&&S.over>.9){const q=S.over-.9,j=q<.3?ease(q/.3)*1.15:1.15-.15*ease((q-.3)/.15);tobo.mood('guilty');tobo.pose('run',0,0);e.scale.setScalar(.62);const H=heapH();e.position.set(0,H*.9-2.1+1.15*j,z+.6);e.rotation.set(0,0,0);tobo.head.rotation.set(-.12,Math.sin(q*1.6)*.28,.12);e.visible=true}
  else{e.visible=!(state==='over'&&S.over>.28);const sl=S.ev?.k==='slide',turn=S.curve||0;tobo.mood(S.bonk>0?'bonk':S.raging>0?'rage':panic||T0<.7?'panic':'run');if(sl)tobo.pose('slide',S.t);else tobo.pose('run',S.phase,S.slow>.3&&S.slowK<.2?.25:1);
   e.scale.setScalar(.57*S.big);S.yaw=damp(S.yaw||0,cl(-S.vx*.055,-.5,.5)+turn*-.75,9,dt);e.position.set(S.x,sl?.1:0,z+(S.bumpT>0?Math.sin(S.bumpT/.35*3.14)*.7:0));e.rotation.set(S.dip?-.12*S.dip:0,Math.PI+S.yaw,cl(S.vx*.02,-.2,.2)+(S.bonk>0?Math.sin(S.bonk*22)*.12:0));
   const back=panic||(S.t%9>7.6&&S.raging<=0)||T0<.5;S.look=damp(S.look||0,S.bonk>0?0:back?(S.x>0?-1.75:1.75):0,8,dt);tobo.head.rotation.set(S.raging>0?.25:-.02,S.look,S.bonk>0?Math.sin(S.bonk*16)*.3:0)}}
 if(gate){for(const k in facades){const F=facades[k];F.f.position.y=-gate.sink;if(gate.done)F.f.rotation.x=-Math.min(.5,gate.sink*.1);if(k==='sklep')for(const h of F.lv)h.rotation.y=damp(h.rotation.y,h.userData.q*(gate.d-S.d<11?1.75:.35),9,dt)}}
 for(const k in pools){const p=pools[k];p.m.count=p.c;p.m.visible=p.c>0;if(p.c)p.m.instanceMatrix.needsUpdate=true}
 // kolor powietrza
 const fc=FC.set(P.fog);sc.fog.color.lerp(fc,1-Math.exp(-3*dt));sc.background.copy(sc.fog.color);
 // kamera
 const land=cam.aspect>1?1:0;
 if(state==='cut'){const q=ease((cut.t-.85)/.7);cp.set(mixf(.1,0,q),mixf(4.3,8.4,q),mixf(land?11.5:13,12.8,q));ct.set(mixf(.15,0,q),mixf(3.1,1.3,q),mixf(1,-4,q));CP.copy(cp);CL.copy(ct)}
 else if(state==='over'&&S.over>.3){cp.set(0,heapH()+2.5,z+(land?9:10.5));ct.set(0,heapH()+(land?-.6:-2.6),z);const k=1-Math.exp(-5*dt);CP.lerp(cp,k);CL.lerp(ct,k)}
 else{const rg=S.raging>0?1:0,dp=S.dip||0;cp.set(S.x*.42,9.6+rg*.5-dp*1.2,z+13.2+rg*.8);ct.set(S.x*.34+(S.curve||0)*.8,1-dp*.4,z-5.6);const k=T0<.9?1-Math.exp(-7*dt):1;const oz=CP.z;CP.lerp(cp,k);CL.lerp(ct,k);if(T0<.9){CP.z=mixf(oz-(S.cur||0)*dt,cp.z,1-Math.exp(-7*dt));CL.z=mixf(CL.z,ct.z,.4)}}
 shake*=Math.exp(-7*dt);const rg=S.raging>0?.05*FX[fx].shake:0,sh=shake+rg;cam.position.copy(CP).add(VS.set(rr(-sh,sh),rr(-sh,sh),0));cam.up.set(Math.sin((S.curve||0)*.07),1,0);cam.lookAt(CL);
 sun.position.set(-7,17,z+5);sun.target.position.set(0,0,z-4);
 $('hud').style.opacity=state==='cut'||$('end').classList.contains('on')||state==='over'&&S.over>.8?0:1;drawHud();popStep(dt);$('danger').style.opacity=state==='run'?cl(1-S.gap/3,0,1)*.9:0;$('hint').style.opacity=state==='run'&&S.hint>0&&!S.moved?1:0;
 ren.render(sc,cam)}
const FC=new T.Color;
function popStep(dt){for(const p of pops){p.t+=dt;VP.set(p.x,p.y+p.t*1.5,-Math.max(p.d,S.d-1)).project(cam);p.e.style.transform=`translate(${(VP.x+1)/2*innerWidth}px,${(1-VP.y)/2*innerHeight}px) translate(-50%,-50%) scale(${Math.min(1,p.t*8)})`;p.e.style.opacity=cl((.9-p.t)*4,0,1)}pops=pops.filter(p=>p.t<.9||(p.e.remove(),0))}
let hs='',hm='';function drawHud(f){S.shown=S.sum-S.shown<2?S.sum:Math.ceil(S.shown+(S.sum-S.shown)*.3);const a=fmt(S.shown);if(a!==hs)$('sum').textContent=hs=a;const m=S.combo>=CFG.combo3?'x3':S.combo>=CFG.combo2?'x2':'';if(m!==hm||f){hm=m;if(m)$('mul').textContent=m;$('mul').style.opacity=m?1:0}BAR.style.width=S.rage*100+'%';$('bar').className=S.raging>0?'full':''}
const BAR=document.querySelector('#bar i');
{const c=document.querySelector('#bar canvas').getContext('2d');c.scale(3,3);c.translate(33,24);c.fillStyle='#8f88a2';for(const s of[-1,1]){c.beginPath();c.ellipse(s*21,-1,12,15,0,0,7);c.fill()}c.fillStyle='#f3b9b4';for(const s of[-1,1]){c.beginPath();c.ellipse(s*22,0,7,10,0,0,7);c.fill()}c.fillStyle='#b5aec0';c.beginPath();c.arc(0,0,17,0,7);c.fill();for(const s of[-1,1]){c.fillStyle='#fff';c.beginPath();c.ellipse(s*6.5,-2,5,5.5,0,0,7);c.fill();c.fillStyle='#1a1626';c.beginPath();c.arc(s*5.5,-1,2.6,0,7);c.fill();c.strokeStyle='#57496a';c.lineWidth=3.2;c.lineCap='round';c.beginPath();c.moveTo(s*12,-11);c.lineTo(s*3,-7);c.stroke()}c.strokeStyle='#958da6';c.lineWidth=8;c.beginPath();c.moveTo(0,6);c.quadraticCurveTo(0,17,8,19);c.stroke()}

// ================= STEROWANIE I EKRANY =================
let drag=null;cv.addEventListener('pointerdown',e=>{snd.init();ac?.resume?.();drag={id:e.pointerId,x:e.clientX};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||state!=='run')return;const w=Math.min(innerWidth,innerHeight*.62);S.tx=cl(S.tx+(e.clientX-drag.x)/w*13,-CFG.limit,CFG.limit);if(Math.abs(e.clientX-drag.x)>2)S.moved=1;drag.x=e.clientX});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>drag=null);document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{snd.init();ac?.resume?.();keys[e.key]=1;if(/^Arrow[LR]|^[adAD]$/.test(e.key)&&S)S.moved=1;if(/^Arrow| /.test(e.key))e.preventDefault();if(e.repeat)return;if((e.key===' '||e.key==='Enter')&&$('end').classList.contains('on')){e.preventDefault();again()}else if(e.key==='Escape'||e.key==='p')paused?resume():pause()});addEventListener('keyup',e=>keys[e.key]=0);addEventListener('blur',()=>{keys={}});
let paused=false;function pause(){if(state!=='run'&&state!=='cut')return;paused=true;if(rum)rum.gain.value=0;$('menu').classList.add('on')}function resume(){paused=false;last=performance.now();$('menu').classList.remove('on')}
function again(){$('end').classList.remove('on');$('hud').style.opacity=1;$('pause').style.display='';reset();makeHeap();state='run';T0=.9;S.hint=0;tobo.root.visible=true;CP.set(0,9.6,13.2);CL.set(0,1,-5.6)}
$('again').onclick=()=>{snd.init();ac?.resume?.();again()};$('pause').onclick=pause;$('resume').onclick=resume;document.addEventListener('visibilitychange',()=>document.hidden&&pause());
const seg=(id,get,set)=>{const b=[...$(id).children],u=()=>b.forEach((x,i)=>x.setAttribute('aria-pressed',i===get()));b.forEach((x,i)=>x.onclick=()=>{set(i);u()});u()};seg('fx',()=>fx,i=>{fx=i;save('tnj-efekty',i)});seg('snd',()=>sndOn?0:1,i=>{sndOn=i===0;save('tnj-dzwiek',sndOn?1:0);if(sndOn)snd.init()});

// ================= PĘTLA =================
let slowF=0;function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(paused||document.hidden||window.tnjStop)return;
 // jeśli telefon nie nadąża, zmniejsz ostrość obrazu
 if(dt>.024)slowF++;else slowF=Math.max(0,slowF-.5);if(slowF>50&&dpr>1){dpr=Math.max(1,dpr-.35);slowF=0;fit()}
 if(slowmo>0){slowmo-=dt;dt*=.3}step(dt);view(dt)}
try{await Promise.all([document.fonts.load('40px Lilita','BANK'),document.fonts.load('40px Lilita','zł'),document.fonts.load('18px Baloo','aż')])}catch{}
buildFacades();makeHeap();fit();startCut();
// rozgrzewka: wszystko raz narysować, żeby gra nie szarpnęła w trakcie
for(const k in facades)facades[k].f.visible=true;for(const k in pools){pools[k].m.count=1;pools[k].m.visible=true;pools[k].m.setMatrixAt(0,Z4)}for(const k in floors)floors[k].visible=true;ren.compile(sc,cam);ren.render(sc,cam);hideGate();
view(0);window.tnj={cut:()=>cut,get S(){return S},get state(){return state},CFG,step,view,ren,again,items:()=>items,startCut,setFx:i=>fx=i,gate:()=>gate};
requestAnimationFrame(()=>{$('load').style.opacity=0;setTimeout(()=>$('load').remove(),260);last=performance.now();requestAnimationFrame(frame)});
