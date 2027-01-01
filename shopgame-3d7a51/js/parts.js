// Menu furniture: wood boards, awnings, shelves and signs, made from the same models and paint as the town.
import {T,Kit,INK,WOOD,CLOTH,METAL,SM,hash,shade} from './art.js?v=20261231210222';import {flat} from './thumbs.js?v=20261231210222';
const M=k=>new T.Mesh(k.build(),INK),nail=(k,x,y)=>k.sph(.035,.035,.03,'#ffc23d',METAL,{p:[x,y,.14]});
export function parts(R,set){R.setPixelRatio(1);R.setSize(1024,768,false);
  {const k=new Kit();for(let i=0;i<8;i++)k.box(4,.47,.1,shade('#2f9a93',.86+.22*hash(i*3)),WOOD,{p:[0,-1.68+i*.48,0],b:.03});for(const s of [-1,1]){k.box(.3,4.1,.2,'#ffcf8c',WOOD,{p:[s*1.86,0,.04],b:.06});k.box(4.05,.3,.22,'#ffd79a',WOOD,{p:[0,s*1.86,.05],b:.06});for(const q of [-1,1])nail(k,s*1.86,q*1.86)}set('board',flat(R,M(k),4.12,4.12,512,512))}
  {const k=new Kit();for(let i=0;i<12;i++){const c=i%2?'#fff6e6':'#ff6f5e',x=-3.85+i*.7;k.box(.7,.75,.12,c,CLOTH,{p:[x,.16,0],b:.03,ink:.6});k.cyl(.35,.35,.12,c,CLOTH,{p:[x,-.2,0],r:[1.57,0,0],n:22,ink:.6})}k.box(8.5,.18,.24,'#ffd79a',WOOD,{p:[0,.52,.06],b:.05});set('awning',flat(R,M(k),8.4,1.24,1000,148))}
  {const k=new Kit();k.box(3,.17,.3,'#ffd08a',WOOD,{p:[0,0,0],b:.04});k.box(3,.06,.1,'#d98a5a',WOOD,{p:[0,-.1,.1],b:.01,ink:0});set('shelf',flat(R,M(k),2.9,.32,600,66))}
  for(const [n,c,e] of [['red','#ff6458','#fff0dc'],['sun','#ffcb4a','#fff6e0'],['mint','#54c9b4','#fff6e0'],['wood','#f3b878','#8a4a63'],['ink','#4d3a78','#ffd79a']]){const k=new Kit();k.box(3,1,.12,e,WOOD,{p:[0,0,0],b:.12});k.box(2.8,.8,.17,c,WOOD,{p:[0,0,.02],b:.07,ink:.5});for(const s of [-1,1])nail(k,s*1.28,0);set('s-'+n,flat(R,M(k),3.12,1.12,468,168))}
}
