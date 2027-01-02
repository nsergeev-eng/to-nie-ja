// Rozpakowuje modele z Baku do takich samych geometrii, jakie tworzy Build w models.js (position, normal, uv w atlasie, gl).
// Użycie w models.js, na końcu makeProps():  wstawBaku(o,{REC,AH,uvOf});
import * as T from 'three';
import D from './baku-data.js';
const dec=(s,C)=>{const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return new C(u.buffer)};
export function bakuGeo(k,{REC,AH,uvOf}){const d=D[k],p=dec(d.p,Int16Array),n=dec(d.n,Int8Array),l=dec(d.l,Uint8Array),w=d.u&&dec(d.u,Uint16Array),c=p.length/3,P=new Float32Array(p.length),N=new Float32Array(p.length),U=new Float32Array(c*2),G=new Float32Array(c);
 for(let i=0;i<p.length;i++){P[i]=p[i]/32767*d.m;N[i]=n[i]/127}for(let i=0;i<c;i++)G[i]=l[i]/25;
 let v=0,q=0;for(const[m,ile,wz]of d.g){if(!wz&&!uvOf[m])throw Error('brak koloru '+m);for(let i=0;i<ile;i++,v++){if(wz){const[X,Y,W]=REC[m];U[v*2]=(X+W*(.004+.992*w[q++]/65535))/1024;U[v*2+1]=1-(Y+256*(.01+.98*(1-w[q++]/65535)))/AH}else{U[v*2]=uvOf[m][0];U[v*2+1]=uvOf[m][1]}}}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('gl',new T.BufferAttribute(G,1));g.setIndex(new T.BufferAttribute(dec(d.i,Uint16Array),1));return g}
export const bakuNazwy=Object.keys(D);
export function wstawBaku(o,A){for(const k of bakuNazwy){const n=k==='skarbonka'?'pig':k;if(o[n])o[n]=bakuGeo(k,A)}return o}
