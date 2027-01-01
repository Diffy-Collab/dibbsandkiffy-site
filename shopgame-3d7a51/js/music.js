// The soundtrack. Two players take turns, so one song can fade out while the next fades in. Each song picks up where it left off.
import * as Z from './sim.js?v=20270101172635';import {wx} from './world.js?v=20270101172635';
const KEY='tuppenny_music_v1',LV=[0,.28,.6],NAME=['off','soft','full'];let lvl=2;try{const s=localStorage.getItem(KEY);if(s!=null&&LV[+s]!=null)lvl=+s}catch(e){}
export const musicName=()=>NAME[lvl];export function cycle(){lvl=(lvl+2)%3;try{localStorage.setItem(KEY,lvl)}catch(e){}if(master)master.gain.value=LV[lvl];if(!lvl)P.forEach(p=>p.a.pause());else if(cur)cur.a.play().catch(()=>{})}
let c,master,P=[],cur=null,at=-1e9,clock=0,once=null,fail=0;const pos={};
// sounds may only start from a tap, so both players are opened on the first one
export function wake(){if(c){if(c.state==='suspended'&&!document.hidden)c.resume()?.catch?.(()=>{});return}try{c=new (window.AudioContext||window.webkitAudioContext)();master=c.createGain();master.gain.value=LV[lvl];master.connect(c.destination);
  for(let i=0;i<2;i++){const a=new Audio(),g=c.createGain();a.preload='auto';g.gain.value=0;c.createMediaElementSource(a).connect(g).connect(master);const p={a,g,k:null,t:0};a.addEventListener('ended',()=>done(p));a.addEventListener('error',()=>{if(p.k)fail++});P.push(p)}}catch(e){c=null}}
// Each part of the game has its own stack of songs. A stack plays right through, shuffled, before anything comes round again
export const SONGS={theme:'The Caper',doors:'Doors Open',window:'Window Shopping',fresh:'Fresh Stock',drawer:'Button Drawer',almonds:'Sugared Almonds',regulars:'The Regulars',haggler:'The Haggler',tuesday:'Slow Tuesday',rain:'Rain on the Awning',snow:'Snow on the Quay',awnings:'Striped Awnings',harvest:'Harvest Market',street:'Casing the Street',stroll:'Quayside Stroll',bridge:'The Floating Bridge',boats:'Fruit Boats',night:'After Hours',lamp:'Lamplighter',candle:'Ledger by Candlelight',rush:'Midday Rush',feud:'The Feud',pennies:'Counting Pennies',top:'Top of the Street',hands:'Sign Changes Hands'};
const SEASON=[null,'awnings','harvest','snow'],stack={day:()=>['doors','window','fresh','drawer','almonds','regulars','haggler','tuesday',SEASON[Z.season()]].filter(Boolean),street:()=>['street','stroll','bridge',...(Z.boatsIn()?['boats']:[])],night:()=>['night','lamp','candle']},bag={},now={};
const wet=()=>['rain','snow'].includes(wx(Z.S));let wetDay=0;
function deal(k){const all=stack[k]();let b=(bag[k]||[]).filter(x=>all.includes(x));if(!b.length){b=all.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}if(b.length>1&&b[0]===now[k])b.push(b.shift())}now[k]=b.shift();bag[k]=b;return now[k]}
function song(k){if(k==='day'&&wet()&&wetDay!==Z.S.day){wetDay=Z.S.day;now.day=Z.season()===3?'snow':'rain';bag.day=(bag.day||[]).filter(x=>x!==now.day)}const all=stack[k]();if(!now[k]||(!all.includes(now[k])&&!(now[k]==='rain'&&wet())))deal(k);return now[k]}
const group=k=>['day','street','night'].find(g=>now[g]===k);
function done(p){const k=p.k;pos[k]=0;if(once===k)once=null;if(p!==cur)return;const g=group(k);if(g)deal(g);if(want()===k){p.a.currentTime=0;p.a.play().catch(()=>{})}else at=-1e9}
export const nowPlaying=()=>cur&&lvl?SONGS[cur.k]:'';
// move on to another song for wherever you are
export function skip(){if(!c||title)return;const g=group(cur?.k);if(g){pos[cur.k]=0;deal(g);at=-1e9}}
const fade=(p,v,s)=>{const g=p.g.gain,t=c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)};
function go(k,s){const n=P.find(p=>p!==cur)||P[0];if(cur){const o=cur;pos[o.k]=o.a.currentTime;fade(o,0,s);o.stop=clock+s+.1}n.k=k;n.stop=0;n.a.src='music/'+k+'.mp3';const t=pos[k]||0;n.a.addEventListener('loadedmetadata',()=>{if(t&&t<n.a.duration-8)n.a.currentTime=t},{once:true});n.g.gain.cancelScheduledValues(c.currentTime);n.g.gain.setValueAtTime(0,c.currentTime);fade(n,1,s);if(lvl)n.a.play().catch(()=>{});cur=n;at=clock}
let title=true;
export function want(){const S=Z.S,L=Z.L;if(title)return'theme';if(once)return once;if(Z.V||S.z>Z.N+1.4)return song('street');if(S.phase==='day'){if(L.rushOn!=null&&L.t-L.rushOn<Z.dayLen()*.25)return'rush';return S.feud!=null||S.war?'feud':song('day')}return Z.debtOn()&&S.paidDay!==Z.dueDay()&&Z.dueDay()-S.day<=1&&S.coins<Z.owed()?'pennies':song('night')}
// one-time moments: 'hands' when you take over a rival, 'top' when you reach number one or the year turns
export const moment=k=>{pos[k]=0;once=k;at=-1e9};
export function tick(dt,onTitle){if(!c)return;clock=performance.now()/1000;title=onTitle;for(const p of P)if(p.stop&&clock>p.stop){p.stop=0;if(p!==cur)p.a.pause()}if(!Z.S||P.some(p=>p!==cur&&p.stop))return;const k=want();if(cur?.k===k)return;const hold=k==='theme'||cur?.k==='theme'||k===once?0:k==='rush'||k==='pennies'?5:['street','stroll','bridge','boats'].some(q=>q===k||q===cur?.k)?4:12;if(clock-at>=hold||!cur)go(k,k==='rush'||k===once?1.1:2.2)}
document.addEventListener('visibilitychange',()=>{if(!c)return;if(document.hidden)c.suspend()?.catch?.(()=>{});else c.resume()?.catch?.(()=>{});if(cur&&lvl)document.hidden?cur.a.pause():cur.a.play().catch(()=>{})});
export const state=()=>({k:cur?.k,t:cur?.a.currentTime,paused:cur?.a.paused,ctx:c?.state,fail,gain:cur?.g.gain.value});
