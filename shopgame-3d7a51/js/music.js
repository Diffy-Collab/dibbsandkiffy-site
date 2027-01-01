// The soundtrack. Two players take turns, so one song can fade out while the next fades in. Each song picks up where it left off.
import * as Z from './sim.js?v=20261231221312';
const KEY='tuppenny_music_v1',LV=[0,.28,.6],NAME=['off','soft','full'];let lvl=2;try{const s=localStorage.getItem(KEY);if(s!=null&&LV[+s]!=null)lvl=+s}catch(e){}
export const musicName=()=>NAME[lvl];export function cycle(){lvl=(lvl+2)%3;try{localStorage.setItem(KEY,lvl)}catch(e){}if(master)master.gain.value=LV[lvl];if(!lvl)P.forEach(p=>p.a.pause());else if(cur)cur.a.play().catch(()=>{})}
let c,master,P=[],cur=null,at=-1e9,clock=0,once=null,cal=0,fail=0;const pos={};
// sounds may only start from a tap, so both players are opened on the first one
export function wake(){if(c){if(c.state==='suspended'&&!document.hidden)c.resume()?.catch?.(()=>{});return}try{c=new (window.AudioContext||window.webkitAudioContext)();master=c.createGain();master.gain.value=LV[lvl];master.connect(c.destination);
  for(let i=0;i<2;i++){const a=new Audio(),g=c.createGain();a.preload='auto';g.gain.value=0;c.createMediaElementSource(a).connect(g).connect(master);const p={a,g,k:null,t:0};a.addEventListener('ended',()=>done(p));a.addEventListener('error',()=>{if(p.k)fail++});P.push(p)}}catch(e){c=null}}
function done(p){pos[p.k]=0;if(once===p.k)once=null;if(p===cur){if(p.k==='doors'||p.k==='window'){cal^=1;at=-1e9}else if(p.k===want()){p.a.currentTime=0;p.a.play().catch(()=>{})}else at=-1e9}}
const fade=(p,v,s)=>{const g=p.g.gain,t=c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)};
function go(k,s){const n=P.find(p=>p!==cur)||P[0];if(cur){const o=cur;pos[o.k]=o.a.currentTime;fade(o,0,s);o.stop=clock+s+.1}n.k=k;n.stop=0;n.a.src='music/'+k+'.mp3';const t=pos[k]||0;n.a.addEventListener('loadedmetadata',()=>{if(t&&t<n.a.duration-8)n.a.currentTime=t},{once:true});n.g.gain.cancelScheduledValues(c.currentTime);n.g.gain.setValueAtTime(0,c.currentTime);fade(n,1,s);if(lvl)n.a.play().catch(()=>{});cur=n;at=clock}
let title=true;
export function want(){const S=Z.S,L=Z.L;if(title)return'theme';if(once)return once;if(Z.V||S.z>Z.N+1.4)return'street';if(S.phase==='day'){if(L.rushOn!=null&&L.t-L.rushOn<Z.dayLen()*.25)return'rush';return S.feud!=null||S.war?'feud':cal?'window':'doors'}return Z.debtOn()&&S.paidDay!==Z.dueDay()&&Z.dueDay()-S.day<=1&&S.coins<Z.owed()?'pennies':'night'}
// one-time moments: 'hands' when you take over a rival, 'top' when you reach number one or the year turns
export const moment=k=>{pos[k]=0;once=k;at=-1e9};
export function tick(dt,onTitle){if(!c)return;clock=performance.now()/1000;title=onTitle;for(const p of P)if(p.stop&&clock>p.stop){p.stop=0;if(p!==cur)p.a.pause()}if(!Z.S||P.some(p=>p!==cur&&p.stop))return;const k=want();if(cur?.k===k)return;const hold=k==='theme'||cur?.k==='theme'||k===once?0:k==='rush'||k==='pennies'?5:k==='street'||cur?.k==='street'?4:12;if(clock-at>=hold||!cur)go(k,k==='rush'||k===once?1.1:2.2)}
document.addEventListener('visibilitychange',()=>{if(!c)return;if(document.hidden)c.suspend()?.catch?.(()=>{});else c.resume()?.catch?.(()=>{});if(cur&&lvl)document.hidden?cur.a.pause():cur.a.play().catch(()=>{})});
export const state=()=>({k:cur?.k,t:cur?.a.currentTime,paused:cur?.a.paused,ctx:c?.state,fail,gain:cur?.g.gain.value});
