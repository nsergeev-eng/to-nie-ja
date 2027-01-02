// „To nie ja!” prototyp. Logika gry, kamera, lawina, scenka startowa i dźwięk. Modele są w models.js.
import * as T from 'three';
import {RoomEnvironment} from './lib/RoomEnvironment.js';
import {makeAtlas,makeProps,makeWalls,makeWalls2,makeCeiling,makeSky,SLONCE,SKLEP,makeFacade,Elephant,bend,bendy,holey,holeU,matU} from './models.js';
const $=i=>document.getElementById(i),R=Math.random,rr=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)],cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mixf=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t,0,1);return t*t*(3-2*t)},damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));

// ================= USTAWIENIA DO STROJENIA =================
const CFG={
 speed:12.5,speedMax:29,speedUp:.085,      // prędkość słonia: start, maksimum, przyrost na sekundę
 // lawina: gapRest = zwykła odległość (na początku i po 110 s), bigPull i hardPull = o ile metrów zbliża ją duża rzecz i zderzenie,
 // recover = ile metrów na sekundę słoń odrabia, gdy nie popełnia błędów, szansa = przez ile sekund po zderzeniu kolejne kończy rundę (na początku i po 110 s). Pierwsze zderzenie nigdy nie kończy rundy.
 gapStart:2.3,gapRest:[5.7,2.55],gapRide:7,bigPull:.95,hardTo:1.5,recover:[1.25,.13],recoverWait:.9,szansa:[5,8],
 bigSlow:.62,bigTime:.3,hardSlow:.25,hardTime:.5, // chwilowe zwolnienie słonia
 combo2:45,combo3:150,comboTime:2,rush:9,   // po ilu trafieniach x2 i x3, po ilu sekundach przerwy mnożnik spada, ile sekund trwa x3 (potem licznik rusza od zera)
 rideTime:10,rideSpeed:1.3,rideW:1.55,ballMax:3,ball:.2, // kula do kręgli: czas jazdy, prędkość, szerokość, ile można mieć, szansa na kulę w jednym miejscu
 spinTime:1.7,spinR:2.9,butter:.6, // masło: czas wirowania, zasięg, szansa na masło w jednym miejscu
 zlNaMonete:100,                           // 1000 zł strat = 10 monet
drzwi:.25,                                 // szansa na 2 wejścia zamiast 3
 premia2:.3,kulaDrzwi:.1,wolnoGap:1.2,nowe:200,                       // szansa na drugą premię w tej samej ścianie; pierwsze nowe miejsce w rundzie daje 200 zł, drugie 400 itd.
 losKula:.2,bankMonety:2,                  // pytajnik: szansa na kulę; bank: ile razy więcej monet za straty
 premiaLos:200,                            // premia w złotych (bez mnożnika)
 zjezd:[185,140],                          // zjeżdżalnia: długość całego miejsca i samego zjazdu w metrach
 lotPremia:300, // za zbicie wszystkich balonów i latawców w jednym locie bez zderzenia
 lot:270,                                  // lot na uszach: długość w metrach
 section:230,                              // długość miejsca w metrach
 // przeszkody: serie rzędów z jednym przejściem, a po każdej serii oddech. Odstępy są w sekundach, więc szybszy bieg ich nie skraca.
 takt:[1.2,.5,.33],oddech:[2,1.3],seria:[3,6], // sekundy między rzędami i oddech: na początku, po 110 s (takt też po 240 s); ile rzędów ma seria
 // łagodny początek dla nowych: od ilu monet zarobionych łącznie trudność jest pełna; ile wolniejszy start, ile wolniej rośnie trudność, ile rzadsze rzędy, o ile dalej lawina
 nowyDo:1500,nowy:{start:.1,czas:.22,takt:.18,gap:.4},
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
 duck:{n:'Gumowa kaczka',k:'L',v:1,w:.55,top:1,s:[]},roll:{n:'Rolka papieru',k:'L',v:1,w:.5,top:1,s:[]},gora:{n:'Góra kaczek',k:'L',v:100,w:6,d:1,s:[['duck',34],['roll',30]],hot:1},
 mon:{n:'Moneta z lotu',k:'L',v:3,w:.7,d:.6,s:[['coin',2]]},antena:{n:'Balony',k:'L',v:10,w:.5,d:.5,s:[['gumka',10]],hot:1},
 latawiec:{n:'Latawiec',k:'L',v:25,w:.5,d:.5,s:[['coin',3]],hot:1},balonA:{n:'Balon z koszem',k:'L',v:0,w:.85,d:1.1,s:[]},balonB:{n:'Balon z koszem',k:'L',v:0,w:.85,d:1.1,s:[]},
 // muzeum; eks: eksponat, który włącza alarm
 golab:{n:'Popiersie gołębia',k:'L',v:15,w:.6,s:[['plaster',6],['shard',2]],eks:1},korona:{n:'Korona',k:'L',v:35,w:.65,s:[['coin',16]],hot:1,eks:1},tron:{n:'Krzesło z muzeum',k:'L',v:0,w:1,d:.9,s:[['plank',10],['coin',20],['plaster',8]],hot:1,eks:1},
 dino:{n:'Szkielet dinozaura',k:'B',v:120,w:1,d:.8,s:[['kosc',22],['plank',4]],hot:1,eks:1},obraz:{n:'Obraz',k:'B',v:65,w:.6,d:1,top:1,s:[['plank',8],['bill',3]],eks:1},obraz2:{n:'Portret kaczki',k:'B',v:65,w:.6,d:1,top:1,s:[['plank',8]],eks:1},rama:{n:'„Cisza” (pusta rama)',k:'B',v:85,w:.6,d:1,top:1,s:[['plank',8]],eks:1},sarkofag:{n:'Sarkofag',k:'H',w:1.3,d:.7},
 sign:{n:'Zakaz słoni',k:'L',v:12,w:.6,top:1,s:[]},
 shelf:{n:'Regał porcelany',k:'B',v:30,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},shelf2:{n:'Regał porcelany',k:'B',v:30,w:.6,d:1.1,top:1,s:[['shard',12],['shardB',8],['plank',5]]},
 kredens:{n:'Kredens',k:'B',v:50,w:1.15,d:.55,s:[['plank',10],['metal',8],['shard',8],['shardO',5]]},
 lada:{k:'H',w:1.35,d:.65},filar:{k:'H',w:.7,d:.7},mur:{n:'Murek',k:'H',w:.5,d:.5},safe:{k:'H',w:.9,d:.7},
 pig:{n:'Skarbonka',k:'L',v:15,w:.7,s:[['coin',16]],hot:1},plant:{n:'Kwiatek',k:'L',v:6,w:.5,s:[['leafy',8],['chip',3]]},rope:{n:'Barierka',k:'L',v:6,w:.95,top:1,s:[]},cash:{n:'Paczka banknotów',k:'L',v:10,w:.7,s:[['bill',18]],hot:1},
 atm:{n:'Bankomat',k:'B',v:80,w:.75,d:.6,s:[['metal',10],['bill',22],['coin',8]],hot:1},desk:{n:'Biurko',k:'B',v:40,w:1.1,d:.55,s:[['plank',10],['bill',6]]}};
const PLACES={
 sklep:{light:['cup','cup2','cup','plates','pot','pot2','vase','vase2','tower','carton','chair'],hot:['vaseO'],big:['kredens'],wall:['shelf','shelf2'],hard:['lada','filar'],pw:.4,ph:.2,pb:.16,floor:['#f8e2bc','#ecc894'],fog:'#ffd9a0',walls:'sklep'},
 bank:{light:['plant','chair','rope','carton','plant','cash'],hot:['pig','pig','cash'],big:['desk','atm'],wall:['atm','desk'],hard:['safe','filar'],pw:.22,ph:.3,pb:.2,floor:['#fbf6e6','#bfe0cd'],fog:'#ffe7ae',walls:'bank'},
 muzeum:{light:['rope','rope','chair','golab','golab','carton','plant'],hot:['korona','korona','golab'],big:['dino'],wall:['obraz','obraz2','obraz','rama'],hard:['sarkofag','filar'],pw:.33,ph:.75,pb:.35,brzeg:1,floor:['#efe6f2','#d9cbe6'],fog:'#eadcf6',walls:'muzeum'},
 zjezd:{light:['duck','roll'],hot:['duck'],big:[],wall:[],hard:[],pw:0,ph:0,pb:0,floor:['#8fd0f7','#6fbdf0'],fog:'#b4e2ff',walls:'zjezd'},
 lot:{light:['mon'],hot:['antena'],big:[],wall:[],hard:[],pw:0,ph:0,pb:0,floor:['#eebf95','#e8b488'],fog:'#c9e6f4',walls:''}};

// ================= SCENA =================
const cv=$('c'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
const sc=new T.Scene,cam=new T.PerspectiveCamera(60,1,.3,190);sc.fog=new T.Fog('#ffd9a0',26,82);sc.background=new T.Color('#ffd9a0');
{const p=new T.PMREMGenerator(ren);sc.environment=p.fromScene(new RoomEnvironment,.05).texture;sc.environmentIntensity=.5;p.dispose()}
sc.add(new T.HemisphereLight('#ffeed8','#c08f8a',1.15));
const sun=new T.DirectionalLight('#ffdca8',2.5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-11,right:11,top:20,bottom:-14,near:1,far:46});sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;sun.shadow.radius=4;sc.add(sun,sun.target);
let dpr=Math.min(devicePixelRatio||1,2);try{dpr=Math.min(dpr,+localStorage.getItem('tnj-ostrosc2')||2)}catch{}
// widok: 1 = niska kamera i korytarz z dachem, 0 = dawny widok z góry
let widok=1;try{widok=localStorage.getItem('tnj-widok')==='0'?0:1}catch{}
let baseFov=60;function fit(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=baseFov=cl(2*Math.atan(9/(32*cam.aspect))*57.3,widok?50:40,66);cam.updateProjectionMatrix()}addEventListener('resize',fit);

const atlas=makeAtlas(),MAT=bendy(new T.MeshStandardMaterial({map:atlas,roughness:.5}),1),HMAT=holey(bendy(new T.MeshStandardMaterial({map:atlas,roughness:.5}),1)),props=makeProps();makeFacade.props=props;
// pula: jedna siatka rysowana wiele razy
const M4=new T.Matrix4,Z4=new T.Matrix4().makeScale(0,0,0),VP=new T.Vector3,VS=new T.Vector3,QT=new T.Quaternion,EU=new T.Euler,pools={};
function pool(name,geo,n,mat=MAT,sh=true){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);if(sh){m.onBeforeShadow=()=>{m.count=pools[name].near};m.onAfterShadow=()=>{m.count=pools[name].c}}return pools[name]={m,n,c:0,f:0,near:0,far:new Float32Array(n*16)}}
// rzeczy daleko przed słoniem trafiają na koniec listy i nie są liczone do cieni, bo i tak ich tam nie widać
let farZ=-1e9;function put(name,x,y,z,rx,ry,rz,s,sy=s,sz=s){const p=pools[name];if(p.c+p.f>=p.n)return;M4.compose(VP.set(x,y,z),QT.setFromEuler(EU.set(rx,ry,rz)),VS.set(s,sy,sz));if(z<farZ)M4.toArray(p.far,p.f++*16);else M4.toArray(p.m.instanceMatrix.array,p.c++*16)}
const CAP={monL:80,shard:330,shardB:220,shardO:110,coin:240,bill:150,plank:110,chip:60,metal:90,leafy:60,stoney:60,plaster:60,smear:40,shelf:34,shelf2:34,cup:60,cup2:50,vase:50,vase2:50,pot:40,pot2:40,chair:60,carton:40,pig:40,duck:150,roll:130,gora:2,pyt:2,cloud:30,topola:40,krzak:70,plotek:60,antena:12,gumka:60,latawiec:8,balonA:10,balonB:10,balonC:10,balonT:2,piana:80,fNamiot:12,fNamiot2:12,fStragan:16,fKolo:8,fStojak:8,fGirlanda:10,drzewo:40,kosc:120,obraz:30,obraz2:30,rama:20,tron:2,golab:24,korona:24,dino:14,sarkofag:16,czaszka:2,dom:30,dom2:30,dom3:30,dom4:30,lotnia:1,slimak:4};
for(const k in props)pool(k,props[k],CAP[k]||24,MAT,!/^(dom|cloud|w[A-Z]|drzewo|topola|krzak|plotek|balonC|f[A-Z])/.test(k));
{const w=makeWalls();pool('w_sklep',w.sklep,70,MAT,false);pool('w_bank',w.bank,70,MAT,false);pool('w_muzeum',w.muzeum,70,MAT,false);pool('w_zjezd',w.zjezd,70,MAT,false)}
// przytulny widok: sklepienie ze świetlikami, plamy słońca na podłodze i ściana szczytowa z oknem nad drzwiami
const SUF=makeCeiling(),szczyt=new T.Mesh(SUF.szczyt,SUF.end.sklep);szczyt.frustumCulled=false;szczyt.visible=false;sc.add(szczyt);const szRama=new T.Mesh(SUF.ramaSz.sklep,MAT);szRama.frustumCulled=false;szczyt.add(szRama);const niebo=makeSky();sc.add(niebo);
{const w=makeWalls2();for(const k in w)pool('v_'+k,w[k],w[k]&&/F$/.test(k)?40:/[A-Z]/.test(k)?14:24,MAT,false);for(const k in SUF.mat){pool('d_'+k,SUF.geo,24,SUF.mat[k],false);pool('r_'+k,SUF.ramy[k],24,MAT,false)}
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),G=g.createRadialGradient(128,128,20,128,128,126);G.addColorStop(0,'rgba(255,226,150,.5)');G.addColorStop(.86,'rgba(255,218,138,.42)');G.addColorStop(.97,'rgba(255,205,120,0)');g.fillStyle=G;g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-out';
 // te same szprosy co w oknie: środkowy pierścień, krzyż i osiem promieni; brzegi miękkie jak w prawdziwym cieniu
 for(const[w,a]of[[11,.3],[7,.45],[4,.6]]){g.strokeStyle=`rgba(0,0,0,${a})`;g.lineWidth=w;const q=118;g.beginPath();g.arc(128,128,q*.45,0,7);g.stroke();g.beginPath();for(let i=0;i<8;i++){const t=i/8*6.28318+.39;g.moveTo(128+q*.45*Math.cos(t),128-q*.45*Math.sin(t));g.lineTo(128+q*Math.cos(t),128-q*Math.sin(t))}g.moveTo(128-q*.45,128);g.lineTo(128+q*.45,128);g.moveTo(128,128-q*.45);g.lineTo(128,128+q*.45);g.stroke()}
 const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending};pool('slonce',SUF.pl,24,bendy(new T.MeshBasicMaterial({map:new T.CanvasTexture(c),opacity:.3,...add})),false).m.receiveShadow=false;pool('sloncO',SUF.plO,20,bendy(new T.MeshBasicMaterial({color:'#ffdc90',opacity:.17,...add})),false).m.receiveShadow=false}
const WIN=document.createElement('div');let wno=-1;
// światło: cień przy ścianach, mocniejszy kontrast
{const c2=document.createElement('canvas');c2.width=64;c2.height=4;const g2=c2.getContext('2d'),K=g2.createLinearGradient(0,0,64,0);K.addColorStop(0,'rgba(96,40,24,.62)');K.addColorStop(.45,'rgba(96,40,24,.2)');K.addColorStop(1,'rgba(96,40,24,0)');g2.fillStyle=K;g2.fillRect(0,0,64,4);
 pool('kat',new T.PlaneGeometry(2.6,4).rotateX(-Math.PI/2).translate(1.3,0,0),60,bendy(new T.MeshBasicMaterial({map:new T.CanvasTexture(c2),transparent:true,depthWrite:false})),false).m.receiveShadow=false;
 const v=WIN;v.style.cssText='position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 62% at 50% 50%,#0000 55%,#5a20105e 100%)';cv.after(v)}
// bez mgły: posadzka lekko opada, więc dalszy ciąg korytarza sam chowa się za horyzontem; do tej odległości rysuję ściany i sklepienie
const DAL=150;
// co 12 metrów ścianę z półkami zastępuje coś innego, po obu stronach korytarza w innym miejscu
const EXTRA={sklep:['Okno','Wneka','Okno','Kasa'],bank:['Okno','Skarbiec','Kasa','Skarbiec'],muzeum:['Okno','Rzezba','Okno','Zbroja']},mod=(a,b)=>((a%b)+b)%b;
const sciana=(p,i,s)=>{const E=EXTRA[p],j=i+(s>0?2:0);return E&&mod(j,3)===0?E[mod(j/3+(s>0?2:0),4)]:mod(i+Math.floor(j/3)+(s>0?1:0),3)};
// w sklepie przeszkody są z ciemnego drewna
const DREW={filar:1,mur:1,lada:1},SUFX={sklep:'S',bank:'B',muzeum:'M'},typ=i=>DREW[i.t]&&SUFX[i.pl]?i.t+SUFX[i.pl]:i.t;
// miękki cień tuż pod przedmiotem: rzeczy stoją na podłodze, a nie unoszą się nad nią
const STOPY={};for(const k in props){const g=props[k];g.computeBoundingBox();const b=g.boundingBox;STOPY[k]=[(b.max.x-b.min.x)*.5,(b.max.z-b.min.z)*.5]}
{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),G=g.createRadialGradient(32,32,6,32,32,32);G.addColorStop(0,'rgba(74,32,18,.62)');G.addColorStop(.55,'rgba(74,32,18,.4)');G.addColorStop(1,'rgba(74,32,18,0)');g.fillStyle=G;g.fillRect(0,0,64,64);pool('cien',new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI/2),90,bendy(new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})),false).m.receiveShadow=false}
// wewnątrz światło jest mocniejsze i cienie głębsze, a na zjeżdżalni i w locie jasno jak na dworze
const hemi=sc.children.find(o=>o.isHemisphereLight),SW={w:[3.3,.6,.3],z:[2.6,1.1,.48]},S1=new T.Color('#ffd9a6'),H1=hemi.color.clone();let xr=0;sun.color.copy(S1);pools.slonce.m.material.opacity=.42;let swk=1;
function swiatlo(dt){matU.value=damp(matU.value,SUF.mat[S.place]?1:0,4,dt);swk=damp(swk,SUF.mat[S.place]&&!S.sky?1:0,3,dt);const q=i=>mixf(SW.z[i],SW.w[i],swk);sun.intensity=q(0);hemi.intensity=q(1);sc.environmentIntensity=q(2);
 // mgła została tylko na dworze (lot, zjeżdżalnia) i w dawnym widoku. Przy x3 i alarmie barwi się samo światło.
 const k=widok*swk;const fl=S.cs||0;sc.fog.near=26+k*900+fl*24;sc.fog.far=82+k*2400+fl*50;const run=state==='run';xr=damp(xr,run&&S.rush>0&&S.ride<=0?k:0,4,dt);const al=run&&S.alarm?k*(.3+.2*Math.sin(S.alarm*4.2)):0;
 hemi.color.copy(H1).lerp(RC,xr*.9).lerp(AC,al*1.5);sun.color.copy(S1).lerp(RC,xr*.6).lerp(AC,al);
 const o=Math.round((.15+.85*swk)*20)/20;if(o!==wno)WIN.style.opacity=wno=o}
// podłoga z lekko lśniących płytek: 6 na szerokość korytarza, wzór powtarza się co 4 rzędy
function plytki(k){const w=192,c=document.createElement('canvas');c.width=w*6;c.height=w*4;const g=c.getContext('2d'),[a,b]={sklep:['#ffe6bd','#dfa873'],bank:['#fbf4df','#9fd0b6'],muzeum:['#f4ecf7','#c3aedb']}[k];let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 for(let x=0;x<6;x++)for(let y=0;y<4;y++){const X=x*w,Y=y*w,d=(x+y)%2===0;g.fillStyle=d?b:a;g.fillRect(X,Y,w,w);g.fillStyle=rn()<.5?`rgba(255,255,255,${rn()*.13})`:`rgba(110,50,20,${rn()*.09})`;g.fillRect(X,Y,w,w);const G=g.createLinearGradient(X,Y,X+w,Y+w);G.addColorStop(0,'rgba(255,255,255,.2)');G.addColorStop(.5,'rgba(255,255,255,0)');G.addColorStop(1,'rgba(90,40,20,.13)');g.fillStyle=G;g.fillRect(X,Y,w,w);
  if(k!=='sklep'){g.strokeStyle=d?'rgba(255,255,255,.28)':'rgba(120,110,130,.16)';g.lineWidth=3;g.beginPath();const q=rn()*80;g.moveTo(X,Y+30+q);g.bezierCurveTo(X+60,Y+10+q,X+90,Y+90+q,X+w,Y+50+q);g.stroke()}
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=4;g.beginPath();g.moveTo(X+5,Y+w-6);g.lineTo(X+5,Y+5);g.lineTo(X+w-6,Y+5);g.stroke();g.strokeStyle=k==='sklep'?'rgba(110,50,20,.4)':k==='bank'?'rgba(30,90,70,.3)':'rgba(70,40,110,.28)';g.strokeRect(X,Y,w,w);
  if(d&&k!=='muzeum'){g.fillStyle='rgba(255,244,214,.5)';g.save();g.translate(X+w/2,Y+w/2);if(k==='bank'){g.rotate(.785);g.fillRect(-20,-20,40,40)}else for(let i=0;i<4;i++){g.rotate(1.5708);g.beginPath();g.ellipse(0,-26,10,23,0,0,7);g.fill()}g.restore()}}
 if(k==='muzeum'){const W=w*6,x0=W*.31,x1=W*.69;g.fillStyle='rgba(60,20,50,.25)';g.fillRect(x0-10,0,x1-x0+20,w*4);g.fillStyle='#f0bd45';g.fillRect(x0,0,x1-x0,w*4);g.fillStyle='#b93852';g.fillRect(x0+20,0,x1-x0-40,w*4);g.strokeStyle='#e9b04a';g.lineWidth=5;g.strokeRect(x0+36,-20,x1-x0-72,w*4+40);for(let y=0;y<4;y++){const Y=y*w+w/2,m=W/2;g.fillStyle='#cf5068';g.beginPath();g.moveTo(m,Y-76);g.lineTo(m+88,Y);g.lineTo(m,Y+76);g.lineTo(m-88,Y);g.fill();g.fillStyle='#f0bd45';g.beginPath();g.moveTo(m,Y-22);g.lineTo(m+25,Y);g.lineTo(m,Y+22);g.lineTo(m-25,Y);g.fill()}}
 return c}
// krople spod Tobo na wodnej zjeżdżalni: własna, lekka lista, każda kropla to 80 trójkątów
pool('kropla',new T.IcosahedronGeometry(1,1),240,bendy(new T.MeshStandardMaterial({color:'#c4eaff',roughness:.08,emissive:'#5dbdf0',emissiveIntensity:.35})),false).m.receiveShadow=false;
let krople=[],kr=0;
const KR=()=>[90,170,230][fx];
function kropla(x,y,z,vx,vy,vz,s){if(krople.length<KR())krople.push({x,y,z,vx,vy,vz,s,t:0})}
function plusk(x,z,n,k=1){for(let i=0;i<n*[.5,1,1.3][fx];i++){const a=rr(0,6.28),q=rr(.4,1)*k;kropla(x+Math.cos(a)*.5*k,.25,z+Math.sin(a)*.4,Math.cos(a)*4*q,rr(3,7.5)*k**.5,Math.sin(a)*2.5*q-S.v*.7,rr(.08,.2)*(.8+k*.2))}}
// dwa wachlarze wody po bokach Tobo, tym większe, im mocniej skręca
function wodaStep(dt){const w=S.place==='zjezd'&&!S.sky&&S.d>S.start+1;if(w&&state==='run'){if(!S.wpadl){S.wpadl=1;plusk(S.x,-S.d-.5,46,1.5);snd.plusk(1)}kr+=dt*(S.sli?190:110)*[.5,1,1.3][fx];while(kr>1){kr--;const q=R()<.5+cl(S.vx*.05,-.3,.3)*-1?-1:1,m=1+Math.abs(S.vx)*.06;const e=R()**1.6;kropla(S.x+q*rr(.45,.75),rr(.08,.3),-S.d+rr(-.7,.5),q*(1.2+4.4*e)*m,(2.4+2.9*R())*m**.5,-(S.cur||S.v)*rr(.72,.95),mixf(.16,.06,e)*rr(.75,1.15))}}else kr=0;
 for(const p of krople){p.t+=dt;p.vy-=15*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}krople=krople.filter(p=>p.y>0&&p.t<1.2)}
// kurz
const dustT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),G=g.createRadialGradient(28,26,2,32,32,31);G.addColorStop(0,'rgba(255,248,232,.75)');G.addColorStop(.6,'rgba(250,226,192,.4)');G.addColorStop(1,'rgba(245,210,170,0)');g.fillStyle=G;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
pool('dust',new T.PlaneGeometry(1,1),90,bendy(new T.MeshBasicMaterial({map:dustT,transparent:true,depthWrite:false})),false).m.receiveShadow=false;
const starT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);const G=g.createRadialGradient(0,0,4,0,0,62);G.addColorStop(0,'rgba(255,255,255,1)');G.addColorStop(.45,'rgba(255,240,190,.95)');G.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=G;g.beginPath();for(let i=0;i<18;i++){const a=i/18*6.283,q=i%2?24:i%4?62:48;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();return new T.CanvasTexture(c)})();
pool('flash',new T.PlaneGeometry(1,1),30,bendy(new T.MeshBasicMaterial({map:starT,transparent:true,depthWrite:false,fog:false})),false).m.receiveShadow=false;pools.flash.m.renderOrder=5;
// podłogi
const floors={};for(const k in PLACES){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),[a,b]=PLACES[k].floor;g.fillStyle=a;g.fillRect(0,0,256,256);g.fillStyle=b;g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);if(k==='zjezd'){const W=g.createLinearGradient(0,0,256,0);W.addColorStop(0,'#4fb4ee');W.addColorStop(.5,'#74ccf8');W.addColorStop(1,'#4fb4ee');g.fillStyle=W;g.fillRect(0,0,256,256);let sd=11;const rn=()=>(sd=sd*16807%2147483647)/2147483647;g.lineCap='round';for(let i=0;i<26;i++){const x=rn()*256,y=rn()*256,l=30+rn()*80,q=(rn()-.5)*22;g.strokeStyle=i%3?`rgba(255,255,255,${.25+rn()*.35})`:`rgba(38,128,205,${.2+rn()*.2})`;g.lineWidth=3+rn()*6;for(const[u,v]of[[0,0],[0,-256],[256,0],[-256,0],[256,-256],[-256,-256]]){g.beginPath();g.moveTo(x+u,y+v);g.bezierCurveTo(x+u+q,y+v+l*.33,x+u-q,y+v+l*.66,x+u,y+v+l);g.stroke()}}}if(k==='muzeum'){for(let x=0;x<6;x++)for(let y=0;y<2;y++){g.fillStyle=(x+y)%2?a:b;g.fillRect(x*42.7,y*128,43,128)}g.fillStyle='#ffd05a';g.fillRect(80,0,96,256);g.fillStyle='#c8455f';g.fillRect(85,0,86,256);g.fillStyle='#d55a72';for(let y=0;y<2;y++){g.beginPath();g.moveTo(128,y*128+24);g.lineTo(150,y*128+64);g.lineTo(128,y*128+104);g.lineTo(106,y*128+64);g.fill()}}g.strokeStyle=k==='zjezd'||k==='muzeum'?'#0000':'#00000014';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128);const PL=!!SUF.mat[k],t=new T.CanvasTexture(PL?plytki(k):c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(PL?1:3,PL?15:30);t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(CFG.half*2,CFG.half*20,1,60),bendy(new T.MeshStandardMaterial({map:t,roughness:PL?.36:k==='zjezd'?.16:.75})));m.rotation.x=-Math.PI/2;m.receiveShadow=true;m.frustumCulled=false;m.visible=false;sc.add(m);floors[k]=m}
const TILE=CFG.half*2/3;
// lawina: ciemne wnętrze pod rzeczami
const core=new T.Mesh(new T.SphereGeometry(1,28,16),bendy(new T.MeshStandardMaterial({color:'#b79c8a',roughness:.9})));core.frustumCulled=false;sc.add(core);
const tobo=new Elephant;{const l=tobo.lotnia=new T.Mesh(props.lotnia,MAT);l.castShadow=true;tobo.body.add(l)}sc.add(tobo.root);tobo.root.traverse(o=>o.frustumCulled=false);

// ================= STAN =================
let S,state='load',items=[],bits=[],dust=[],heap=[],gate=null,facades={},fx=1,sndOn=true,best=0,coins=0,lacznie=0,tiltX=0,keys={},last=0,acc=0,shake=0,T0=0,pops=[];
try{best=+localStorage.getItem('tnj-rekord')||0;coins=+localStorage.getItem('tnj-monety')||0;lacznie=Math.max(coins,+localStorage.getItem('tnj-lacznie')||0);const f=localStorage.getItem('tnj-efekty');if(f!==null)fx=cl(+f,0,2);sndOn=localStorage.getItem('tnj-dzwiek')!=='0'}catch{}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
// Wszystkie monety zarobione od początku, także te już wydane. Od nich zależy trudność, więc zakupy nie cofają gracza do łatwej gry.
function zarob(m){coins+=m;lacznie+=m;save('tnj-monety',coins);save('tnj-lacznie',lacznie)}
function reset(){$('kombo').className='';const nw=1-cl(lacznie/CFG.nowyDo,0,1);S={nw,u:0,d:0,x:0,tx:0,vx:0,t:0,v:CFG.speed*(1-CFG.nowy.start*nw),gap:CFG.gapStart,spin:0,ang:0,dizzy:0,pull:0,safe:0,boost:0,punch:0,slow:0,slowK:1,combo:0,ct:0,sum:0,shown:0,balls:0,ride:0,hop:0,roll:0,tip:0,zd:0,dz:0,kz:0,pz:0,dr:[],kl:0,klT:0,zac:0,place:'sklep',next:0,end:0,lane:2,row:0,curve:0,ev:null,evs:[],phase:0,bz:0,mx:1,wolno:0,byl:['sklep'],muz:0,alarm:0,still:0,sx:0,rush:0,rushN:0,rides:0,clean:0,cleanMax:0,count:{},bonk:0,sign:0,hint:3.2,groza:0,near:0,over:0,rooms:1,bumpT:0,walls:[],W:{n:3,N:3,g:pick([1,3])}};zadNowe();items=[];bits=[];dust=[];pops.forEach(p=>p.e.remove());pops=[];bend.value.set(0,0);hideGate();room('sklep',0,1);drawHud(1)}
function room(place,from,first){S.place=place;S.mx=place==='bank'?CFG.bankMonety:1;S.wolno=0;S.alarm=0;S.tronAt=1e9;if(place==='muzeum'){if(!S.muz&&(!tronBył||R()<.5))S.tronAt=from+rr(70,120);S.muz=1}S.start=from;S.spi=null;if(S.sky)S.fy=Math.max(0,tobo.root.position.y);S.sky=0;if(S.keep){S.ride=S.keep;S.rt=S.keep=0}if(place==='lot'){S.end=from+CFG.lot;S.sky=1;S.ft=0;S.flN=Math.floor(R()*2);S.cx=0;S.fl={n:0,hit:0,bum:0,ok:0,trik:0,zm:0,ost:'',k:[],kt:0,max:0,ukl:{}};S.trik=null;S.trikNast=0;S.lat=0;S.festN=Math.floor(R()*6);S.y0=tobo.root.position.y-(S.fy||0)-.5;S.ph0=rr(0,6);S.antN=from+30;S.side=1;S.next=from+17;S.keep=S.ride>1?S.ride:0;S.ride=S.hop=S.spin=S.ang=S.dizzy=S.pull=0;S.evs=[];S.ballAt=S.butterAt=1e9;return}if(place==='zjezd'){S.wpadl=0;S.end=from+CFG.zjezd[0];S.spi={a:from+3,b:from+CFG.zjezd[1],dir:R()<.5?-1:1,ph:rr(0,6),pile:0};S.next=from+14;S.evs=[];S.ballAt=S.butterAt=1e9;S.walls=S.walls.filter(w=>w.b>S.d-22);S.walls.push({a:from,b:S.end,p:place});return}S.end=from+CFG.section;S.next=from+(first?22:15);S.wallNext=from+(first?-16:1);S.bigNext=S.next+18;S.hardNext=S.next+(first?45:12);
 S.ballAt=first?from+38:R()<CFG.ball*(1-.45*cl(S.t/150,0,1))?from+rr(25,185):1e9;
 S.butterAt=R()<CFG.butter?from+rr(first?55:40,170):1e9;
 // zakręty, esy i zjazdy w losowej kolejności
 S.evs=[];let e=from+(first?46:34),pv='';while(e<S.end-62){const q=R();let k=q<.42?'turn':q<.5?'s':'slide';if(k===pv&&k!=='turn')k='turn';pv=k;const l={turn:36,s:62,slide:44}[k];if(e+l>S.end-22)break;S.evs.push({k,a:e,b:e+l,dir:R()<.5?-1:1});e+=l+rr(28,46)}
 S.walls=S.walls.filter(w=>w.b>S.d-22);S.walls.push({a:first?from-40:from,b:S.end,p:place})}
// zjeżdżalnia: tylko tanie, lekkie rzeczy w falującym rządku, a na dole góra do rozbicia
// lot nad festynem: monety w falującej wstędze, balony i latawce do zbicia, a co trzecia rzecz to wielki balon z koszem, który trzeba ominąć.
// Wstęga monet zawsze go omija. Cele stoją tak blisko siebie, żeby dało się zbić wszystkie.
function spawnFly(far){while(S.next<Math.min(far,S.end-16)){const d=S.next,x=3.2*Math.sin((d-S.start)*.062+S.ph0);add('mon',x,d,{y:1.25});
 if(d>S.antN&&d<S.end-22){S.antN=d+Math.max(rr(10,12.5),S.v*.55);const n=S.flN++;if(n%3===2){const q=x>.3?-1:x<-.3?1:S.side=-S.side;add(n%2?'balonA':'balonB',x+q*3.9,d+1,{ry:rr(0,6),ph:rr(0,6)})}
  else{const q=S.cx>0?-1:1,X=cl(q*rr(1.7,3.6),S.cx-4.3,S.cx+4.3);S.cx=X;S.fl.n++;add(n%3?'latawiec':'antena',X,d+1,{cel:1,ph:rr(0,6)})}}S.next+=2.5}}
// wysokość lotu: z daleka rzeczy wiszą spokojnie, a tuż przed Tobo są dokładnie na jego wysokości, więc naprawdę w nie wlatuje
const TC=1.45,wys=i=>mixf(2.35,S.fy+TC,ease(1-(i.d-S.d-2)/12));
// triki w locie: na wprost salto i piruet na zmianę, przy skręcaniu beczka w tę stronę. Balon albo latawiec zbity w trakcie triku liczy się podwójnie.
// Kombinacja: każdy inny trik podnosi stawkę (10, 10, 20, 20, 30 zł), powtórka daje 5. Przerwa albo balon z koszem ją kończy. Nazwany układ daje premię raz na lot.
const TRIK=.6,KOMBO_T=1.3,RODZ=['salto','sruba'],UKLADY=[['Latający cyrk',120,k=>k.length>4&&new Set(k.slice(-5)).size>3],['Pralka',60,k=>/(LPL|PLP)$/.test(k.join(''))],['Naleśnik',60,k=>/S[LP]O$/.test(k.join(''))],['Wirujący słoń',40,k=>/SOS$/.test(k.join(''))]];let trikN=0;try{trikN=+localStorage.getItem('tnj-trik')||0}catch{}
function trik(){if(state!=='run'||paused||S.ft<1)return;if(S.trik||S.bonk>0){S.trikNast=.7;return}if(S.end-S.d<(S.cur||S.v)*TRIK+5)return;const b=Math.abs(S.vx)>1.6,f=S.fl;if(!f.k.length)f.zm=0;S.trikNast=0;S.trik={k:b?'beczka':RODZ[f.zm++%2],dir:b?Math.sign(S.vx):1,t:0};S.punch=.5;if(trikN<3)save('tnj-trik',++trikN);const q=1+Math.min(f.k.length,8)*.09;snd.o(420*q,1150*q,.2,.34,'triangle');snd.n(900*q,1.1,.3,.3)}
function koniecTriku(q){const f=S.fl,z=q.k==='beczka'?(q.dir>0?'P':'L'):q.k==='salto'?'S':'O',nowy=f.ost!==z;f.trik++;f.kt=KOMBO_T;f.ost=z;if(!nowy){gain(5,'Triki w locie');popup('+'+S.last+' zł',S.x,3.6);return}
 f.k.push(z);f.max=Math.max(f.max,f.k.length);S.komboMax=Math.max(S.komboMax||0,f.k.length);const m=Math.min(3,1+(f.k.length-1>>1));gain(10*m,'Triki w locie');popup('+'+S.last+' zł',S.x,3.6);rysKombo();
 const u=UKLADY.find(u=>!f.ukl[u[0]]&&u[2](f.k));if(u){f.ukl[u[0]]=1;S.ukl=(S.ukl||0)+1;bonus(u[1],u[0]);const e=pops.at(-1).e;e.textContent=u[0]+'! +'+u[1]+' zł';e.classList.add('uklad');snd.win();ringFx(1.3);burst(S.x,TC+S.fy,-S.d-1,[['coin',10]],7)}}
const ZNAK={S:'M7 21V10a5 5 0 0 1 10 0v9M13 15l4 5 4-5',O:'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4',L:'M19 19a8 8 0 1 0-13-8M4 5l1 7 7-1',P:'M5 19a8 8 0 1 1 13-8M20 5l-1 7-7-1'};
function rysKombo(){const k=S?.fl?.k||[],e=$('kombo');if(!S?.sky||!k.length){e.className='';return}const m=Math.min(3,1+(k.length>>1));e.innerHTML=k.slice(-4).map(z=>`<svg viewBox="0 0 24 24"><path d="${ZNAK[z]}"/></svg>`).join('')+(m>1?`<b>x${m}</b>`:'');e.className='on';e.style.animation='none';e.offsetWidth;e.style.animation=''}
function koniecKombo(){const f=S.fl;if(f?.k.length){f.k=[];f.ost='';rysKombo()}}
function wLocie(dt){{const f=S.fl;if(f?.k.length&&(!S.sky||!S.trik&&(f.kt-=dt)<=0))koniecKombo()}if(S.lat>0&&(S.lat-=dt)<=0)bits.push({k:'latawiec',x:S.x,y:TC+S.fy+.7,z:-S.d-.3,vx:(S.latQ||1)*rr(2.5,4.5),vy:8,vz:-S.v*.98,rx:0,ry:0,rz:0,w:rr(-3,3),w2:rr(-7,7),s:1,light:1,t:0});S.szok=Math.max(0,(S.szok||0)-dt*3);const q=S.trik;if(q&&(q.t+=dt)>=TRIK){S.trik=null;const f=S.fl;if(S.sky&&!q.zle)koniecTriku(q);flash(S.x,TC+S.fy,-S.d+.8,2.6)}if(S.trikNast>0){S.trikNast-=dt;if(S.sky&&!S.trik&&S.bonk<=0)trik()}
 if(S.sky)for(const i of items)if(i.on&&(i.t==='mon'||i.cel)){const e=i.d-S.d,o=S.x-i.x;if(e>0&&e<5&&Math.abs(o)<1.7)i.x+=o*(1-Math.exp(-(i.cel?5:9)*dt))}}
// premia za cały lot: wszystkie balony i latawce zbite, żadnego zderzenia z balonem z koszem
function lotStep(){const f=S.fl;if(!S.sky||f.ok||S.next<S.end-16||items.some(i=>i.on&&!i.cool&&(i.cel||i.t.startsWith('balon'))&&i.d>S.d-2))return;f.ok=1;if(f.bum||f.hit<f.n)return;f.ok=2;bonus(CFG.lotPremia,'Czysty lot');pops.at(-1).e.classList.add('duza');snd.win();ringFx(1.3);flash(S.x,1.6+S.fy,-S.d+.5,6);burst(S.x,1.6+S.fy,-S.d-1,[['coin',18]],8)}
function spawnSlide(far){const P=S.spi;while(S.next<Math.min(far,P.b-4)){const d=S.next,x=3.1*Math.sin(d*.075+P.ph);add('duck',x,d,{ry:Math.PI+rr(-.5,.5)});if(R()<.6)add('roll',cl(x+(R()<.5?-1:1)*rr(1.7,3),-4,4),d+rr(-.6,.6),{ry:rr(0,6)});S.next+=2.3}
 if(!P.pile&&far>P.b+4){P.pile=1;add('gora',0,P.b+4)}}
// krzesło, które wygląda jak każde inne, ale stoi na podeście i kosztuje 990 zł. Najwyżej raz na rundę.
let tronBył=0;try{tronBył=localStorage.getItem('tnj-krzeslo')?1:0}catch{}
function tronSpot(d){S.tronAt=1e9;const q=S.lane<2?1:S.lane>2?-1:pick([-1,1]),x=LX[S.lane+2*q];add('chair',LX[S.lane],d,{ry:.4});add('chair',LX[S.lane],d+5,{ry:-.3});add('tron',x,d+13);add('rope',LX[S.lane],d+10);for(const e of[16,20])add('golab',LX[S.lane],d+e);S.next=d+24;S.hardNext=Math.max(S.hardNext,d+31);S.bigNext=Math.max(S.bigNext,d+27)}
const LX=[-3.1,-1.55,0,1.55,3.1];
const add=(t,x,d,o={})=>items.push({t,x,d,pl:S.place,y:0,rx:0,ry:0,rz:0,s:1,on:1,...o});
// rozkłada rzeczy przed słoniem; zawsze zostawia bezpieczny szlak z małych rzeczy
// strefa zakrętu (z zapasem przed wejściem i po wyjściu): tylko małe rzeczy na podłodze
const inTurn=d=>S.evs.some(e=>e.k!=='slide'&&d>e.a-7&&d<e.b+13);
const crv=(e,d)=>{const u=(d-e.a)/(e.b-e.a);return e.dir*.92*(e.k==='s'?Math.sin(u*6.283):Math.sin(u*3.1416))};
// masło i dużo rzeczy za nim, żeby było co zbijać podczas wirowania
function butterZone(d){S.butterAt=1e9;const P=PLACES[S.place],l=S.lane<2?3:S.lane>2?1:pick([1,3]);add('butter',LX[l],d+3,{ry:rr(-.4,.4)});add(pick(P.light),LX[S.lane],d+2,{});
 for(let q=d+7;q<d+29;q+=2.5){const tr=S.lane;for(let i=0;i<5;i++){if(i===tr||R()<.62)add(R()<.14?pick(P.hot):pick(P.light),LX[i]+rr(-.25,.25),q+rr(-.5,.5),{ry:rr(-.6,.6)})}if(R()<.3){const e=tr<2?4:0;duza(pick(P.big),LX[e],q+1.2)}}
 S.next=d+32;S.hardNext=Math.max(S.hardNext,d+40);S.bigNext=Math.max(S.bigNext,d+38)}
// kula leży obok bezpiecznego szlaku, czasem za filarem, więc trzeba po nią skręcić
function ballSpot(d){S.ballAt=1e9;const P=PLACES[S.place],q=S.lane<2?1:S.lane>2?-1:pick([-1,1]);add('ball',LX[S.lane+2*q],d+4);for(const e of[0,4,8])add(pick(P.light),LX[S.lane],d+e,{ry:rr(-.6,.6)});if(S.t>12&&R()<.6)add('filar',LX[S.lane+q],d+4.5);S.next=d+11;S.hardNext=Math.max(S.hardNext,d+18);S.bigNext=Math.max(S.bigNext,d+14)}
// Uczciwe luki: każda jest albo zamknięta, albo na tyle szeroka, że Tobo się zmieści. Ściana zaczyna się 5,45 m od środka.
const SCIANA=5.45,SZER={kredens:1.2,desk:1.1,atm:.65,dino:1.1};
function mur(x,w,d){const s=Math.sign(x),a=Math.abs(x)+w,l=SCIANA-a;if(l>.25)add('mur',s*(a+l/2),d,{w:l/2,sx:l+.12})}
// duża rzecz przy ścianie stoi tak blisko niej, że nie zostawia luki, przez którą Tobo i tak by nie przeszedł
const duza=(t,x,d)=>add(t,Math.abs(x)>3?Math.sign(x)*(SCIANA-.25-SZER[t]):x,d,t==='dino'?{ry:x>0?Math.PI+.22:-.22}:{});
// Jeden rząd przeszkód: przejście W.g jest zawsze wolne, a obok czasem kusi droga rzecz. Na początku rundy rząd blokuje tylko stronę, po której biegnie Tobo.
function rzad(d,P,W,lv){const g=S.lane=W.g,tu=LX.reduce((a,x,l)=>Math.abs(x-S.x)<Math.abs(LX[a]-S.x)?l:a,0),od=S.still>2.5?tu:W.od??tu;let bl=[0,1,2,3,4].filter(l=>Math.abs(l-g)>=2),pok=-1;
 if(R()<.4){const c=bl.filter(l=>bl.some(q=>Math.abs(q-l)>=2)&&(!P.brzeg||l===0||l===4));if(c.length){pok=pick(c);bl=bl.filter(q=>q!==pok&&(Math.abs(q-pok)>=2||pok===0||pok===4))}}
 if(lv<.4)bl=bl.sort((a,b)=>Math.abs(a-od)-Math.abs(b-od)).slice(0,lv<.15?1:2);
 const hs=P.hard.filter(q=>q!=='lada'&&q!=='sarkofag'),sz=P.hard.find(q=>q==='lada'||q==='sarkofag');
 for(const[a,b,x]of[[0,1,-3.1],[3,4,3.1]])if(sz&&bl.includes(a)&&bl.includes(b)&&Math.abs(x-LX[g])>2.5&&R()<.5){const X=Math.sign(x)*(bl.includes(2)?2.12:3.1);add(sz,X,d);mur(X,1.36,d);bl=bl.filter(l=>l!==a&&l!==b)}
 for(const l of bl){const k=pick(hs);add(k,LX[l],d);if(l===0||l===4)mur(LX[l],k==='safe'?.84:.7,d)}
 if(pok>=0){const b=pick(P.big),o=pok===2?bl.find(l=>l===0||l===4):null;duza(b,o!=null?Math.sign(LX[o])*(2.3-SZER[b]):LX[pok],d);if(b==='atm'&&bl.includes(pok===0?1:3))items.at(-1).x=Math.sign(LX[pok])*3.87}add(R()<.3?pick(P.hot):pick(P.light),LX[g],d);
 W.od=g;let k=pick(lv>.5?[1,2,2]:[1,1,2])*(S.still>2.5?(LX[g]>=S.x?1:-1):R()<.5?-1:1);if(g+k<0||g+k>4)k=-k;W.g=cl(g+k,0,4);if(S.still>2.5&&Math.abs(W.g-tu)<2)W.g=tu<2?tu+2:tu>2?tu-2:pick([0,4]);
 if(--W.n<=0){W.N=W.n=CFG.seria[0]+Math.floor(R()*3)+Math.round(lv*(CFG.seria[1]-CFG.seria[0]));S.hardNext=d+S.v*(mixf(...CFG.oddech,lv)+rr(0,.6))*(S.still>2.5?.5:1)}
 else S.hardNext=d+S.v*(1+CFG.nowy.takt*S.nw)*(S.u<110?mixf(CFG.takt[0],CFG.takt[1],lv):mixf(CFG.takt[1],CFG.takt[2],cl((S.u-110)/130,0,1)))*rr(.9,1.12)/(1+.25*P.ph)}
function spawn(){const P=PLACES[S.place],far=S.d+78;if(S.sky||S.spi){S.sky?spawnFly(far):spawnSlide(far);if(!gate&&S.end<S.d+80)showGate();return}
 while(S.next<Math.min(far,S.end-13)){if(S.next>S.ballAt&&!inTurn(S.next)&&!inTurn(S.next+10)&&S.next<S.end-26){ballSpot(S.next);continue}if(S.next>S.tronAt&&!S.evs.some(e=>S.next>e.a-30&&S.next<e.b+12)&&S.next<S.end-40){tronSpot(S.next);continue}if(S.next>S.butterAt&&!S.evs.some(e=>S.next>e.a-34&&S.next<e.b+8)&&S.next<S.end-48){butterZone(S.next);continue}const d=S.next,inS=S.evs.find(e=>d>e.a-4&&d<e.b+4);
  // szlak z małych rzeczy (S.lane) zawsze prowadzi do następnego przejścia (S.W.g)
  const W=S.W,lv=cl(S.u/110,0,1),tz=inTurn(d),bar=!tz&&d>=S.hardNext&&P.hard.length&&Math.abs(S.lane-W.g)<=1,wolne=()=>[0,1,2,3,4].filter(l=>Math.abs(l-S.lane)>=2),L=()=>R()<.14?pick(P.hot):pick(P.light);
  if(bar)rzad(d,P,W,lv);
  else{if(W.n<W.N||d+14>S.hardNext)S.lane+=Math.sign(W.g-S.lane);else if(R()<.55)S.lane=cl(S.lane+(R()<.5?-1:1),0,4);
   const t=L();add(t,LX[S.lane]+rr(-.25,.25),d,{ry:t==='pig'?rr(-.5,.5):t==='rope'?0:rr(-.6,.6)});const free=wolne();
   if(free.length&&!tz&&d>S.bigNext&&d<S.hardNext-7){const b=pick(P.big),br=P.brzeg?free.filter(q=>q===0||q===4):[];duza(b,LX[pick(br.length?br:free)],d);S.bigNext=d+rr(13,24)}
   else if(free.length&&(tz||R()<(W.n===W.N?.65:.35)))add(L(),LX[pick(free)]+rr(-.3,.3),d+rr(-1,1),{ry:rr(-.6,.6)})}
  if(!S.sign&&S.t>6&&R()<.02){S.sign=1;add('sign',S.lane<2?3.6:-3.6,d+1.5,{})}
  S.next+=inS?2.5:3.1}
 while(S.wallNext<Math.min(far-4,S.end-5)){for(const s of[-1,1])if(R()<P.pw&&!items.some(o=>o.on&&!o.wall&&o.x*s>3&&ITEMS[o.t].k!=='L'&&Math.abs(o.d-S.wallNext)<(o.t==='dino'?3:2.1))){const t=pick(P.wall),sh=/^(shelf|obraz|rama)/.test(t),D=P.brzeg?Math.round((S.wallNext-2)/4)*4+2:S.wallNext;if(P.brzeg&&(typeof sciana(S.place,(D-2)/4,s)==='string'||items.some(o=>o.on&&o.wall===s&&Math.abs(o.d-D)<3)))continue;add(t,s*(P.brzeg?5.25:sh?5:4.75),D,{ry:sh?(s>0?0:Math.PI):-s*Math.PI/2,wall:s,w:P.brzeg?.75:.5,dd:sh?1.15:t==='desk'?1.1:.75})}S.wallNext+=2.75}
 if(!gate&&S.end<S.d+(widok&&SUF.mat[S.place]?120:80))showGate()}

// ================= DRZWI =================
// Każda ściana ma 2 albo 3 wejścia w losowej kolejności. Fasady powstają raz, dla każdej potrzebnej szerokości.
function facade(k,w){const id=k+w;if(facades[id])return facades[id];const f=makeFacade(k,'Szyld',w),u=f.userData,p=u.parts,mk=(g,par=f,mt=HMAT)=>{const m=new T.Mesh(g,mt);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;par.add(m);return m};
  mk(p.body);if(k==='dach'){f.visible=false;sc.add(f);return facades[id]={f,bg:new T.Object3D,lv:[],k,w,dw:w}}const top=mk(u.top,f,MAT),[tx,ty,tz,ts,tr]=u.topAt;top.position.set(tx,ty,tz);top.scale.setScalar(ts);top.rotation.x=tr;if(u.sign){const s=new T.Mesh(new T.PlaneGeometry(u.sw,.52),bendy(new T.MeshStandardMaterial({map:u.sign,roughness:.7})));s.position.set(0,4.2,.63);s.frustumCulled=false;f.add(s);}
  const bg=new T.Mesh(new T.PlaneGeometry(w-.1,4.4),bendy(new T.MeshBasicMaterial({color:{bank:'#ffe08a',sklep:'#ffe9c4',muzeum:'#f3e4ff',los:'#ffe36b',zjezd:'#eaf8ff',lot:'#ffd2b0'}[k]})));bg.position.set(0,2.2,-1.6);bg.frustumCulled=false;f.add(bg);
  const zam=k==='bank'||k==='lot',lv=p.leaf?[-1,1].map(q=>{const h=new T.Group;h.position.set(q*u.dw/2,0,0);h.scale.x=-q;f.add(h);mk(p.leaf,h);h.userData.q=q;return h}):[];
  f.visible=false;sc.add(f);return facades[id]={f,bg,zam,lv,top,k,w,dw:u.dw}}
function buildFacades(){for(const w of[5.6,3.73])for(const k of['sklep','bank','muzeum','los'])facade(k,w);facade('zjezd',3.73);facade('lot',3.73);facade('dach',11.2);for(let i=1;i<5;i++)metka(CFG.nowe*i)}
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// nietypowe wejścia losowane po kolei, żeby żadne nie znikało na długo; w pierwszej ścianie rundy jest na zmianę lot i zjeżdżalnia
let pierwsze='';function special(no=[]){if(!S.bag?.some(k=>!no.includes(k)))S.bag=[...(S.bag||[]),...mix(['los','zjezd','lot'])];return S.bag.splice(S.bag.findIndex(k=>!no.includes(k)),1)[0]}
function showGate(){holeU.value.z=0;if(S.place==='lot'){const F=facade('dach',11.2);F.f.visible=true;F.f.position.set(0,0,-S.end);F.f.rotation.set(0,0,0);gate={d:S.end,slots:[{k:'dach',F,x:0,a:-5.6,b:5.6,dw:11.2}],done:0,sink:0,t:0};return}const n=S.rooms>1&&R()<CFG.drzwi?2:3,no=S.place==='zjezd'?['zjezd']:[];let ks=mix(['sklep','bank','muzeum'].filter(k=>k!==S.place)).slice(0,2);if(!S.muz&&!ks.includes('muzeum')&&S.place!=='muzeum')ks[0]='muzeum';
 if(S.rooms===1)ks.push(S.pierwsze=pierwsze=pierwsze==='lot'?'zjezd':'lot');else if(n===2){if(R()<.5)ks=[pick(ks),'los']}else ks.push(special(no));
 mix(ks);let x=-5.6;const slots=ks.map(k=>{const w=n===2?5.6:3.73,F=facade(k,w),o={k,F,x:x+w/2,a:x,b:x+w,dw:F.dw};x+=w;F.f.visible=F.bg.visible=true;F.f.position.set(o.x,0,-S.end);F.f.rotation.set(0,0,0);for(const h of F.lv)h.rotation.y=F.zam?0:h.userData.q*.35;return o});
 premie(slots);gate={d:S.end,slots,done:0,sink:0,t:0}}
function hideGate(){if(gate)for(const o of gate.slots)o.F.f.visible=false;gate=null}
const tol=o=>Math.max(.55,o.dw/2-.7);
// premie, które wiszą w drzwiach: podwójne monety, wolniejsza lawina, a rzadziej kula i tylko wtedy, gdy gracz nie ma żadnej. Częściej trafiają się tam, gdzie zarobek jest mniejszy.
const WAGA={sklep:3,bank:2,muzeum:1};
function premie(slots){const c=slots.filter(o=>WAGA[o.k]),t=mix(['monety','wolno']);if(!S.balls&&R()<CFG.kulaDrzwi)t.unshift('kula');for(let i=0;i<(R()<CFG.premia2?2:1)&&c.length;i++){let q=R()*c.reduce((a,o)=>a+WAGA[o.k],0),j=0;while(j<c.length-1&&(q-=WAGA[c[j].k])>0)j++;c.splice(j,1)[0].p=t[i]}
 // metka z premią za miejsce, w którym Tobo jeszcze w tej rundzie nie był
 for(const o of slots)if(o.k!=='los'&&!S.byl.includes(o.k))o.n=CFG.nowe*S.byl.length}
const metki={};function metka(v){if(metki[v])return metki[v];const c=document.createElement('canvas');c.width=256;c.height=112;const g=c.getContext('2d');g.translate(128,56);g.rotate(-.05);g.fillStyle='#ffdb3d';g.beginPath();g.roundRect(-116,-42,232,84,8);g.fill();g.fillStyle='#4a2418';g.font='64px Szyld';g.textAlign='center';g.textBaseline='middle';g.fillText('+'+v+' zł',0,4);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(2.1,.92),bendy(new T.MeshBasicMaterial({map:t,transparent:true})));m.frustumCulled=false;m.visible=false;m.renderOrder=3;sc.add(m);return metki[v]=[m,m.clone(),m.clone()].map((q,i)=>{if(i)sc.add(q);return q})}
function premiaStep(){let n={};for(const k in metki)for(const q of metki[k])q.visible=false;if(!gate||gate.done)return;for(const o of gate.slots){if(o.n){const i=n[o.n]=(n[o.n]??-1)+1,q=metka(o.n)[i];q.visible=true;q.position.set(o.x,3.3,-gate.d+1.25)}
 if(o.k==='los')put('flash',o.x,5.55,-gate.d+.42,0,0,S.t*.5,4.6);if(!o.p)continue;const y=1.75+Math.sin(S.t*4)*.14,z=-gate.d+1.5,a=Math.sin(S.t*2.2)*.7;put('flash',o.x,y,z-.7,-.1,0,S.t*.6,3.3);if(o.p==='kula')put('ball',o.x,y,z,.4,S.t*2.4,0,.78);else if(o.p==='monety')for(const q of[-1,1])put('monL',o.x+q*.5,y+q*.16,z,1.5708,0,S.t*3+q,4.2);else put('slimak',o.x,y-.85,z,0,a+.6,0,1.15)}}
// premia bez mnożnika
function bonus(v,n,x=S.x){S.sum+=v;S.bz+=v*(S.mx-1);const c=S.count[n]??=[0,0];c[0]++;c[1]+=v;popup('+'+v+' zł',x,3.6)}
// Tobo biegnie tam, gdzie jest większa część dziury. Równo w wejściu przechodzi nim, obok niego przebija ścianę.
function passGate(){const G=gate.slots;let o=G.find(o=>S.x<o.b)||G.at(-1);const dach=o.k==='dach',okno=o.k==='lot',wall=dach||Math.abs(S.x-o.x)>tol(o);
 const shut=o.k==='bank'||okno;if(!dach)S.dr.push({wybor:o.k,inne:G.filter(q=>q!==o).map(q=>q.k),sciana:!!wall,premia:o.p||'',nowe:o.n||0,czas_s:Math.round(S.t)});gate.done=1;gate.sz=!!SUF.end[S.place];gate.k=o.k;gate.wall=wall;S.rooms++;
 for(const q of G)q.F.bg.visible=false;
 if(wall||shut){holeU.value.set(S.x,S.ride>0?1.4:.86,1);burst(S.x,1.5,-gate.d,dach?[['plank',14],['plaster',12],['chip',12]]:okno&&!wall?[['shard',16],['plank',6]]:wall?[['plaster',18],['chip',8],['stoney',8]]:[['plank',16],['chip',10]],9);flash(S.x,1.6,-gate.d+.8,5.5);hitFx(wall?1.5:1.1);freeze(.05);S.punch=1;snd.crash(1.4);if(dach||!wall){gain(dach?100:40,dach?'Dziura w dachu':okno?'Okno':'Drzwi banku');popup('+'+S.last+' zł',S.x,3.2)}}else snd.crash(.4);
 S.boost=1;for(let i=0;i<8;i++)puff(S.x+(i%2?1:-1)*rr(1.9,2.9),rr(.1,.9),-gate.d+rr(0,1),rr(1,1.7));
 S.pull=wall&&!dach&&!okno&&S.ride<=0&&S.spin<=0?CFG.bigPull:0;S.safe=0;S.evs=[];
 const win=o.k==='los',k=win||dach?pick(['sklep','bank','muzeum']):o.k;
 if(win){snd.win();flash(S.x,1.8,-S.d+.9,6);ringFx(1.5);burst(S.x,1.6,-gate.d-1,[['coin',18]],8)}
 if(o.k==='los'){if(S.balls<CFG.ballMax&&R()<CFG.losKula){S.balls++;snd.ball();if(!rode)S.tip=5}else bonus(CFG.premiaLos,'Niespodzianka')}
 if(k==='zjezd')snd.wee();if(k==='lot')snd.wiatr();room(k,gate.d,0);
 if(!S.byl.includes(k)){const v=CFG.nowe*S.byl.length;S.byl.push(k);bonus(v,'Nowe miejsce');if(S.byl.length>=5)S.byl=[k]}
 if(o.p){snd.win();flash(S.x,1.8,-S.d+.9,6);if(o.p==='kula'){if(S.balls<CFG.ballMax){S.balls++;snd.ball();if(!rode)S.tip=5}else bonus(150,'Kula')}else if(o.p==='monety')S.mx*=2;else S.wolno=1}
 if(S.mx>1)popup('monety ×'+S.mx,S.x,5.2)}

// ================= ROZBIJANIE =================
function puff(x,y,z,s){if(S.place==='zjezd'&&y<.5)return;if(dust.length<88)dust.push({x,y,z,s,t:0,l:rr(.5,.9),vy:rr(.4,1.4),vx:rr(-.8,.8)})}
function burst(x,y,z,list,pow=6){for(const[k,n]of list){const m=Math.max(1,Math.round(n*[.7,1.5,2.1][fx]));for(let i=0;i<m;i++){const a=rr(0,6.28),q=rr(.3,1)*pow*.62,light=k==='bill'||k==='leafy';bits.push({k,x:x+rr(-.4,.4),y:y+rr(-.3,.6),z:z+rr(-.4,.4),vx:Math.cos(a)*q,vy:rr(.35,1.25)*pow*(light?.9:1),vz:Math.sin(a)*q-S.v*(light?.55:rr(.35,1.05)),rx:rr(0,6),ry:rr(0,6),rz:rr(0,6),w:rr(-9,9),w2:rr(-9,9),s:k==='stoney'?rr(.5,1.1):R()<.25?rr(1.2,1.7):rr(.6,1.15),light,t:0})}}
 if(bits.length>700)bits.splice(0,bits.length-700)}
// na kuli mnożnik nie działa: jego licznik staje i czeka, aż Tobo zeskoczy
const mnoz=()=>S.ride>0||S.hop>0?1:S.rush>0?3:S.combo>=CFG.combo2?2:1;
function gain(v,n){const m=mnoz(),a=v*m;S.sum+=a;S.last=a;S.bz+=a*(S.mx-1);const c=S.count[n]??=[0,0];c[0]++;c[1]+=a;return a}
const hitFx=k=>{shake=Math.max(shake,(S.ride>0||S.spin>0?.07:.16)*k*FX[fx].shake)}; // na kuli i maśle uderzenia są ciągłe, więc wstrząs jest słabszy
// krótkie zwolnienie przy najmocniejszych uderzeniach. Częste zatrzymania wyglądały jak zacinanie się gry.
let lastStop=-9;const freeze=t=>{if(t<.05||!FX[fx].slow||T0-lastStop<2.5&&T0>=lastStop)return;lastStop=T0;stop=.07};
let stop=0,ring=0,flashes=[],nope=0,rode=0;try{rode=localStorage.getItem('tnj-kula')?1:0}catch{}
function flash(x,y,z,s){if(fx===0)s*=.6;if(flashes.length<10)flashes.push({x,y,z,s,t:0,r:rr(0,3)})}
function popup(t,x,y){while(pops.length>1)pops.shift().e.remove();for(const p of pops)p.y+=1.05;const e=document.createElement('div');e.className='pop';e.textContent=t;document.body.append(e);pops.push({e,x,y,d:S.d+1,t:0,a:rr(-9,9)});tagV+=rr(-1,1)>0?26:-26}
function hit(it){const I=ITEMS[it.t],ride=S.ride>0||S.hop>0,z=-it.d;
 if(it.t==='ball'){S.kz++;it.on=0;S.punch=.6;snd.ball();flash(it.x,1.2,z+.5,4);if(S.balls<CFG.ballMax){S.balls++;if(!rode)S.tip=5}else{gain(50,'Kula');popup('+'+S.last+' zł',it.x,2.6)}return}
 // wielki balon: Tobo odbija się jak od trampoliny i traci serię, ale lawina się nie zbliża
 if(it.t.startsWith('balon')){it.cool=1;it.bt=S.ft;S.fl.bum++;if(S.trik)S.trik.zle=1;koniecKombo();S.szok=1;S.combo=S.ct=S.rush=0;S.bonk=.5;S.tx=cl(it.x+(S.x>=it.x?1:-1)*3.4,-CFG.limit,CFG.limit);if(Math.abs(S.tx-it.x)<2)S.tx=cl(it.x-(S.x>=it.x?1:-1)*3.4,-CFG.limit,CFG.limit);snd.boing();hitFx(.5);S.punch=.8;puff((S.x+it.x)/2,1.5+S.fy,-S.d-.5,1.6);return}
 if(it.cel)S.fl.hit++;
 if(it.t==='butter'&&!ride){it.on=0;S.spin=CFG.spinTime;S.combo++;S.ct=CFG.comboTime;gain(5,'Masło');snd.slip();S.punch=1;for(let i=0;i<7;i++)bits.push({k:'smear',x:it.x+rr(-.5,.5),y:.3,z:z-rr(0,6),vx:0,vy:0,vz:0,rx:0,ry:rr(0,6),rz:0,w:0,w2:0,s:rr(.6,1.3),t:0,flat:1});return}
 if(I.k==='H'&&!ride&&!(S.spin>0)){if(S.bonk>0){it.cool=1;return}S.zd++;S.ost=['zderzenie: '+it.t,S.t];S.tx=S.x+(Math.abs(it.x)>2?-Math.sign(it.x):Math.sign(S.x-it.x||1))*1.55;it.cool=1;if(S.t<S.groza&&S.gap-S.pull<2.7)S.pull=S.gap+1;else S.pull=Math.max(0,S.gap-CFG.hardTo);S.groza=S.t+mixf(...CFG.szansa,cl(S.u/110,0,1));S.safe=CFG.recoverWait;freeze(.06);S.slow=CFG.hardTime;S.slowK=CFG.hardSlow;S.combo=S.ct=S.rush=0;S.bonk=.9;S.bumpT=.35;hitFx(1);snd.bonk();puff(S.x,1.2,-S.d-1,1.6);return}
 it.on=0;if(ride)S.rk=(S.rk||0)+1;else{S.combo++;S.ct=CFG.comboTime}
 if(I.eks&&!S.alarm&&S.place==='muzeum'){S.alarm=.01;S.syr=0}
 if(it.t==='tron'){bonus(990,I.n,it.x);pops.at(-1).e.classList.add('duza');S.punch=1;ring=1;freeze(.06);hitFx(1.2);snd.crash(1);snd.win();flash(it.x,1.5,z+.6,6);burst(it.x,1.2,z,I.s,8);if(!tronBył){tronBył=1;save('tnj-krzeslo',1)}return}
 if(it.t==='chair'&&S.place==='muzeum')popup('+'+I.v*mnoz()+' zł',it.x,2);
 const kam=it.pl==='sklep'?'plank':'stoney';if(it.t==='mur'){burst(it.x,.9,z,[[kam,8]],8);return}
 if(I.k==='H'){S.punch=1;freeze(.05);flash(it.x,1.5,z+.6,5);burst(it.x,1.2,z,[[kam,14],['metal',it.t==='safe'?8:0],['coin',it.t==='safe'?24:0]].filter(a=>a[1]),9);gain(40,it.t==='safe'?'Sejf':it.t==='filar'?'Filar':I.n||'Lada');popup('+'+S.last+' zł',it.x,2.6);snd.crash(1.4);hitFx(1.3);for(let i=0;i<5;i++)puff(it.x+rr(-1,1),rr(.3,2),z,2.2);return}
 const a=gain(I.v*(it.cel&&S.trik&&!S.trik.zle?2:1),I.n);if(it.t==='antena')snd.pop();if(it.t==='latawiec')snd.n(1700,1,.3,.16);
 if(S.sky&&(it.cel||it.t==='mon')){const H=TC+S.fy;it.on=0;if(it.t==='mon'){snd.smash(it.t,S.combo);flash(it.x,H,z+.5,1.15);S.punch=Math.max(S.punch,.3);bits.push({k:'coin',x:it.x,y:H,z:z+.2,vx:(it.x-S.x||rr(-1,1))*2+rr(-2,2),vy:rr(6,8.5),vz:-S.v*.9,rx:1.57,ry:0,rz:0,w:rr(-9,9),w2:rr(-9,9),s:2,light:0,t:0});return}
  S.szok=1;S.punch=1;flash(it.x,H+.2,z+.7,4.6);hitFx(.55);popup('+'+a+' zł',it.x*.8,3.6);
  if(it.t==='antena'){burst(it.x,H+.2,z,[['gumka',18]],8);for(const[q,k]of[[-.5,0],[.5,0],[0,.5]])puff(it.x+q,H+k,z+.2,1.2)}else{S.lat=.34;S.latQ=Math.sign(it.x-S.x)||1;burst(it.x,H,z,[['coin',5]],7)}return}
 if(I.k==='B'){S.dz++;if(!ride&&!(S.spin>0)&&!inTurn(it.d)){S.ost=['duza rzecz: '+it.t,S.t];S.slow=CFG.bigTime;S.slowK=CFG.bigSlow;S.pull+=S.t-(S.lastBig??-9)<.9?CFG.bigPull*.25:CFG.bigPull;S.safe=CFG.recoverWait;S.lastBig=S.t}freeze(.045);S.punch=1;flash(it.x,1.5,z+.6,4.2);ring=1;for(const o of items)if(o.on&&o!==it&&ITEMS[o.t].k==='L'&&o.t!=='ball'&&o.t!=='butter'&&Math.abs(o.d-it.d)<2.1&&Math.abs(o.x-it.x)<2.3)o.fuse=.05+.05*Math.hypot(o.d-it.d,o.x-it.x);if(it.wall&&it.t.startsWith('shelf'))for(let i=0;i<5;i++)bits.push({k:pick(['pot','vase','cup','vase2','pot2']),x:it.x-it.wall*.5,y:rr(1.3,3.6),z:z+rr(-1,1),vx:-it.wall*rr(2,7),vy:rr(1,5),vz:-S.v*rr(.55,1),rx:0,ry:rr(0,6),rz:0,w:rr(-8,8),w2:rr(-8,8),s:.85,t:0,piv:.35,brk:1});popup('+'+a+' zł',it.x*.8,2.6);hitFx(.9);snd.crash(1);for(let i=0;i<5;i++)puff(it.x+rr(-.8,.8),rr(.2,2),z+rr(-.6,.6),rr(1.4,2.4))}else{snd.smash(it.t,ride?S.rk:S.combo);S.punch=Math.max(S.punch,I.hot?.8:.45);if(I.hot||S.rush>0)flash(it.x,.7,z+.5,I.hot?3:1.7);hitFx(I.hot?.4:.12);puff(it.x,.3,z,1.2);if(I.hot)freeze(.025)}
  if(S.place==='zjezd'&&it.t!=='gora')plusk(it.x,z,5,.8);if(it.t==='gora'){plusk(S.x,z,90,2.2);snd.plusk(1.3);for(let i=0;i<26;i++)bits.push({k:'piana',x:rr(-4.6,4.6),y:rr(.4,3),z:z+rr(-1,1),vx:rr(-5,5),vy:rr(3,9),vz:-S.v*rr(.4,1),rx:0,ry:0,rz:0,w:0,w2:0,s:rr(.5,1.5),light:1,t:0});S.punch=1;ring=1;freeze(.06);hitFx(1.3);popup('+'+a+' zł',S.x,3);for(let i=0;i<4;i++)burst((i-1.5)*2.6,1.2,z,[['duck',7],['roll',6]],8);for(let i=0;i<8;i++)puff(rr(-4.5,4.5),rr(.3,2),z,2.2);for(const q of[-2.5,0,2.5])flash(S.x+q,1.5,z+.6,4)}
  burst(it.x,I.k==='B'||it.t==='gora'?1.4:.5,z,I.s,ride||S.spin>0?9:I.k==='B'?7.5:6.2);
 if(I.top){const o=Math.sign(it.x-S.x)||1;if(it.wall)bits.push({k:it.t,big:1,x:it.x,y:0,z,vx:0,vy:0,vz:-S.v*.25,rx:0,ry:it.ry,rz:0,w:0,w2:0,s:1,fall:it.wall,t:0});else bits.push({k:it.t,x:it.x,y:.5,z,vx:o*rr(1,3.6),vy:rr(4.5,7.5),vz:-S.v*rr(.75,1.1),rx:it.rx,ry:it.ry,rz:0,w:rr(-9,-4),w2:rr(-5,5),s:1,t:0,piv:.6})}}
// podwójne stuknięcie albo spacja: Tobo wskakuje na kulę
function useBall(){if(S?.sky){trik();return}if(state!=='run'||paused||S.ride>0)return;if(!S.balls){nope=.4;return}S.balls--;S.rides++;S.ride=CFG.rideTime;S.rt=0;S.hop=0;S.spin=S.ang=S.dizzy=S.bonk=S.slow=S.pull=S.tip=0;S.punch=.8;if(!rode){rode=1;save('tnj-kula',1)}ringFx(1);flash(S.x,1,-S.d+.9,4);snd.ride()}
// pojawienie i zniknięcie kuli: pierścień gwiazdek i kurzu
function ringFx(y){for(let i=0;i<8;i++){const a=i/8*6.283+.3;flashes.push({x:S.x+Math.cos(a)*.7,y:y+Math.sin(a)*.5,z:-S.d+.9,s:rr(.7,1.15),t:0,r:rr(0,3),l:.42,vx:Math.cos(a)*5.5,vy:Math.sin(a)*5.5,run:1})}for(let i=0;i<7;i++)puff(S.x+rr(-1.3,1.3),rr(.2,1.5),-S.d+rr(-.8,.5),rr(1.4,2))}
const HOP=.55;function endRide(){S.ride=0;S.hop=HOP;S.pop=0;snd.o(500,1100,.3,.2,'triangle')}

// ================= LAWINA =================
const HK=['shard','shard','shard','shardB','shardB','plank','chair','cup','cup2','vase','vase2','pot','pot2','shardO','carton'],HB=['coin','coin','bill','bill','pig','metal','plank','chair','leafy'],HZ=['kosc','kosc','kosc','plaster','obraz2','coin','chair','plank','vaseO','stoney'];
function makeHeap(){heap=[];for(let i=0;i<340;i++)heap.push({u:R(),x:rr(-5.5,5.5),k:pick(HK),r:rr(0,6),r2:rr(0,6),s:rr(.95,1.5),sp:rr(.75,1.25),j:rr(-.25,.35)})}
const heapH=()=>2.1+Math.min(1.2,S.sum/6000);
const hill=(q,x,H)=>q<0?0:H*ease(q/4.2)*(.86+.14*Math.sin(x*1.3+S.phase*.5))*(1-.25*Math.max(0,q-5)/4);
function drawHeap(z,roll,H,rise=1){const ov=state==='over'?ease(S.over/.9):0;core.position.set(0,-.7,z+4.9);core.scale.set(7.2,Math.max(.01,H*.95*(1-ov)*rise*(state==='run'?cl((z+S.d)/4.5,.35,.9):1)),4.2);core.visible=rise>.02&&ov<.9;
 // linia wzroku: rzeczy między kamerą a Tobo muszą zmieścić się pod prostą od kamery do jego stóp
 const see=state==='run',z0=-S.d,cs=(CP.y-.2)/Math.max(6,CP.z-z0-1.5);
 for(const h of heap){h.u+=roll*.085*h.sp;if(h.u>1){h.u-=1;h.x=rr(-5.5,5.5);h.k=S.spi&&R()<.5?pick(['duck','roll']):S.place==='muzeum'&&R()<.5?pick(HZ):R()<(S.place==='bank'?.5:S.rooms>1?.15:0)?pick(HB):pick(HK)}
  const q=(8.5+ov*2.6)*(1-h.u)-.3,y=hill(q,h.x,H)*rise*(1-ov*ease((q-5.2)/6))+h.j*.6+Math.abs(Math.sin(S.phase*.9*h.sp+h.r))*.28*rise;h.r-=roll*.75*h.sp;const big=h.k==='chair'||h.k==='carton'||h.k==='pig'?.62:h.k==='obraz2'?.3:1,sm=h.k==='coin'||h.k==='bill'||h.k==='leafy'?1.25:1;let sz=h.s*big*sm*Math.min(1,rise*1.4)*(q<.6?.75:1),yy=y-(ov&&q>4.3&&Math.abs(h.x)<1.7?1.25*ov:0);if(see){const room=cs*Math.max(0,z+q-z0-1.5)+1.1*ease((Math.abs(h.x-S.x)-2.4)/1.6);sz*=cl(room/2,.22,1);yy=Math.min(yy,room-1.75*sz)}put(h.k,h.x,yy,z+q,h.r,h.r2,h.r2*1.7,sz)}}

// ================= DŹWIĘK (wszystko liczone w locie, bez plików) =================
let ac,noise,out,rum,vo=0; // vo: ile dźwięków ruszyło przed chwilą; nadmiar pomijamy, bo i tak go nie słychać
const snd={
 init(){if(ac||!sndOn)return;try{ac=new(window.AudioContext||webkitAudioContext);out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.55;out.connect(g).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter();rum=ac.createGain();rum.gain.value=0;s.buffer=noise;s.loop=true;f.type='lowpass';f.frequency.value=170;s.connect(f).connect(rum).connect(out);s.start()}catch{ac=null}},
 n(f,q,v,l,type='bandpass',w=0){if(++vo>18||!ac||!sndOn||ac.state!=='running')return;const t=ac.currentTime+w,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(b).connect(g).connect(out);s.start(t,R()*.5,l+.02)},
 o(f,f2,v,l,type='sine',w=0){if(++vo>18||!ac||!sndOn||ac.state!=='running')return;const t=ac.currentTime+w,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(out);o.start(t);o.stop(t+l+.02)},
 smash(t,c){const k=2**([0,2,4,7,9][c%5]/12+Math.min(2,Math.floor(c/10)*.25));if(t==='duck'||t==='gora'){for(let i=0;i<(t==='gora'?7:1);i++){const q=k*rr(.9,1.1);snd.o(620*q,1150*q,.2,.07,'square',i*.06);snd.o(1150*q,700*q,.14,.09,'square',i*.06+.07)}if(t==='gora')snd.crash(.8)}else if(t==='mon'){const q=2**([0,2,4,7,9,12][c%6]/12);snd.o(1050*q,1050*q,.2,.09,'triangle');snd.o(1570*q,1570*q,.16,.16,'triangle',.05)}else if(t==='antena'){snd.o(700,300,.3,.25,'triangle');snd.n(2600,3,.4,.2);snd.o(520,430,.2,.12,'sine',.1);snd.o(520,400,.2,.16,'sine',.25)}else if(t==='roll')snd.n(700,.8,.5,.09);else if(t==='pig'||t==='cash'){for(let i=0;i<5;i++)snd.o(1500*rr(.9,1.5),1400,.13,.16,'triangle',i*.045);snd.n(3000,1,.2,.1)}else if(ITEMS[t].top||t==='plant'){snd.o(190*k,90,.5,.1,'triangle');snd.n(900,1,.35,.09)}else{snd.o(150,55,.45,.09);snd.n(rr(1400,2200),1.2,.5,.07);snd.n(rr(3600,5600),2,.65,.2);for(let i=0;i<5;i++)snd.o(1250*k*rr(.98,1.5),900*k,.12,.12,'sine',i*.022)}},
 slip(){snd.o(500,1500,.35,.25);snd.o(1500,300,.35,.9,'sine',.22);snd.n(1800,3,.25,.5)},
 alarm(){for(const w of[0,.32])snd.o(w?520:690,w?515:680,.13,.3,'square',w)},
 skid(){snd.o(900,620,.1,.35,'sawtooth');snd.n(1500,4,.25,.4)},
 crash(p){snd.o(75,32,1,.35);snd.n(700,.7,.9*Math.min(1,p),.4*p,'lowpass');snd.o(120,40,.8,.3);for(let i=0;i<7;i++)snd.n(rr(2000,6000),3,.3,.13,'bandpass',i*.04)},
 bonk(){snd.o(330,110,.9,.22,'triangle');snd.o(165,70,.7,.3);snd.o(700,420,.2,.5,'sine',.1)},
 ball(){[660,880,1320].forEach((f,i)=>snd.o(f,f,.28,.16,'triangle',i*.06))},
 ride(){snd.o(220,620,.45,.3,'sawtooth');snd.o(330,880,.3,.4,'sawtooth',.1);snd.n(260,.8,.7,1.2,'lowpass',.15)},
 win(){[523,659,784,1047].forEach((f,i)=>snd.o(f,f,.28,.2,'triangle',i*.07))},
 pop(){snd.n(1500,.7,.5,.07);snd.o(700,160,.2,.06,'square')},
 boing(){snd.o(150,420,.6,.16);snd.o(420,210,.4,.3,'sine',.14);snd.n(300,1,.3,.1,'lowpass')},
 plusk(k=1){snd.n(1100,.6,.45*k,.28*k);snd.n(2800,1,.25*k,.4*k,'bandpass',.04);snd.n(420,.8,.4*k,.22*k,'lowpass')},
 wiatr(){snd.o(900,260,.25,.5);snd.n(600,.8,.35,1.6,'bandpass',.3)},
 flap(){snd.n(420,.9,.3,.12,'lowpass')},
 wee(){snd.o(1300,420,.22,1.1,'sine');snd.n(900,1.2,.25,1.2)},
 sad(){[392,370,349,262].forEach((f,i)=>snd.o(f,f*.97,.35,i===3?.6:.2,'triangle',i*.2))}};

// ================= MUZYKA =================
// Skradany, niezdarny marsz liczony w locie: tuba, pizzicato, klarnet i perkusja. Tempo i liczba instrumentów rosną, gdy lawina jest blisko.
const AK=[[57,60,64],[57,60,64],[50,57,65],[52,56,62],[57,60,64],[53,57,60],[52,56,62],[57,60,64]],
 MEL=[[69,0,72,71,69,0,64,0],[69,0,72,71,69,0,76,0],[74,0,77,76,74,0,69,0],[71,0,74,72,71,0,68,0],[69,0,72,71,69,0,64,0],[65,69,72,0,77,0,76,72],[71,0,68,0,76,74,72,71],[69,0,0,64,69,0,0,0]],
 TON={sklep:0,bank:3,muzeum:-2,zjezd:7,lot:5};let musOn=true,mg=null,mt=0,mi=0,md=0;try{musOn=localStorage.getItem('tnj-muzyka')!=='0'}catch{}
function ton(m,t,l,v,type,cut){const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type=type;o.frequency.value=440*2**((m-69)/12);f.type='lowpass';f.frequency.value=cut;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(f).connect(g).connect(mg);o.start(t);o.stop(t+l+.02)}
function szum(t,l,v,fq){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='highpass';b.frequency.value=fq;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(b).connect(g).connect(mg);s.start(t,(mi*.037)%.5,l+.02)}
function musStep(dt){if(!ac||ac.state!=='running')return;if(!mg){mg=ac.createGain();mg.gain.value=0;mg.connect(ac.destination)}
 const run=state==='run',gra=sndOn&&musOn&&state!=='over',t=ac.currentTime;mg.gain.setTargetAtTime(gra?run?.5:.3:0,t,.12);if(!gra){mt=0;return}
 md=damp(md,run&&S.ride<=0&&!S.sky&&!S.sli?cl((4.4-S.gap)/2.9,0,1):0,2.5,dt);const rush=run&&S.rush>0&&S.ride<=0,bpm=(run?118:92)+md*44+(rush?14:0),e=30/bpm;if(mt<t-.1)mt=t+.06;
 while(mt<t+.14){const st=mi%8,b=Math.floor(mi/8)%8,cz=Math.floor(mi/64)%2,T0=(run?TON[S.place]:0),A=AK[b],w=mt+(st%2?e*.14:0);
  if(st%4===0)ton((st?A[1]-12:A[0]-(A[0]>55?24:12))+T0,w,e*1.5,.75,'triangle',700);
  if(st%4===2&&(run||st===2))for(const n of A)ton(n+12+T0,w,.16,.17,'triangle',2400);
  const n=MEL[b][st];if(n&&(run?cz||rush||md>.5:0)){ton(n+T0,w,e*.95,.2,'square',1500);if(rush)ton(n+12+T0,w,e*.7,.13,'triangle',4000)}
  if(run&&!S.sky){if(md>.3||rush||st%2===0)szum(w,.045,st%2?.1:.17,7500);if(st%4===2&&(md>.15||rush))szum(w,.11,.22,1900);if(md>.6&&st%2)ton(45+T0,w,.1,.35,'triangle',400)}
  mi++;mt+=e}}

// ================= DANE Z TESTÓW =================
// Bez klucza nic się nie zbiera i gra o nic nie pyta. Klucz projektu (phc_...) pozwala tylko dopisywać dane, nie czytać ani kasować.
// Dane wychodzą dopiero po zgodzie gracza. Nie ma w nich imienia, maila ani lokalizacji, tylko losowy numer.
const DANE={klucz:'phc_sef5v8XsXxzLaeZnRrpsBcDfzX3usVLWFEAfBwEXGyqA',url:'https://eu.i.posthog.com/batch/'};
let zgoda=null,nrG='',kol=[],wysyla=0,rundy=0;try{zgoda=localStorage.getItem('tnj-zgoda');if(zgoda==='1'){nrG=localStorage.getItem('tnj-gracz')||'';rundy=+localStorage.getItem('tnj-rundy')||0;kol=JSON.parse(localStorage.getItem('tnj-dane'))||[]}}catch{}
const zbiera=()=>!!DANE.klucz&&zgoda==='1';
function ustawZgode(t){zgoda=t?'1':'0';save('tnj-zgoda',zgoda);if(t){if(!nrG){nrG=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);save('tnj-gracz',nrG)}oGrze()}else{kol=[];nrG='';rundy=0;try{for(const k of['tnj-dane','tnj-gracz','tnj-rundy'])localStorage.removeItem(k)}catch{}}$('nrg').textContent=nrG?'numer '+nrG:''}
// Safari nie podaje modelu iPhone'a, więc zostaje rozmiar ekranu. Android z Chrome zwykle podaje model.
async function telefon(){const u=navigator.userAgent,w=Math.min(screen.width,screen.height),g=Math.max(screen.width,screen.height),d=devicePixelRatio||1,e=w+'x'+g+'@'+d;let m='komputer',sy=(u.match(/Windows|Mac OS X|CrOS|Linux/)||['?'])[0];
 if(/iPhone/.test(u)){m='iPhone '+({'375x667':'SE/8','414x736':'8 Plus','375x812':'X/XS/11 Pro/12 mini/13 mini','414x896':'XR/11/XS Max','390x844':'12/13/14','428x926':'12/13 Pro Max/14 Plus','393x852':'14 Pro/15/16','430x932':'14 Pro Max/15 Plus/16 Plus','402x874':'16 Pro/17','440x956':'16 Pro Max'}[w+'x'+g]||'?');sy='iOS '+(u.match(/OS (\d+_\d+)/)?.[1].replace('_','.')||'?')}
 else if(/iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1){m='iPad';sy='iPadOS'}
 else if(/Android/.test(u)){sy='Android '+(u.match(/Android (\d+)/)?.[1]||'?');m=u.match(/Android [^;]+; ([^;)]+)/)?.[1]||'Android';try{m=(await navigator.userAgentData?.getHighEntropyValues(['model']))?.model||m}catch{}}
 return{telefon:m.slice(0,60),system:sy,ekran:e}}
let tel=null;async function oGrze(){if(!zbiera())return;tel??=await telefon();zapisz('gra_otwarta',{...tel,rekord:best,monety_lacznie:lacznie,rund_dotad:rundy})}
function zapisz(event,p){if(!zbiera())return;const t=new Date;kol.push({event,uuid:crypto.randomUUID?.(),timestamp:t.toISOString(),properties:{distinct_id:'gracz-'+nrG,$process_person_profile:false,$geoip_disable:true,$ip:'0.0.0.0',wersja:window.tnjWersja,telefon:tel?.telefon,godzina:t.getHours(),dzien:['nd','pn','wt','sr','cz','pt','sb'][t.getDay()],...p}});if(kol.length>60)kol.splice(0,kol.length-60);save('tnj-dane',JSON.stringify(kol));wyslij()}
// bez internetu dane czekają w telefonie i idą przy następnej okazji
async function wyslij(){if(wysyla||!kol.length||!zbiera())return;wysyla=1;const n=kol.slice(0,20);let ok=0;try{ok=(await fetch(DANE.url,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({api_key:DANE.klucz,batch:n}),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'})).ok}catch{}wysyla=0;if(ok){kol=kol.filter(k=>!n.includes(k));save('tnj-dane',JSON.stringify(kol));if(kol.length)wyslij()}}
function runda(koniec){if(!zbiera()||S.zap||S.t<1)return;S.zap=1;rundy++;save('tnj-rundy',rundy);const c=S.count,il=k=>c[k]?.[0]||0,o1=x=>Math.round(x*10)/10;
 zapisz('runda',{koniec,nr_rundy:rundy,czas_s:o1(S.t),straty_zl:S.sum,rekord_przed:best,monety_lacznie:lacznie,monety_z_zadan:S.zm||0,latwiej:o1(S.nw),miejsce:S.place,miejsc:S.rooms,dystans_m:Math.round(S.d),zderzenia:S.zd,duze_rzeczy:S.dz,kule_zebrane:S.kz,kule_uzyte:S.rides,maslo:il('Masło'),mnoznik_x3:S.rushN,kombo_max:S.komboMax||0,uklady_trikow:S.ukl||0,bez_zderzenia_s:o1(S.cleanMax),
  drzwi:S.dr,drzwi_wybor:S.dr.map(q=>q.wybor),zadania:zad.l.map(t=>({zadanie:t.k,poziom:t.p+1,zrobione:!!t.ok})),zadania_zrobione:zad.l.filter(t=>t.ok).length,przedmioty:Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v[0]])),przedmiotow:Object.values(c).reduce((a,v)=>a+v[0],0),
  efekty:['malo','srednio','duzo'][fx],dzwiek:sndOn?musOn?'pelny':'efekty':'nic',pauzy:S.pz,klatki_na_s:S.klT>1?Math.round(S.kl/S.klT):0,zaciecia:S.zac,widok:widok?'nowy':'dawny',ostrosc:o1(dpr),limit_telefonu:!!staly})}
// ================= ZADANIA =================
// Zawsze są trzy, każde na jedną rundę. Zrobione od razu daje monety, a w następnej rundzie zastępuje je nowe.
// [obrazek, nazwa, cele na trzech poziomach, skąd brać postęp]
const ile=(...n)=>()=>n.reduce((a,k)=>a+(S.count[k]?.[0]||0),0),
ZAD={regal:['shelf','Regały',[6,20,40],ile('Regał porcelany')],kula:['ball','Jazda na kuli',[1,2,4],()=>S.rides],maslo:['butter','Masło',[1,2,3],ile('Masło')],
 pig:['pig','Skarbonki',[4,10,20],ile('Skarbonka')],wazon:['vaseO','Malowane wazony',[5,12,25],ile('Wazon malowany')],czysto:['czysto','Bez zderzenia',[20,45,80],()=>Math.floor(S.cleanMax),' s'],sciana:['sciana','Przebite ściany',[1,2,4],ile('Ściana')],
 x3:['x3','Mnożnik x3',[1,2,4],()=>S.rushN],krzeslo:['chair','Krzesła',[10,25,50],ile('Krzesło')],atm:['atm','Bankomaty',[3,8,16],ile('Bankomat')],filar:['filar','Filary na kuli',[2,5,10],ile('Filar')],kaczki:['duck','Gumowe kaczki',[20,35,80],ile('Gumowa kaczka')],dino:['dino','Szkielety',[1,3,7],ile('Szkielet dinozaura')],obraz:['obraz','Obrazy',[4,8,16],ile('Obraz','Portret kaczki','„Cisza” (pusta rama)')],antena:['balon','Balony',[3,6,10],ile('Balony')]},NAG=[30,60,120];
let zad={l:[],d:0};try{const z=JSON.parse(localStorage.getItem('tnj-zadania'));if(z?.l?.every(t=>ZAD[t.k]))zad=z}catch{}
const cel=t=>ZAD[t.k][2][t.p],zadSave=()=>save('tnj-zadania',JSON.stringify(zad));
// dwa z trzech zadań ciągną do dwóch różnych miejsc, a trzecie można zrobić wszędzie
const GDZIE={regal:'sklep',wazon:'sklep',pig:'bank',atm:'bank',dino:'muzeum',obraz:'muzeum',kaczki:'zjezd',antena:'lot'};
function zadNowe(){const st=zad.l.length?null:['regal','pig','kula'],byly=zad.l.map(t=>t.k);zad.l=st?st.map(k=>({k,p:0})):zad.l.map(t=>{if(!t.ok)return t;const q=zad.d<6?0:zad.d<15?R()<.6?1:0:R()<.5?2:1,w=zad.l.filter(a=>!a.ok||a.nw).map(a=>GDZIE[a.k]).filter(Boolean),k=pick(Object.keys(ZAD).filter(k=>!byly.includes(k)&&(w.length<2?GDZIE[k]&&!w.includes(GDZIE[k]):!GDZIE[k])));byly.push(k);t.nw=1;t.k=k;return{k,p:q}});zadSave()}
function zadStep(){for(const t of zad.l)if(!t.ok&&ZAD[t.k][3]()>=cel(t)){t.ok=1;zad.d++;const m=NAG[t.p];zarob(m);S.zm=(S.zm||0)+m;zadSave();snd.win();const b=$('zrob');b.firstChild.src=`ui/i-${ZAD[t.k][0]}.webp`;b.lastChild.textContent='+'+m;b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}}
function zadShow(id){const e=$(id);e.textContent='';for(const t of zad.l){const[i,n,,f,j='']=ZAD[t.k],d=document.createElement('div'),g=new Image(54,54),a=document.createElement('span'),b=document.createElement('b');g.src=`ui/i-${i}.webp`;g.alt='';a.textContent=n;const c=cel(t),p=Math.min(c,S.t>0?f():0);b.textContent=t.ok?'✓':p?`${p}/${c}${j}`:c+j;d.className=t.ok?'ok':'';d.append(g,a,b);e.append(d)}}

// ================= SCENKA STARTOWA =================
const FALL=1.72,LOT=.5,CUT=FALL+.06+LOT,PUT=1.2;let cut=null;
// konstrukcja na całą szerokość korytarza: kilka wież połączonych deskami
// karteczki w biegu: obrazek i ile jeszcze zostało, a po wykonaniu zielony znaczek. Strona zmienia się tylko wtedy, gdy zmieni się liczba.
let zbl=null,zbt=[];function zadBieg(){const e=$('zadb'),on=state==='run';if(e.classList.contains('on')!==on)e.classList.toggle('on',on);if(!on)return;
 if(zbl!==S){zbl=S;e.textContent='';zbt=zad.l.filter(t=>!t.ok).map(t=>{const d=document.createElement('div'),g=new Image(29,29),b=document.createElement('b');g.src=`ui/i-${ZAD[t.k][0]}.webp`;g.alt='';d.append(g,b);d.onanimationend=()=>d.classList.remove('hop');e.append(d);return{t,d,b,n:-1}})}
 for(const q of zbt){const c=cel(q.t),n=q.t.ok?c:Math.min(c,ZAD[q.t.k][3]());if(n===q.n&&!q.t.ok||q.k)continue;q.b.textContent=q.t.ok?'✓':c-n+(ZAD[q.t.k][4]||'');if(q.t.ok){q.k=1;q.d.className='ok'}else if(q.n>=0&&!ZAD[q.t.k][4])q.d.classList.add('hop');q.n=n}}
function startCut(){reset();state='menu';spawn();items=items.filter(i=>i.d>15);zadShow('zadm');window.tnjOdswiez?.();$('menu').classList.add('on');$('monety').firstChild.textContent=num(coins);$('monety').className=coins?'on':'';$('pause').style.display='none';S.d=0;const HH={chair:1.02,vase2:1.18,pot:.9,plates:.82,carton:.75,vase:1.44,cup:.6,cup2:.6,pot2:.9,vaseO:1.7,desk:1.2,kredens:1.62},tow=[];let n=0;
 const col=(x,z,P,main)=>{let y=0;for(const k of P){const w=k==='desk'||k==='kredens',s=w||k==='chair'||k==='carton'?1:.85,o={k,y,x:x+(w?0:Math.sin(n*1.9)*.14),z,s,r:k==='chair'?.3:w?0:rr(0,6),i:n++};y+=HH[k]*s*.95;tow.push(o)}for(const o of tow)if(o.H==null){o.H=y;o.main=main}return y};
 const H=col(-.95,1.3,['chair','vase2','pot','carton','vase','cup2'],1);
 col(-2.5,2,['kredens','carton','vase','plates','pot2']);col(-3.7,2.3,['carton','chair','vase2','pot']);col(-4.8,2.1,['desk','vaseO','plates','cup']);
 col(3.1,2.3,['desk','carton','pot2','vase']);col(4.5,2.2,['kredens','vase2','plates','cup2']);col(-1.9,3,['carton','pot','cup']);col(3.9,3.2,['chair','vaseO']);
 for(const[x,y,z,r]of[[-3.1,3.35,2.1,.05],[-4.2,2.95,2.2,-.06],[3.8,3,2.25,.04]])tow.push({k:'plank',x,y,z,s:1.9,r:0,rz:r,i:n++,H:5});
 cut={t:0,m:0,tow,H,fell:0}}
function start(){if(state!=='menu'||$('zgoda').classList.contains('on'))return;snd.init();ac?.resume?.();state='cut';$('menu').classList.remove('on');$('monety').className='';$('start').blur();$('pause').style.display='';snd.o(1250,1180,.2,.14);snd.n(3200,2,.25,.06)}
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
 else{const q=cl((t-FALL-.06)/LOT,0,1),y0=C.ey??topY,u=ease((q-.45)/.55),L=tobo.legs;tobo.mood('panic');
  // jeszcze w powietrzu zaczyna przebierać nogami, a ląduje już w biegu
  tobo.pose('run',S.phase);const g=L.map(l=>l.rotation.x),by=b.position.y,bx=b.rotation.x;tobo.pose('fall',t);L.forEach((l,i)=>{l.rotation.x=mixf(l.rotation.x,g[i],u);l.rotation.z*=1-u});b.rotation.x=mixf(mixf(C.rx??-.5,0,q),bx,u);b.position.y=by*u;e.position.set(mixf(C.ex??baseX,0,ease(q)),Math.max(0,y0+1.5*q-(y0+1.5)*q*q),1.1*(1-q*q));h.rotation.set(-.05,0,0);e.rotation.set(0,-1.2+ease((q-.45)/.55)*(-Math.PI+1.2),Math.sin(q*3.14)*.5)}
 const lad=cl((t-FALL-.06)/.5,0,1),sx=(C.sx||0)*(1-lad);LE.setFromQuaternion(LQ.setFromEuler(LE.set(0,0,-sx/LADY-lad*lad*1.45)).multiply(QT.setFromEuler(EU.set(0,-1.15,0))));put('ladder',baseX+.05+lad*.5,0,1.1,LE.x,LE.y,LE.z,1.18*LADY/3.62)}
function beginRun(){state='run';S.gap=CFG.gapStart;T0=0;S.hint=3.2;S.kk=.45;S.sq=.3;hitFx(.5);snd.smash('carton',1);for(let i=0;i<7;i++)puff(rr(-.9,.9),.2,rr(-.3,.7),rr(1,1.7))}

// ================= KROK GRY =================
function step(dt){if(!(dt>0))return;vo=Math.max(0,vo-dt*110);if(state==='menu'){cut.m+=dt;S.phase+=dt*2;return}if(state==='cut'){stepCut(dt);bitsStep(dt);return}if(state==='over'){overStep(dt);bitsStep(dt);return}if(state!=='run')return;
 S.t+=dt;T0+=dt;S.hint-=dt;S.u+=dt*(1-CFG.nowy.czas*S.nw);S.v=Math.min(CFG.speedMax,CFG.speed*(1-CFG.nowy.start*S.nw)+S.u*CFG.speedUp);
 const ev=S.evs.find(e=>S.d>e.a&&S.d<e.b);S.ev=ev;const spi=S.spi&&S.d>S.spi.a&&S.d<S.spi.b?S.spi:null;S.sli=!!spi;S.sq=Math.max(0,(S.sq||0)-dt);
 S.slow=Math.max(0,S.slow-dt);S.bonk=Math.max(0,S.bonk-dt);if(S.spin>0){S.spin-=dt;S.ang+=dt*mixf(6,17,cl(S.spin/.9,0,1));S.tx+=Math.sin(S.spin*6)*2.2*dt;if(S.spin<=0){S.ang=0;S.dizzy=.7}}S.dizzy=Math.max(0,S.dizzy-dt);S.bumpT=Math.max(0,S.bumpT-dt);const sl=S.slow>0?S.slowK+(1-S.slowK)*(1-Math.min(1,S.slow/.25)):1;
 let k=sl*(ev?.k==='slide'?1.28:spi?1.3:S.sky?1.12:1);S.hop=Math.max(0,S.hop-dt);if(S.hop>0&&!S.pop&&S.hop<HOP*.55){S.pop=1;ringFx(1);flash(S.x,1,-S.d+.9,4.5);snd.o(900,180,.45,.16,'triangle');snd.n(2600,1.5,.35,.12)}if(S.ride>0&&S.ride<2){const q=Math.ceil(S.ride*2.5);if(q!==S.tk){S.tk=q;snd.o(780,780,.16,.07,'square')}}S.tip=Math.max(0,S.tip-dt);if(S.ride>0){S.ride-=dt;S.rt+=dt;k*=CFG.rideSpeed;if(S.ride<=0)endRide()}
 S.boost=Math.max(0,S.boost-dt);S.punch*=Math.exp(-11*dt);k*=1+.2*ease(S.boost/.6);if(ev&&ev.k!=='slide')k*=1.06;if(S.alarm){S.alarm+=dt;k*=1+.1*ease(S.alarm/1.5);if((S.syr-=dt)<=0){S.syr=1.3;if(S.alarm<9)snd.alarm()}}
 // prędkość zmienia się płynnie, także przy zderzeniu i na początku zjazdu
 S.kk=damp(S.kk??k,k,k<(S.kk??k)?(S.bonk>0?17:10):6.5,dt);const v=S.v*S.kk;S.cur=v;S.d+=v*dt;S.phase+=v*dt*.92;S.roll-=v*dt;
 // lawina: po błędzie podchodzi blisko, a bez kolejnych błędów słoń odzyskuje odległość
 const lv=cl(S.u/110,0,1),rest=S.ride>0||spi||S.sky?CFG.gapRide:S.wolno*CFG.wolnoGap+mixf(CFG.gapRest[0],CFG.gapRest[1],lv)-cl((S.u-110)/140,0,.5)+CFG.nowy.gap*S.nw;if(S.pull>0){const q=Math.min(S.pull,dt*7.5);S.pull-=q;S.gap-=q}else if((S.safe-=dt)<=0||S.ride>0)S.gap+=cl(rest-S.gap,-1*dt,(S.ride>0||spi||S.sky?4:S.t<4?1.6:S.wolno*.35+mixf(CFG.recover[0],CFG.recover[1],lv))*dt);
 // sterowanie
 const kx=(keys.ArrowRight||keys.d||keys.D?1:0)-(keys.ArrowLeft||keys.a||keys.A?1:0);if(kx)S.tx=S.x+kx*2.1;else if(S.kx)S.tx=S.x;S.kx=kx;
 let lim=CFG.limit;const cv0=ev&&ev.k!=='slide'?crv(ev,S.d):0;S.tx-=cv0*.5*dt;if(ev!==S.lev){if(S.lev&&S.d>=S.lev.b-1)S.boost=.9;if(ev&&ev.k!=='slide')snd.skid();S.lev=ev}if(Math.abs(cv0)>.35&&R()<dt*26)puff(S.x+cv0*-.8,.2,-S.d+.8,1.1);S.tx=cl(S.tx,-lim,lim);
 const aim=S.tx; const ox=S.x;S.x=damp(S.x,aim,S.bonk>.5?4:S.spin>0?6:S.sky?6.5:13,dt);S.vx=damp(S.vx,(S.x-ox)/dt,10,dt);
 // mnożnik
 if(S.ride>0||S.hop>0);else if(S.rush>0){S.rush-=dt;if(S.rush<=0)S.combo=S.ct=0}else if(S.combo>=CFG.combo3){S.rush=CFG.rush;S.rushN++;snd.win();ringFx(1.2)}else if(S.ct>0&&(S.ct-=dt)<=0)S.combo=0;
 S.clean=S.bonk>.5?0:S.clean+dt;S.cleanMax=Math.max(S.cleanMax,S.clean);zadStep();lotStep();wLocie(dt);
 if(Math.abs(S.x-S.sx)>1.3){S.sx=S.x;S.still=0}else S.still+=dt;
 spawn();
 const rd=S.ride>0||S.hop>0,sp=S.spin>0||rd,hw=S.sky?.95:rd?CFG.rideW:sp?CFG.spinR:.62+.75*Math.abs(cv0),hd=S.sky?.4:rd?1.3:sp?2.3:.85;for(const it of items){if(!it.on||it.cool)continue;if(it.fuse&&(it.fuse-=dt)<=0){hit(it);continue}if(!sp&&ITEMS[it.t].k!=='L'&&Math.abs(it.x-S.x)>(it.w??ITEMS[it.t].w)+.62)continue;const I=ITEMS[it.t],dd=it.d-S.d;if(dd<hd+(it.dd??I.d??.4)&&dd>-(sp?1.6:hd)-.3&&Math.abs(it.x-S.x)<hw+(it.w??I.w))hit(it)}
 items=items.filter(i=>i.on&&i.d>S.d-S.gap-4);
 if(gate){if(!gate.done&&S.d>gate.d-1.1)passGate();if(gate.done){gate.t+=dt;if(gate.t>(widok?.1:.28))gate.sink+=dt*(widok?9+gate.sink*12:5+gate.sink*9);if(gate.sink>9)hideGate()}}
 for(const e of[S.ev])if(e?.k==='slide'&&R()<dt*16)puff(S.x+rr(-.8,.8),.2,-S.d+1,1);
 S.spc=damp(S.spc||0,spi?spi.dir*.55:0,3,dt);S.curve=cv0+S.spc;S.spd=damp(S.spd||0,spi?.75:0,3,dt);S.dip=ev?.k==='slide'?Math.sin((S.d-ev.a)/(ev.b-ev.a)*3.14):S.spd;
 const near=S.evs.find(e=>S.d>e.a-16&&S.d<e.b);const pre=near?cl((S.d-near.a+16)/22,0,1)*cl((near.b-S.d)/14,0,1):0;const nd=near&&near.k!=='slide'?near.dir*(near.k==='s'&&S.d>near.a+(near.b-near.a)*.4?-1:1):0;if(S.sky){S.ft+=dt;const u=S.ft,e=S.end-S.d;S.fy=-1.9*Math.sin(cl((u-.35)/.75,0,1)*3.14)+.9*ease((u-1)/.8)*ease(e/22)+Math.sin(u*1.9)*.25*ease(u-1);S.alt=mixf(3.2,8,ease((u-.2)/1.8))-4.2*ease((34-e)/34);const fk=Math.floor(u*2.5);if(fk!==S.fk){S.fk=fk;snd.flap()}}else S.fy=damp(S.fy||0,0,9,dt);
 const sf=S.spi?cl((S.spi.b-S.d)/40,0,1):0;bend.value.x=damp(bend.value.x,sf?S.spi.dir*.021*sf:S.sky?Math.sin(S.ft*.55)*.004:nd*.0125*pre,sf?2.5:3,dt);bend.value.y=damp(bend.value.y,sf?-.0125*sf:S.sky?-.0045:near?.k==='slide'?-.0135*pre:widok?-.0016:-.0012,sf?2.5:5,dt);
 if(rum&&ac)rum.gain.value=sndOn?.1+.9*cl(1-S.gap/7,0,1):0;
 if(S.gap<=.15)die();
 bitsStep(dt);wodaStep(dt)}
function bitsStep(dt){const back=-S.d+S.gap+5,dno=S.sky?-30:0;for(const b of bits){b.t+=dt;if(b.fall){if(state==='run'&&b.z+S.d<2.4&&b.t<.7){b.a=Math.min(.16,b.t*.9);continue}b.a=(b.a||.05)+(b.va=(b.va||1)+9*dt)*dt;if(b.a>1.45){b.a=1.45;b.va*=-.25}continue}
  b.vy-=(b.light?7:21)*dt;if(b.light){b.vx*=1-1.6*dt;b.vy=Math.max(b.vy,-1.9);b.vz+=(0-b.vz)*.9*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.w*dt;b.rz+=b.w2*dt;const g=(b.piv?.35:.08)+dno;if(b.rad?b.y<b.rad&&(b.y=b.rad,b.vy=Math.abs(b.vy)*.4,0):b.y<g){if(b.brk){b.dead=1;const q=ITEMS[b.k].s[0];burst(b.x,.2,b.z,[[q[0],3]],4);snd.smash(b.k,S.combo);continue}b.y=g;if(b.vy<-3&&!b.light){b.vy*=-.38;b.w*=.6;b.w2*=.6}else{b.vy=0;b.w=b.w2=0}b.vx*=.6;b.vz*=.62}if(b.flat)b.y=.02+dno;if(Math.abs(b.x)>5.3){b.x=5.3*Math.sign(b.x);b.vx*=-.5}}
 bits=bits.filter(b=>b.z<back-(b.big?4:-2)&&b.t<9&&!b.dead);flashes=flashes.filter(f=>{if(f.run){f.x+=f.vx*dt;f.y+=f.vy*dt;f.z-=(S.cur||0)*dt}return(f.t+=dt)<(f.l||.13)});for(const p of dust){p.t+=dt;p.y+=p.vy*dt;p.x+=p.vx*dt}dust=dust.filter(p=>p.t<p.l)}
function die(){runda(S.ost&&S.t-S.ost[1]<4?S.ost[0]:'lawina');state='over';S.over=0;tobo.mood('panic');snd.crash(1.5);hitFx(1.4);if(rum)rum.gain.value=.5}
function overStep(dt){const a=S.over;S.over+=dt;if(gate?.done)hideGate();S.phase+=dt*12*Math.max(0,1-S.over/1.1);S.gap=damp(S.gap,-4.4,4,dt);bend.value.multiplyScalar(Math.exp(-4*dt));if(a<.9&&S.over>=.9){snd.o(160,520,.5,.16,'sine');if(rum)rum.gain.value=0;for(let i=0;i<8;i++)puff(S.x*.3+rr(-1,1),rr(2.4,3.4),-S.d+rr(-.5,1),1.5)}
 if(a<1.35&&S.over>=1.35)showEnd()}
// zapis rekordu i monet: po przegranej albo po wyjściu do menu
function bank(){const c=Math.floor((S.sum+S.bz)/CFG.zlNaMonete),rec=S.sum>best;if(rec){best=S.sum;save('tnj-rekord',best)}zarob(c);return{c,rec}}
function showEnd(){snd.sad();const{c:mon,rec}=bank();zadShow('zade');$('zar').textContent='Monety +'+(mon+(S.zm||0));$('raz').textContent='razem '+num(coins);$('tot').textContent=fmt(S.sum);{const q=Math.floor(S.t);$('czas').textContent=Math.floor(q/60)+':'+String(q%60).padStart(2,'0')}$('rek').className=rec?'on':'';$('best').textContent=rec?'':'Rekord: '+fmt(best);if(rec&&sndOn)setTimeout(()=>snd.o(150,60,.9,.14),1130);const ul=$('list');ul.textContent='';for(const[n,[c,v]]of Object.entries(S.count).sort((a,b)=>b[1][1]-a[1][1]).slice(0,3)){const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent=(c>1?c+' x ':'')+n.toLowerCase();b.textContent=fmt(v);li.append(a,b);ul.append(li)}const li=document.createElement('li');li.className='w';li.textContent=pick(['Świadek: gołąb. Odmawia zeznań.','Tobo twierdzi, że tylko przechodził.','Tobo twierdzi, że tak już było.','Podejrzany: duży, szary, niewinny.']);ul.append(li);$('end').classList.add('on');$('hud').style.opacity=0;$('pause').style.display='none'}
const num=n=>n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,' '):String(n),fmt=n=>num(n)+' zł';

// ================= FESTYN POD LOTEM =================
// łąka: pasy koszonej trawy, kępki i stokrotki; obraz stoi w miejscu, a Tobo leci nad nim
function laka(al){const W=al?512:1024,c=document.createElement('canvas');c.width=W;c.height=1024;const g=c.getContext('2d');let sd=al?31:9;const rn=()=>(sd=sd*16807%2147483647)/2147483647,wsz=(x,y,f)=>{for(const a of al?[0]:[-W,0,W])for(const b of[-1024,0,1024])f(x+a,y+b)};
 if(al){g.beginPath();for(const s of[-1,1])for(let i=0;i<=64;i++){const y=s<0?i*16:1024-i*16,t=y/1024*6.28318,x=W/2+s*(W*.39+10*Math.sin(t*3+s)+7*Math.sin(t*7+s*2));g[i||s>0?'lineTo':'moveTo'](x,y)}g.closePath();g.fillStyle='#e9c98d';g.shadowColor='#c9a265';g.shadowBlur=16;g.fill();g.shadowBlur=0;g.save();g.clip();for(let i=0;i<120;i++){const x=rn()*W,y=rn()*1024,q=20+rn()*60,a=rn()<.5;wsz(x,y,(x,y)=>{const G=g.createRadialGradient(x,y,0,x,y,q);G.addColorStop(0,a?'rgba(255,236,190,.5)':'rgba(205,160,100,.28)');G.addColorStop(1,'rgba(230,200,140,0)');g.fillStyle=G;g.fillRect(x-q,y-q,2*q,2*q)})}for(let i=0;i<90;i++){const x=rn()*W,y=rn()*1024,q=3+rn()*6;g.fillStyle=rn()<.5?'#fff1cf':'#c99f63';g.beginPath();g.ellipse(x,y,q*1.3,q,0,0,7);g.fill()}g.restore()}
 else{g.fillStyle='#86c95f';g.fillRect(0,0,W,1024);for(let i=0;i<4;i++){g.fillStyle='rgba(190,232,120,.28)';g.fillRect(0,i*256,W,128)}for(let i=0;i<150;i++){const x=rn()*W,y=rn()*1024,q=40+rn()*110,a=rn()<.5;wsz(x,y,(x,y)=>{const G=g.createRadialGradient(x,y,0,x,y,q);G.addColorStop(0,a?'rgba(200,232,110,.3)':'rgba(60,150,80,.24)');G.addColorStop(1,'rgba(120,190,90,0)');g.fillStyle=G;g.fillRect(x-q,y-q,2*q,2*q)})}
  g.lineCap='round';for(let i=0;i<900;i++){const x=rn()*W,y=rn()*1024,h=7+rn()*9;g.strokeStyle=rn()<.5?'rgba(66,150,72,.55)':'rgba(205,238,130,.6)';g.lineWidth=2.4;wsz(x,y,(x,y)=>{g.beginPath();for(const k of[-1,0,1]){g.moveTo(x,y);g.lineTo(x+k*h*.45,y-h)}g.stroke()})}
  for(let i=0;i<46;i++){const X=rn()*W,Y=rn()*1024,c=['#fffdf4','#fffdf4','#ffe25e','#ff9db0'][i%4];for(let n=0;n<6;n++){const x=X+(rn()-.5)*90,y=Y+(rn()-.5)*70;wsz(x,y,(x,y)=>{g.fillStyle=c;for(let k=0;k<5;k++){g.beginPath();g.arc(x+4.6*Math.cos(k*1.257),y+4.6*Math.sin(k*1.257),3.3,0,7);g.fill()}g.fillStyle='#f5b81f';g.beginPath();g.arc(x,y,2.6,0,7);g.fill()})}}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const ziemia=(w,t,al)=>{t.repeat.set(al?1:w/14,150/14);const m=new T.Mesh(new T.PlaneGeometry(w,150,1,50),bendy(new T.MeshStandardMaterial({map:t,roughness:1,transparent:!!al,depthWrite:!al})));m.rotation.x=-Math.PI/2;m.frustumCulled=false;m.visible=false;m.receiveShadow=false;sc.add(m);return m},grunt=ziemia(140,laka(),0);
const DOMY=['dom','dom2','dom3','dom4'];
const alejka=ziemia(6.6,laka(1),1);
// festyn na łące: po obu stronach alejki namioty, stragany i diabelski młyn, dalej płotki, krzaki, drzewa i wolno płynące balony
const FEST=['namiot','stragany','mlyn','namiot2','stragany','namiot'],cienF=(x,y,z,a,b)=>put('cien',x,y+.06,z,0,0,0,a,1,b||a);
function drawFestyn(z){const A=(S.alt||3)+6,Y=-A-.5;grunt.position.set(0,Y-.05,z-55);alejka.position.set(0,Y+.02,z-55);grunt.material.map.offset.y=alejka.material.map.offset.y=(S.d/14)%1;
 for(let d=Math.floor((S.d-14)/13)*13;d<S.d+118;d+=13){const q=Math.round(d/13),dom=d<S.start+5||d>S.end-12,bl=d<S.d+62;if(d<S.start-2||d>S.end+4)continue;
  if(dom){for(const i of[-2,-1,1,2])put(DOMY[(q+i+8)%4],Math.sign(i)*(Math.abs(i)===1?6.8:18.4),-A+2,-d,0,0,0,1);continue}
  for(const sg of[-1,1]){const k=FEST[(q*2+(sg>0?1:0)+S.festN)%6],x=sg*8.6,h=q*7+(sg>0?3:0);
   if(k==='stragany')for(const w of[-3,2.6]){put('fStragan',sg*5.9,Y,-d+w,0,-sg*1.57,0,1);if(bl)cienF(sg*5.9,Y,-d+w,1.9,2.5)}
   else if(k==='mlyn'){put('fStojak',x+sg*.6,Y,-d,0,sg*.35,0,1);put('fKolo',x+sg*.6,Y+6,-d,0,sg*.35,S.ft*.5*sg,1);if(bl)cienF(x+sg*.6,Y,-d,4.6,2.6)}
   else{put(k==='namiot'?'fNamiot':'fNamiot2',x,Y,-d,0,q*.8,0,.95);if(bl)cienF(x,Y,-d,5.9)}
   // płotek wzdłuż alejki z przerwą na wejście, kwitnące krzaki i drzewa w różnych odstępach
   if(k!=='stragany'&&d<S.d+75)for(const w of[-4.4,4.4])put('plotek',sg*3.9,Y,-d+w,0,1.5708,0,.9);
   if(d<S.d+80){put('krzak',sg*(k==='stragany'?9.2:4.9),Y,-d+5.9,0,h,0,.9+h%3*.14);put('krzak',sg*(13.2+h%4),Y,-d-1.5,0,h*2,0,1.15+h%2*.3)}
   put(h%3?'drzewo':'topola',sg*(15.5+h%4),Y,-d+5+h%3,0,h,0,1.15+h%5*.1);if(bl)cienF(sg*(15.5+h%4),Y,-d+5+h%3,2.6);put(h%2?'topola':'drzewo',sg*(22+h%6),Y,-d-2-h%4,0,h*3,0,1.3+h%3*.2);put('drzewo',sg*(31+h%7),Y,-d+2,0,h*5,0,1.7);
   if((q+(sg>0?1:0))%3===0)put(q%2?'balonC':(q%4?'balonA':'balonB'),sg*(12.5+q*5%4),1.5+(q*7%3)*1.3+Math.sin(S.ft*.8+q)*.4,-d-3,0,q,0,1.15)}
  put('fGirlanda',0,Y,-d+6.4,0,0,0,1);if(q%3===0)put('cloud',(q%2?1:-1)*(16+q*7%7),1+q*5%4,-d-6,0,q%2*3.14,0,1.1)}}

// ================= RYSOWANIE =================
const CP=new T.Vector3(0,10,13),CL=new T.Vector3,cp=new T.Vector3,ct=new T.Vector3;
let shT=0,shS=0;let DT=0;function view(dt){const CU=state==='cut'||state==='menu';DT=Math.min(dt,.05);const z=-S.d;farZ=z-27;for(const k in pools){const p=pools[k];p.c=p.f=0}
 const P=PLACES[S.place];for(const k in floors)floors[k].visible=false;
 const first=S.walls.find(w=>w.b>S.d-14)||S.walls[0];
 // podłoga bieżącego miejsca (za drzwiami od razu nowa)
 {const f=floors[S.place];f.visible=!S.sky;const a=Math.ceil((S.d-18)/(TILE*2))*TILE*2;f.position.set(0,0,-a-CFG.half*10)}
 for(const w of S.walls)for(let d=Math.max(Math.floor(w.a/4)*4,Math.floor((S.d-20)/4)*4);d<Math.min(w.b,S.d+(widok&&SUF.mat[w.p]?DAL:84));d+=4)for(const s of[-1,1])put(widok&&w.p!=='zjezd'?'v_'+w.p+sciana(w.p,d/4,s)+(d>S.d+34?'F':''):'w_'+PLACES[w.p].walls,s*(CFG.half+.15),0,-d-2,0,s>0?0:Math.PI,0,1);
 for(const w of S.walls)if(SUF.mat[w.p])for(let d=Math.max(Math.floor(w.a/4),Math.floor((S.d-12)/4))*4;d<Math.min(w.b,S.d+70);d+=4)for(const s of[-1,1]){put('kat',s*5.6,.02,-d-2,0,s>0?Math.PI:0,0,1);if(widok&&s<0&&sciana(w.p,d/4,s)==='Okno')put('sloncO',-5.45,.035,-d-2,0,0,0,1)}
 if(widok)for(const w of S.walls){if(!SUF.mat[w.p])continue;const n=Math.round((w.b-w.a)/SKLEP.len),L=(w.b-w.a)/n;for(let i=Math.max(0,Math.floor((S.d-16-w.a)/L));i<n;i++){const d=w.a+i*L;if(d>S.d+DAL)break;put('d_'+w.p,0,0,-d,0,0,0,1,1,L/SKLEP.len);put('r_'+w.p,0,0,-d,0,0,0,1,1,L/SKLEP.len);put('slonce',0,.03,-d,0,0,0,1,1,L/SKLEP.len);}}
 {const g=gate?.done&&gate.slots[0].k!=='dach',d=g?gate.d:S.end;if(!g&&SUF.end[S.place]){szczyt.material=SUF.end[S.place];szRama.geometry=SUF.ramaSz[S.place]}szczyt.visible=!!(widok&&(g?gate.sz:SUF.end[S.place]&&!S.sky)&&d<S.d+DAL);szczyt.position.set(0,g?gate.sink*.9:0,-d-.45)}
 S.walls=S.walls.filter(w=>w.b>S.d-24);
 if(S.spi)for(let d=Math.floor((S.d-10)/13)*13;d<Math.min(S.end-8,S.d+84);d+=13){const q=Math.round(d/13),s=q%2?1:-1;if(d>S.start+6)put('cloud',s*(10.5+(q*7%5)),-1.2+(q*5%4)*.9,-d,0,q,0,1+(q*3%3)*.25)}
 for(const i of items)if(i.on){if(i.t==='mon')put('monL',i.x,wys(i)+Math.sin(S.t*4+i.d)*.12,-i.d,1.5708,0,S.t*4+i.d*.3,3.2*cl(1-(S.d-i.d-.3)/1.2,.001,1));else if(i.t==='antena')put('antena',i.x,wys(i)-1.4+Math.sin(S.t*2+i.d)*.12,-i.d,0,i.d,Math.sin(S.t*1.6+i.d)*.1,1);else if(i.t==='latawiec')put('latawiec',i.x+Math.sin(S.t*1.7+i.ph)*.3,wys(i)+.15+Math.sin(S.t*2.3+i.ph)*.15,-i.d,-.15,Math.sin(S.t*1.3+i.ph)*.35,Math.sin(S.t*2+i.ph)*.22,1.05*wyl(i.d));else if(i.sx===undefined&&i.t.startsWith('balon')){const u=i.bt?S.ft-i.bt:9,k=u<1?Math.sin(u*16)*.13*(1-u):0,g=wyl(i.d);put(i.t,i.x+Math.sin(S.t*.9+i.ph)*.25,wys(i)-.6+Math.sin(S.t*1.1+i.ph)*.18-Math.max(0,S.d-i.d-1.2)*.75,-i.d,0,i.ry,Math.sin(S.t*.8+i.ph)*.05,g*(1+k),g*(1-k),g*(1+k))}else if(i.t==='ball')put('ball',i.x,.95+Math.sin(S.t*5)*.16,-i.d,.5,S.t*2.4,0,.72*wyl(i.d));else if(i.sx){const g=wyl(i.d);put(typ(i),i.x,0,-i.d,0,0,0,i.sx*g,g,g)}else put(typ(i),i.x,i.y,-i.d,i.rx,i.ry,i.rz,i.s*wyl(i.d))}
 if(widok)for(const i of items)if(i.on&&SUFX[i.pl]&&i.y<.1&&i.t!=='ball'&&i.d<S.d+48&&i.d>S.d-5){const f=STOPY[typ(i)],g=wyl(i.d),q=Math.abs(Math.sin(i.ry)),a=(i.sx||i.s)*g;put('cien',i.x,.028,-i.d,0,0,0,(f[0]*(1-q)+f[1]*q)*1.45*a+.12,1,(f[1]*(1-q)+f[0]*q)*1.45*(i.sx?g:a)+.12)}
 SX=S.x;SY=1+Math.max(0,tobo.root.position.y);SK=state==='run'?CP.z+S.d:0;
 for(const b of bits){if(b.fall){const s=b.fall;put(b.k,b.x-s*Math.sin(b.a)*.35,.12*Math.sin(b.a),b.z,0,b.ry,(s>0?1:1)*b.a*(1),1)}else if(b.piv){EU.set(b.rx,b.ry,b.rz);VP.set(0,-b.piv,0).applyEuler(EU);put(b.k,b.x+VP.x,b.y+b.piv*.3+VP.y+.3,b.z+VP.z,b.rx,b.ry,b.rz,b.s*odslon(b.x,b.y+.3,b.z))}else put(b.k,b.x,b.y,b.z,b.rx,b.ry,b.rz,b.s*Math.min(1,(9-b.t)*2)*odslon(b.x,b.y,b.z))}
 for(const p of krople){const g=p.s*Math.min(1,p.t*9+.35),v=cl(Math.abs(p.vy)*.06,0,.5);put('kropla',p.x,p.y,p.z,0,0,-Math.sign(p.vx)*.4,g*(1-v*.4),g*(1+v),g)};if(S.place==='zjezd'){const t=floors.zjezd.material.map;t.offset.y=(t.offset.y-DT*1.1)%1}
 for(const p of dust){const q=p.t/p.l;put('dust',p.x,p.y,p.z,-.55,0,p.x*3,p.s*(.5+q)*(q>.6?(1-q)/.4:1)*odslon(p.x,p.y,p.z))}
 for(const f of flashes){const q=f.t/(f.l||.13);put('flash',f.x,f.y,f.z-1.6,-.55,0,f.r,f.s*(.45+.75*Math.sqrt(q))*(q>.6?(1-q)/.4:1))}
 premiaStep();if(S.sky)drawFestyn(z);grunt.visible=alejka.visible=!!S.sky;
 // lawina: podczas lotu zostaje w budynku
 S.hr=damp(S.hr??1,S.sky?0:1,S.sky?9:5,DT);
 if(CU)S.hr=ease((cut.t-FALL-.1)/.6);const rise=S.hr,gz=CU?CFG.gapStart:S.gap>0&&cam.aspect>1?S.gap*.62:S.gap; // na szerokim ekranie dół obrazu jest bliżej słonia
 
 if(rise>.02)drawHeap(z+gz,(state==='run'?S.cur||S.v:state==='over'?10*Math.max(0,1-S.over/1.1):6)*dt,heapH(),rise);else core.visible=false;
 // słoń
 if(CU)drawCut();else{const e=tobo.root,panic=S.gap<2.6&&S.ride<=0;
  if(state==='over'&&S.over>.9){const q=S.over-.9,j=q<.3?ease(q/.3)*1.15:1.15-.15*ease((q-.3)/.15);tobo.mood('guilty');tobo.pose('run',0,0);e.scale.setScalar(.62);const H=heapH();e.position.set(0,H*.9-2.1+1.15*j,z+.6);e.rotation.set(0,0,0);tobo.head.rotation.set(-.12,Math.sin(q*1.6)*.28,.12);e.visible=true}
  else{e.visible=!(state==='over'&&S.over>.28);const sl=S.ev?.k==='slide'||S.sli,turn=S.curve||0;tobo.mood(S.bonk>0||S.spin>0||S.dizzy>0?'bonk':S.ride>0||S.sli?'happy':panic||T0<.7?'panic':'run');if(sl)tobo.pose('slide',S.t);else tobo.pose('run',S.phase,S.slow>.3&&S.slowK<.2?.25:1);
   {const q=S.punch*.17;const u=Math.sin(cl((S.sq||0)/.45,0,1)*3.14);e.scale.set(.57*(1+q)*(1-.38*u),.57*(1-q*.8)*(1-.2*u),.57*(1+q*.5)*(1+.4*u))}S.yaw=damp(S.yaw||0,cl(-S.vx*.055,-.5,.5)+(S.sli?turn*-.5:turn*-1.05),10,dt);e.position.set(S.x,sl?.1:0,z+(S.bumpT>0?Math.sin(S.bumpT/.35*3.14)*.7:0));if(S.ride>0){const u=Math.min(1,S.rt/.32),p=Math.min(1,S.rt/.42),end=S.ride<2?Math.max(0,Math.sin(S.ride*15.7))*.09:0;put('ball',S.x,1,z,S.roll,0,0,(p<.6?1.22*ease(p/.6):1+.22*ease((1-p)/.4))+end);e.position.y=1.93*ease(u)+Math.sin(u*3.14)*1.1;tobo.pose('run',S.phase*1.25)}
   else if(S.hop>0){const u=1-S.hop/HOP,g=u<.25?1+.22*ease(u/.25):1.22*(1-ease((u-.25)/.3));if(g>.02)put('ball',S.x,1,z,S.roll,u*14,0,g);const w=cl((u-.1)/.9,0,1);e.position.y=1.93*(1-w*w)+Math.sin(w*3.14)*1.25;tobo.pose('fall',S.t*.5)}if(S.sky){const u=S.ft,mach=u<1.7?1:.25+.75*Math.max(0,Math.sin(u*1.35))**6;tobo.mood(u<1.1||mach>.8?'panic':'happy');tobo.pose(u<.8?'fall':'lot',S.t,mach);e.position.y=.5+S.fy+S.y0*Math.exp(-u*5);e.scale.setScalar(.57)}else if(S.fy)e.position.y+=S.fy;const wob=S.sky?Math.sin(S.ft*2.7)*.09:S.ride>0?Math.sin(S.t*7)*.09:0;if(S.spin>0){tobo.pose('fall',S.t*.6);e.position.y=.12}e.rotation.set((S.dip?-.12*S.dip:0)+(S.spin>0?Math.sin(S.ang*.8)*.2:0),Math.PI+S.yaw+S.ang,(S.spin>0?Math.cos(S.ang*.8)*.2:0)+(S.dizzy>0?Math.sin(S.dizzy*14)*.16:0)+cl(S.vx*(S.sky?.055:.02),S.sky?-.5:-.2,S.sky?.5:.2)+turn*.22+wob+(S.bonk>0?Math.sin(S.bonk*22)*.12:0));
   // zderzenie w locie: Tobo się spłaszcza i zachwieje. Triki obracają go wokół brzucha, a nie wokół stóp
   if(S.sky){const k=S.szok||0,w=Math.sin(k*9)*k,q=S.trik;e.scale.set(.57*(1+.2*k*k),.57*(1-.14*k*k),.57*(1-.1*k));e.rotation.x+=w*.3;e.rotation.z+=w*.12;if(q){const u=q.t/TRIK,a=6.2832*(u<.5?2*u*u:1-2*(1-u)*(1-u)),h=TC-.5;if(q.k==='sruba'){e.rotation.y+=a;e.position.y+=Math.sin(u*3.14)*.7}else if(q.k==='beczka'){e.rotation.z+=q.dir*a;e.position.x-=h*Math.sin(q.dir*a);e.position.y+=h*(1-Math.cos(a))+Math.sin(u*3.14)*.25}else{e.rotation.x+=a;e.position.y+=h*(1-Math.cos(a))+Math.sin(u*3.14)*1.1;e.position.z-=h*Math.sin(a)}}
    if(S.lat>0){const u=1-S.lat/.34;put('latawiec',S.x+(S.latQ||1)*.45+Math.sin(u*40)*.12,TC+S.fy+.55+u*.5,z-1.05+u*.5,-.2-u*.9,0,Math.sin(u*30)*.2,1.35)}}
   const back=!S.sky&&(panic||(S.t%9>7.6&&S.ride<=0)||T0<.5);S.look=damp(S.look||0,S.bonk>0?0:back?(S.x>0?-1.75:1.75):0,8,dt);tobo.head.rotation.set(S.ride>0?-.12:-.02,S.look,S.bonk>0?Math.sin(S.bonk*16)*.3:0)}}
 if(gate){for(const{F,k}of gate.slots){F.f.position.y=-gate.sink;if(gate.done)F.f.rotation.x=-Math.min(.5,gate.sink*.1);if(!F.zam)for(const h of F.lv)h.rotation.y=damp(h.rotation.y,h.userData.q*(gate.d-S.d<11?1.75:.35),9,dt);if(k==='los'||k==='zjezd')F.top.rotation.y=Math.sin(S.t*3)*.5;}}
 for(const k in pools){const p=pools[k],M=p.m.instanceMatrix;p.near=p.c;if(p.f){M.array.set(p.f*16===p.far.length?p.far:p.far.subarray(0,p.f*16),p.c*16);p.c+=p.f}p.m.count=p.c;p.m.visible=p.c>0;if(p.c){M.clearUpdateRanges();M.addUpdateRange(0,p.c*16);M.needsUpdate=true}}
 // kolor powietrza
 swiatlo(dt); const fc=FC.set(widok&&GLAB[S.place]||P.fog);if(S.rush>0&&S.ride<=0&&state==='run')fc.lerp(RC,.55);if(S.alarm&&state==='run')fc.lerp(AC,.3+.2*Math.sin(S.alarm*4.2));sc.fog.color.lerp(fc,1-Math.exp(-3*dt));sc.background.copy(sc.fog.color);
 // kamera
 const land=cam.aspect>1?1:0,nk=widok*(1-(S.cs||0)),ky=mixf(9.6,land?6.5:7,nk),kz=mixf(13.2,land?11.6:11,nk);
 if(CU){const q=ease((cut.t-FALL-.13)/.7);cp.set(mixf(.1,0,q),mixf(4.3,widok?ky:8.4,q),mixf(land?11.5:13,widok?kz:12.8,q));ct.set(mixf(.15,0,q),mixf(land?3.1:2.6,1.3,q),mixf(1,-4,q));CP.copy(cp);CL.copy(ct)}
 else if(state==='over'&&S.over>.3){cp.set(0,heapH()+2.5,z+(land?9:10.5));ct.set(0,heapH()+(land?-.6:-2.6),z);const k=1-Math.exp(-5*dt);CP.lerp(cp,k);CL.lerp(ct,k)}
 else{const rg=S.rg=damp(S.rg||0,S.ride>0?1:0,5,dt),dp=S.dip||0;cp.set(S.x*mixf(.42,.66,nk),ky+rg*mixf(.9,.7,nk)-dp*mixf(1.2,.6,nk),z+kz+rg*1);ct.set(S.x*mixf(.34,.6,nk)+(S.curve||0)*mixf(1.9,.7,nk),mixf(1,land?1.9:1.1,nk)-dp*.4,z-mixf(5.6,land?6.5:5.5,nk));{const q=S.cs=damp(S.cs||0,S.sky?1:0,2.5,dt);cp.y+=(S.fy||0)*.4-q*1.3;cp.z+=q*.8;ct.y+=q*1.2+(S.fy||0)*.3}const k=T0<.9?1-Math.exp(-7*dt):1;const oz=CP.z;CP.lerp(cp,k);CL.lerp(ct,k);if(T0<.9){CP.z=mixf(oz-(S.cur||0)*dt,cp.z,1-Math.exp(-7*dt));CL.z=mixf(CL.z,ct.z,.4)}}
 shake*=Math.exp(-6*dt);shT+=dt;shS=damp(shS,Math.min(shake,.3),30,dt);cam.position.copy(CP).add(VS.set(Math.sin(shT*47)*shS*.55,Math.sin(shT*61+1)*shS*.8,0));cam.up.set(Math.sin((S.curve||0)*mixf(.07,.02,nk)+(S.cs||0)*cl((S.vx||0)*.012,-.09,.09)),1,0);cam.lookAt(CL);
 sun.position.set(-7+3.4*swk,17+2*swk,z+5-5.5*swk);sun.target.position.set(0,0,z-4);
 niebo.visible=!!(widok||S.sky);niebo.position.set(cam.position.x,cam.position.y-50*swk-(1-swk)*mixf(64,57,S.cs||0),cam.position.z);if(state==='run'&&!paused)niebo.rotation.y+=bend.value.x*2*(S.cur||S.v)*dt*.6+dt*.0015;
 $('hud').style.opacity=CU||$('end').classList.contains('on')||state==='over'&&S.over>.8?0:1;drawHud();zadBieg();popStep(dt);{const q=state==='run'?cl(1-S.gap/3,0,1)*.9:0,d=$('danger');d.style.opacity=q;d.style.visibility=q>.01?'visible':'hidden'}$('hint').style.opacity=state==='run'&&S.hint>0&&!S.moved?1:0;nope=Math.max(0,nope-dt);$('tap').style.opacity=state==='run'&&(S.tip>0&&S.balls||S.sky&&trikN<2&&!S.fl.trik&&!S.trik&&S.ft>1.5&&S.ft<5.5)?1:0;
 // szerszy obraz przy większej prędkości
 const fk=state==='run'?cl(((S.cur||S.v)/S.v-1)*26,0,widok?5:9):0;S.fov=damp(S.fov||0,fk,5,dt);cam.fov=baseFov+S.fov;cam.updateProjectionMatrix();
 ren.render(sc,cam)}
// w przytulnym widoku koniec korytarza ginie w cieple, ale w cieniu: światło ma padać z góry
const GLAB={sklep:'#a8713f',bank:'#7fa88d',muzeum:'#917bad'};
const FC=new T.Color,RC=new T.Color('#ff9aa8'),AC=new T.Color('#ff7a6e');
// rzeczy, które wpadają między kamerę a Tobo, maleją, żeby zawsze było go widać
// nowe rzeczy pojawiają się 78 m przed Tobo; rosną od zera, żeby bez mgły nic nie wyskakiwało
const wyl=d=>{const q=(S.d+78-d)/13;return q>=1?1:q<=0?.001:q*(2-q)};
let SX=0,SY=0,SK=0;function odslon(x,y,z){if(!SK)return 1;const dz=z+S.d;if(dz<.4||dz>12)return 1;const f=dz/SK,u=x-(SX+(CP.x-SX)*f),v=y-(SY+(CP.y-SY)*f),q=(Math.hypot(u,v*.85)-1.25*(1-f))/.9;return q>=1?1:Math.max(.16,q)}
function popStep(dt){const tb=VP.set(SX,SY+.4,-S.d).project(cam),tpx=(tb.x+1)/2*innerWidth,tpy=(1-tb.y)/2*innerHeight;for(const p of pops){p.t+=dt;VP.set(p.x,p.y+p.t*1.5,-Math.max(p.d,S.d-1)).project(cam);let px=(VP.x+1)/2*innerWidth,py=(1-VP.y)/2*innerHeight;p.b??=px<tpx&&tpx>170||tpx>innerWidth-170?-1:1;if(py>tpy-95)px=p.b<0?Math.min(px,tpx-105):Math.max(px,tpx+105);px=cl(px,58,innerWidth-58);if(Math.abs(px-tpx)<95)py=Math.min(py,tpy-95);p.e.style.transform=`translate(${px}px,${py}px) translate(-50%,-50%) rotate(${p.a}deg) scale(${p.t<.09?p.t*13:Math.max(1,1.17-(p.t-.09)*2)})`;p.e.style.opacity=cl((.9-p.t)*4,0,1)}pops=pops.filter(p=>p.t<.9||(p.e.remove(),0))}
let hs='',hm='',hb='',tagA=0,tagV=0;function drawHud(f){S.shown=S.sum-S.shown<2?S.sum:Math.ceil(S.shown+(S.sum-S.shown)*.3);const a=fmt(S.shown);if(a!==hs){if(a.length!==hs.length)$('sum').className=a.length>7?'d':'';$('sum').textContent=hs=a}const m=mnoz()<2?'':S.rush>0?S.rush<2.2?'x3 ':'x3':S.combo>=CFG.combo2?'x2':'';if(m!==hm||f){hm=m;if(m)$('mul').textContent=m;$('mul').className=m?m==='x3 '?'on kon':'on':'';tagV+=m?70:0}const b=S.balls;if(b!==hb||f){const up=b>hb&&hb!=='';hb=b;if(b)KU.firstChild.textContent='x'+b;KU.className=b?'on'+(up?' hop':''):''}KU.style.opacity=state==='over'?0:1;
 tagV+=((-tagA*95-tagV*3.2)+(S.vx||0)*-5)*DT+(nope>0?60*DT:0);tagA=cl(tagA+tagV*DT,-9,9);TAG.style.transform=`rotate(${tagA.toFixed(2)}deg)`}
const KU=$('kule'),TAG=$('tag');KU.addEventListener('animationend',()=>KU.classList.remove('hop'));

// ================= STEROWANIE I EKRANY =================
let drag=null,taps=new Map,lastTap=-1e9;
// krótkie stuknięcie bez przesuwania; drugie w ciągu 0,33 s uruchamia kulę. Można też stukać drugim palcem, gdy pierwszy steruje.
cv.addEventListener('pointerdown',e=>{snd.init();ac?.resume?.();const n=performance.now();if(n-lastTap<330){lastTap=-1e9;useBall()}else taps.set(e.pointerId,{t:n,x:e.clientX,y:e.clientY});if(!drag)drag={id:e.pointerId,x:e.clientX};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||state!=='run')return;const w=Math.min(innerWidth,innerHeight*.62);S.tx=cl(S.tx+(e.clientX-drag.x)/w*13,-CFG.limit,CFG.limit);if(Math.abs(e.clientX-drag.x)>2)S.moved=1;drag.x=e.clientX});
const up=e=>{const p=taps.get(e.pointerId),n=performance.now();taps.delete(e.pointerId);if(e.type==='pointerup'&&p&&n-p.t<230&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<16)lastTap=n;if(drag?.id===e.pointerId)drag=null};for(const n of['pointerup','pointercancel'])cv.addEventListener(n,up);document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{snd.init();ac?.resume?.();keys[e.key]=1;if(/^Arrow[LR]|^[adAD]$/.test(e.key)&&S)S.moved=1;if(/^Arrow| /.test(e.key))e.preventDefault();if(e.repeat)return;if((e.key===' '||e.key==='Enter')&&state==='menu'){e.preventDefault();start()}else if((e.key===' '||e.key==='Enter')&&$('end').classList.contains('on')){e.preventDefault();again()}else if(e.key===' ')useBall();else if(e.key==='Escape'||e.key==='p')paused?resume():pause()});addEventListener('keyup',e=>keys[e.key]=0);addEventListener('blur',()=>{keys={}});
let paused=false;function pause(){if(state!=='run'&&state!=='cut')return;paused=true;S.pz++;if(rum)rum.gain.value=0;zadShow('zads');$('stop').classList.add('on')}function resume(){paused=false;last=performance.now();$('stop').classList.remove('on')}
function toMenu(){if(state==='run'){runda('menu');bank()}paused=false;$('stop').classList.remove('on');stop=shake=0;flashes=[];makeHeap();tobo.root.visible=true;last=performance.now();startCut()}
function again(){$('end').classList.remove('on');$('hud').style.opacity=1;$('pause').style.display='';reset();makeHeap();state='run';T0=.9;S.hint=0;S.gap=3.4;tobo.root.visible=true;CP.set(0,widok?7:9.6,widok?11:13.2);CL.set(0,1,-5.6)}
$('start').onclick=start;$('again').onclick=()=>{snd.init();ac?.resume?.();again()};$('pause').onclick=pause;$('resume').onclick=resume;$('domenu').onclick=toMenu;document.addEventListener('visibilitychange',()=>document.hidden&&pause());
const seg=(id,get,set)=>{const b=[...$(id).children],u=()=>b.forEach((x,i)=>x.setAttribute('aria-pressed',i===get()));b.forEach((x,i)=>x.onclick=()=>{set(i);u()});u()};seg('wid',()=>1-widok,i=>{widok=1-i;save('tnj-widok',widok);fit();view(0)});seg('fx',()=>fx,i=>{fx=i;save('tnj-efekty',i)});seg('snd',()=>sndOn?musOn?0:1:2,i=>{sndOn=i<2;musOn=i===0;save('tnj-dzwiek',sndOn?1:0);save('tnj-muzyka',musOn?1:0);if(sndOn)snd.init()});

// ================= PĘTLA =================
// avg: średni czas klatki. Krok gry jest wygładzony, więc pojedyncza spóźniona klatka nie szarpie obrazem.
let avg=1/60,sdt=1/60,debt=0,slowN=0,light=0,fc=0,proba=null,staly=0;function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(paused||document.hidden||window.tnjStop){if(mg)mg.gain.value=0;return}
 if(!(raw>0))return; // pierwsza klatka po pauzie może mieć zerową długość
 const rd=Math.min(.05,raw);if(state==='run'&&raw<1){S.kl++;S.klT+=raw;if(raw>.05)S.zac++}if(raw<.1){avg+=(rd-avg)*.04;slowN=avg>.0195?slowN+1:0}
 // Jeśli telefon stale nie nadąża, gra robi próbę: prostsze cienie i mniejsza ostrość. Gdy to nic nie daje, klatki ogranicza sam telefon
 // (na przykład tryb niskiego zużycia energii), więc pełna grafika wraca i gra już jej nie rusza.
 if(slowN>50&&!staly){slowN=0;if(!proba){proba={avg,dpr,light,n:0};light=1;dpr=Math.max(1.25,Math.min(dpr,1.5));fit();avg=1/60}else if(avg>proba.avg*.85){dpr=proba.dpr;light=proba.light;ren.shadowMap.autoUpdate=!light;fit();staly=1}else{proba=null;avg=1/60;if(dpr>1.25){dpr=1.25;fit()}else staly=1;save('tnj-ostrosc2',dpr)}}else if(proba&&!staly&&++proba.n>240){proba=null;save('tnj-ostrosc2',dpr)}
 if(light){ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=(++fc&1)===0}
 sdt+=(rd-sdt)*.25;let dt=sdt+cl(debt,-.002,.002);debt=cl(debt+rd-dt,-.05,.05);
 if(stop>0){stop-=dt;dt*=.45}step(dt);view(dt);musStep(dt)}
try{await Promise.all([document.fonts.load('40px Szyld','BANK'),document.fonts.load('40px Szyld','zł'),document.fonts.load('18px Kasa','aż')])}catch{}
buildFacades();makeHeap();fit();startCut();
// rozgrzewka: wszystko raz narysować, żeby gra nie szarpnęła w trakcie
for(const k in facades)facades[k].f.visible=true;for(const k in pools){pools[k].m.count=1;pools[k].m.visible=true;pools[k].m.setMatrixAt(0,Z4)}for(const k in floors)floors[k].visible=true;grunt.visible=alejka.visible=true;tobo.glide(true);ren.compile(sc,cam);ren.render(sc,cam);grunt.visible=alejka.visible=false;tobo.glide(false);for(const k in facades)facades[k].f.visible=false;
view(0);if(DANE.klucz){$('odane').style.display='flex';$('nrg').textContent=nrG?'numer '+nrG:'';seg('dane',()=>zgoda==='1'?0:1,i=>ustawZgode(i===0));const z=$('zgoda');if(zgoda===null)z.classList.add('on');else oGrze();for(const[i,t]of[['zgtak',1],['zgnie',0]])$(i).onclick=()=>{ustawZgode(t);z.classList.remove('on');[...$('dane').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===(t?0:1)))};addEventListener('online',wyslij);addEventListener('pagehide',()=>{if(state==='run')runda('zamknieta')})}
window.tnj={cut:()=>cut,get lacznie(){return lacznie},set lacznie(v){lacznie=v},get S(){return S},get state(){return state},CFG,step,view,ren,again,items:()=>items,startCut,start,pause,resume,toMenu,useBall,setFx:i=>fx=i,gate:()=>gate,cam,pools,tobo,zad:()=>zad,S_bag:b=>S.bag=b,showGate,hideGate,room};
requestAnimationFrame(()=>{$('load').style.opacity=0;setTimeout(()=>$('load').remove(),260);last=performance.now();requestAnimationFrame(frame)});
