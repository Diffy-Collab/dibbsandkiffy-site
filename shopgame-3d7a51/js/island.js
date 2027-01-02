// The waterfront: curvy white-trimmed gables, the floating bridge, the fruit boats and the bench by the water.
import {T,Kit,INK,INKOUT,SM,WOOD,CLOTH,METAL,STONE,ORG,GLAZE,LEAF,shape,hash,shade} from './art.js?v=20270102124427';
import {GOODMODEL,FIXMODEL} from './models.js?v=20270102124427';
import {person,animate} from './folk.js?v=20270102124427';
import * as Z from './sim.js?v=20270102124427';
const FURRY=6,K=()=>new Kit(),N=Z.N,WT='#fff8ec';
/* ---------- island goods ---------- */
const citrus=(k,x,y,z,r,c,leaf)=>{k.sph(r,r*.94,r,c,ORG,{p:[x,y,z]});k.cyl(r*.12,r*.16,r*.16,'#6f8a3a',LEAF,{p:[x,y+r*.95,z],n:6});if(leaf)k.sph(r*.55,r*.08,r*.24,'#4fa85a',LEAF,{p:[x+r*.45,y+r*1.05,z],r:[0,.5,.25]})};
Object.assign(GOODMODEL,{
 orange(){const k=K(),c=['#f0780f','#ffa52e'];citrus(k,-.062,.062,.03,.064,c,1);citrus(k,.066,.06,.035,.062,c);citrus(k,.0,.06,-.07,.062,c);citrus(k,.004,.158,-.002,.062,c,1);return k},
 mango(){const k=K();for(const [x,y,z,r] of [[-.06,.06,.03,.3],[.07,.058,.02,-.4],[0,.056,-.07,.1],[.0,.15,0,.5]]){k.sph(.084,.06,.06,['#ff6a3c','#ffc53a'],ORG,{p:[x,y,z],r:[0,r,.12]});k.cyl(.005,.007,.03,'#6f5a3a',WOOD,{p:[x-.075*Math.cos(r),y+.04,z+.075*Math.sin(r)],n:5})}k.sph(.05,.006,.02,'#4fa85a',LEAF,{p:[.02,.215,0],r:[0,.4,.2]});return k},
 coconut(){const k=K();for(const [x,z] of [[-.075,-.03],[.07,-.06]]){k.sph(.085,.085,.085,['#6b4430','#94664a'],FURRY,{p:[x,.083,z]});for(let i=0;i<3;i++)k.sph(.011,.011,.006,'#33204d',SM,{p:[x+Math.cos(i*2.1)*.026,.1+Math.sin(i*2.1)*.026,z+.08]})}k.lat([[0,0],[.05,.008],[.084,.05],[.088,.085],[.072,.085],[.06,.05],[0,.03]],'#8a5d42',FURRY,{p:[.0,.01,.085]});k.cyl(.07,.07,.008,'#fffaf0',GLAZE,{p:[0,.088,.085]});k.cyl(.045,.05,.01,'#dff3ee',GLAZE,{p:[0,.09,.085]});return k},
 peel(){const k=K();k.lat([[0,0],[.1,0],[.13,.05],[.138,.068],[.126,.068],[.1,.03],[0,.02]],['#3f87c8','#7fc0ee'],GLAZE);for(let i=0;i<11;i++){const a=i*2.4,r=.018+.024*Math.sqrt(i);k.tube([0,1,2,3,4,5].map(j=>{const b=a+j*.95;return[Math.cos(a)*r+Math.cos(b)*.03,.06+i*.007+j*.007,Math.sin(a)*r+Math.sin(b)*.03]}),.011,['#e4650c','#ffb03a'],ORG,{n:10,m:5,ink:.4})}return k},
 marmalade(){const k=K();k.lat([[0,0],[.084,0],[.1,.025],[.1,.125],[.084,.15],[.076,.162],[0,.162]],['#e8600c','#ffae2c'],GLAZE,{ro:.08,em:.16});for(let i=0;i<9;i++){const a=i*2.3;k.tor(.022,.0045,'#c84a08',GLAZE,{p:[Math.cos(a)*.1,.03+.1*hash(i),Math.sin(a)*.1],r:[0,1.57-a,hash(i)*3],arc:2,n:7,m:4,ink:0})}
  k.lat([[0,.214],[.05,.212],[.08,.2],[.09,.176],[.113,.146],[.106,.142],[.078,.164]],['#ff7f6e','#fff3df'],CLOTH,{sm:0});for(let i=0;i<8;i++){const a=i*.785;k.sph(.017,.006,.017,'#fff8ec',CLOTH,{p:[Math.cos(a)*.062,.208,Math.sin(a)*.062],ink:0})}k.tor(.079,.008,'#3fb5a5',CLOTH,{p:[0,.165,0],r:[1.57,0,0]});k.box(.1,.066,.008,WT,CLOTH,{p:[0,.075,.098],b:.003});k.cyl(.021,.021,.008,'#ff9a1f',ORG,{p:[0,.075,.104],r:[1.57,0,0],n:14});return k},
 cordial(){const k=K();k.lat([[0,0],[.07,0],[.082,.02],[.082,.11],[.06,.15],[.026,.175],[.024,.23],[.031,.236],[.03,.25],[0,.25]],['#1766d8','#45c3ff'],GLAZE,{ro:.06,em:.2});k.sph(.03,.034,.03,'#ffb03a',GLAZE,{p:[0,.276,0]});k.box(.09,.06,.008,WT,CLOTH,{p:[0,.07,.08],b:.003});k.cyl(.02,.02,.008,'#ff9a1f',ORG,{p:[0,.07,.086],r:[1.57,0,0],n:14});k.tor(.028,.006,'#ff7f6e',CLOTH,{p:[0,.18,0],r:[1.57,0,0]});return k}});

/* ---------- gables: half outlines from the eaves (x=1) to the middle (x=0), height 0 to 1 ---------- */
const arc=(x,y,dx,dy,out,n=9)=>Array.from({length:n},(_,i)=>{const a=i/(n-1)*1.5708;return out?[x-dx*(1-Math.cos(a)),y+dy*Math.sin(a)]:[x-dx*Math.sin(a),y+dy*(1-Math.cos(a))]});
const PROFILE=[
 [[1,0],[1,.12],...arc(.9,.13,.27,.36),[.63,.53],...arc(.54,.54,.2,.24),[.34,.82],...arc(.34,.83,.34,.17,1)],
 [[1,0],[1,.14],...arc(.95,.15,.31,.3,1),[.64,.49],...arc(.57,.49,.25,.27,1),[.32,.8],...arc(.27,.8,.27,.2,1)],
 [[1,0],[1,.1],...arc(.92,.11,.5,.6),[.42,.75],[.5,.76],[.5,.8],[0,1]],
 [[1,0],[1,.13],...arc(.93,.14,.2,.2),[.73,.38],...arc(.7,.39,.28,.3,1),[.42,.72],...arc(.36,.72,.36,.28,1)]];
export function gable(k,w,d,h,c,seed){const P=PROFILE[seed%4],G=w*.5+.1,H=w*.54,mk=(ox,oy)=>{const r=P.map(([x,y])=>[x?x*G+ox:0,y*H+(y?oy:0)]);return shape([...r,...r.slice(0,-1).reverse().map(([x,y])=>[-x,y])])};const z=d/2-.02;
 k.ext(mk(.13,.15),.24,WT,SM,{p:[0,h,z],b:.02});k.ext(mk(-.05,-.03),.36,c,STONE,{p:[0,h,z],b:.01,k:1,ink:.3});
 // scrolls where the curves meet, a round window and a little crown
 const st=P.filter(([x,y],i)=>i&&i<P.length-1&&P[i+1][0]!==x&&P[i-1][0]===x||(i&&P[i-1]&&Math.abs(P[i-1][1]-y)<.02&&P[i-1][0]!==x&&x>.3)).slice(0,3);for(const [x,y] of st)for(const s of [-1,1]){k.sph(.13,.13,.1,WT,SM,{p:[s*(x*G+.06),h+y*H+.14,z+.04]})}
 k.cyl(.36,.36,.1,WT,SM,{p:[0,h+H*.42,z+.17],r:[1.57,0,0],n:22});k.cyl(.26,.26,.13,'#ffe08a',GLAZE,{p:[0,h+H*.42,z+.17],r:[1.57,0,0],em:.35,ao:0,n:22});k.box(.035,.52,.15,WT,SM,{p:[0,h+H*.42,z+.17],ink:0});k.box(.52,.035,.15,WT,SM,{p:[0,h+H*.42,z+.17],ink:0});
 k.box(w+.3,.17,.22,WT,SM,{p:[0,h,z+.16],b:.05});
 k.lat([[0,0],[.13,0],[.07,.07],[.12,.17],[.05,.27],[0,.4]],WT,SM,{p:[0,h+H+.13,z]});return k}
/* ---------- the floating bridge ---------- */
const BL=12,BW=2.3,HX=Z.BX+BW/2,HZ=N+5.28;
function bridgeKit(){const k=K(),x0=-BW/2;for(let i=0;i<6;i++){const z=1.1+i*2.05;k.ext(shape([[-1.5,.3],[-1.2,-.16],[1.2,-.16],[1.5,.3]]),.8,['#ff7f6e','#3fb5a5','#4f9fd8','#ffc94f','#a892ea','#ff9a52'][i],WOOD,{p:[x0,-.34,z],b:.08});k.box(3,.08,.95,WT,WOOD,{p:[x0,-.03,z]})}
 for(let i=0;i<BL/.3;i++)k.box(BW,.09,.27,['#f0b878','#e5a768','#f8c98c','#eab276'][Math.floor(hash(i*3)*4)],WOOD,{p:[x0,.03,.16+i*.3],b:.015,ink:.4,ao:0});for(const s of [-1,1]){const x=x0+s*(BW/2-.04);k.box(.12,.12,BL,WT,WOOD,{p:[x,.1,BL/2],b:.03});k.box(.07,.07,BL,WT,WOOD,{p:[x,.68,BL/2],b:.02});for(let i=0;i<=10;i++)k.box(.08,.62,.08,i%2?WT:'#4f9fd8',WOOD,{p:[x,.38,.1+i*(BL-.2)/10],b:.015})}
 for(let i=0;i<5;i++){const z=.5+i*2.7,R=BW/2+.02,pt=a=>[x0-Math.cos(a)*R,.95+Math.sin(a)*1.5,z],l=[[x0-R,.05,z]];for(let j=0;j<=10;j++)l.push(pt(j/10*Math.PI));l.push([x0+R,.05,z]);k.tube(l,.055,['#4f9fd8','#bfe2fb'],METAL,{n:36});for(let j=1;j<12;j++){const p=pt(j/12*Math.PI);k.sph(.085,.085,.085,['#ffd23d','#ff7f6e','#5cc0b2','#ff9fb0'][j%4],GLAZE,{p:[p[0],p[1]-.03,p[2]+.07],em:.75,ao:0,ink:.5})}}return k}
function barge(){const k=K();k.ext(shape([[-3.1,.75],[-2.8,-.2],[2.3,-.2],[3.4,.95],[2.5,.66]]),1.5,'#4f87d8',WOOD,{b:.12});k.box(5.3,.1,1.75,WT,WOOD,{p:[-.2,.66,0]});k.box(1.5,1,1.1,'#ffc94f',WOOD,{p:[-1.9,1.2,0]});k.box(1.75,.12,1.35,'#f0764f',WOOD,{p:[-1.9,1.75,0]});k.cyl(.17,.19,.7,'#ff7f6e',METAL,{p:[-1.9,2.1,0]});k.cyl(.2,.2,.13,WT,METAL,{p:[-1.9,2.3,0]});for(const s of [-1,1])for(const x of [-2.25,-1.55])k.cyl(.17,.17,.06,'#ffe9a0',GLAZE,{p:[x,1.3,s*.56],r:[1.57,0,0],em:.4});for(let i=0;i<5;i++)k.kit(FIXMODEL.crate(),{p:[-.2+(i%3)*.72,.72,-.36+(i>2?.72:0)],s:.72});for(let i=0;i<9;i++)k.kit(GOODMODEL[['orange','coconut','mango'][i%3]](),{p:[-.35+(i%5)*.38,1.02,-.4+(i>4?.7:0)],s:1.7});return k}
function fruitBoat(a){const k=K(),c=a?'#3fb5a5':'#ff7f6e',c2=a?'#ffc94f':'#4f9fd8';k.ext(shape([[-1.75,.6],[-1.45,-.14],[1.4,-.14],[2,.72],[1.45,.5]]),1.05,c,WOOD,{b:.11});k.box(3,.08,1.28,WT,WOOD,{p:[-.05,.5,0]});for(const x of [-1.15,1.05])for(const s of [-1,1])k.cyl(.035,.04,1.5,WT,WOOD,{p:[x,1.2,s*.55]});for(let i=0;i<9;i++){const x=-1.25+i*.3;k.box(.3,.035,1.45,i%2?WT:c2,CLOTH,{p:[x-.02,1.98+.1*Math.sin(i/8*3.14),0],b:.01,ink:.5});for(const s of [-1,1])k.sph(.15,.13,.02,i%2?WT:c2,CLOTH,{p:[x-.02,1.93+.1*Math.sin(i/8*3.14),s*.73],ink:.5})}
 const G=a?['mango','coconut','peel']:['orange','orange','mango'];for(let i=0;i<3;i++){k.kit(FIXMODEL.crate(),{p:[-.85+i*.76,.52,-.18],s:.74});for(let j=0;j<4;j++)k.kit(GOODMODEL[G[i]](),{p:[-1.0+i*.76+(j%2)*.3,.82,-.3+(j>>1)*.26],s:1.5})}for(let i=0;i<5;i++)k.sph(.05,.16,.05,'#ffd23d',ORG,{p:[-.95+i*.07,1.68,-.5],r:[0,0,(i-2)*.25]});return k}
function bench(){const k=K();for(const s of [-.62,.62]){k.tube([[s,0,.24],[s,.3,.26],[s,.42,.2]],.035,'#3f3a70',METAL);k.tube([[s,0,-.2],[s,.42,-.2],[s,.92,-.3]],.035,'#3f3a70',METAL);k.tube([[s,.42,.22],[s,.66,.2],[s,.66,-.22]],.03,'#3f3a70',METAL)}for(let i=0;i<4;i++)k.box(1.5,.05,.11,'#ff8f6b',WOOD,{p:[0,.44,.2-i*.13]});for(let i=0;i<3;i++)k.box(1.5,.1,.045,'#ff8f6b',WOOD,{p:[0,.6+i*.14,-.24-i*.025],r:[-.15,0,0]});
 // a small heart carved into the back, painted
 const h=[];for(let i=0;i<=24;i++){const a=i/24*6.2832;h.push([.0062*16*Math.sin(a)**3,.0062*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))])}k.ext(shape(h),.06,'#ff4f6e',GLAZE,{p:[0,.745,-.235],r:[-.15,0,0],b:.006});return k}
function heart(){const k=K(),h=[];for(let i=0;i<=24;i++){const a=i/24*6.2832;h.push([.009*16*Math.sin(a)**3,.009*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))])}k.ext(shape(h),.06,'#ff5f7e',GLAZE,{b:.02,em:.3});return k}
const M=(k,i=INKOUT)=>{const m=new T.Mesh(k.build(),i);m.castShadow=m.receiveShadow=true;return m};
// who sits on the bench: Kiffy and Dibbs, or whoever the player puts there once the shop is paid off
export const PAIR=[{sp:'penguin',coat:'#5f9a4a',hat:'bonnet',n:'Kiffy'},{sp:'penguin',coat:'#e07b2a',hat:'cap',n:'Dibbs'}];const who=()=>!Z.S?.demo&&Z.S?.bench||PAIR;
function seat(){const l=who(),k=JSON.stringify(l);if(I.tk===k)return;I.tk=k;for(const p of I.two||[])g.remove(p);I.two=l.map((o,i)=>{const x=i?.36:-.34,p=person(o);p.position.set(3.95+x,.42,N+4.2);p.rotation.z=x<0?-.09:.09;g.add(p);return p})}
export const W0={show:0};let g,I;export const MARKET=[-1.9,1.35];
export function tick(t,scene,title,up,late){if(!g){g=new T.Group();scene.add(g);I={};
  I.b=new T.Group();I.b.add(M(bridgeKit()));I.b.position.set(HX,-.06,HZ);g.add(I.b);I.barge=M(barge());I.barge.scale.setScalar(1.15);g.add(I.barge);
  // the gate: a striped pole that drops across the quay end while the bridge is away
  {const p=K();p.box(.24,1.0,.24,'#4f9fd8',WOOD,{p:[0,.5,0]});p.box(.3,.1,.3,WT,WOOD,{p:[0,1.02,0]});const m=M(p);m.position.set(Z.BX-BW/2-.25,-.04,N+4.75);g.add(m);const q=K();for(let i=0;i<8;i++)q.box(.34,.11,.11,i%2?WT:'#ff5f4e',WOOD,{p:[.17+i*.34,0,0],b:.01,ao:0});q.sph(.1,.1,.1,'#ffd23d',GLAZE,{p:[2.8,0,0],em:.5});I.pole=M(q);I.pole.position.set(Z.BX-BW/2-.25,.84,N+4.9);g.add(I.pole)}
  I.fruit=MARKET.map((x,i)=>{const o=new T.Group(),p=person({sp:i?'frog':'hedgehog',coat:i?'#ff7f6e':'#ffc94f',hat:'straw'});o.add(M(fruitBoat(i)));p.position.set(1.15,.5,.1);o.add(p);o.userData.p=p;o.position.set(x,-.44,N+6.35+i*.12);o.rotation.y=i?.05:-.04;g.add(o);return o});
  const bn=M(bench());bn.position.set(3.95,-.02,N+4.22);bn.scale.setScalar(1.08);g.add(bn);
  seat();const hk=heart().build();I.h=[0,1,2].map(()=>{const m=new T.Mesh(hk,INK);g.add(m);return m})}
 const home=title||Z.here()===Z.HOME;g.visible=home&&!up;if(!g.visible)return;
 const k=title?0:Z.swing(),b=!title&&Z.L.br;I.b.rotation.y=k*1.5;I.b.position.y=-.06+Math.sin(t*1.1)*.012*(1+k*2);const down=!title&&Z.barred()?1:0;I.pd=(I.pd??0)+(down-(I.pd??0))*.06;I.pole.rotation.z=1.45*(1-I.pd);
 const q=b&&b.p===2?(b.t-1.2)/13.2:-1;I.barge.visible=q>=0&&q<=1;if(I.barge.visible){I.barge.position.set(-16+q*44,-.3+Math.sin(t*1.4)*.05,N+10.2);I.barge.rotation.z=Math.sin(t*1.1)*.02}
 const mk=title||Z.boatsIn()||W0.show;I.fruit.forEach((o,i)=>{o.visible=mk;if(!mk)return;o.position.y=-.44+Math.sin(t*1.2+i*2)*.035;o.rotation.z=Math.sin(t*.9+i)*.02;animate(o.userData.p,t+i*3,0,{cheer:Math.sin(t*.5+i*2)>.8})});
 seat();const two=title||pair(late)||W0.show;I.two.forEach((p,i)=>{p.visible=two;if(!two)return;animate(p,t,0);p.userData.feet.forEach((f,j)=>{f.position.z=.16;f.position.y=-.04+Math.sin(t*1.7+j*1.5+i)*.02;f.rotation.x=-.5});p.userData.head.rotation.y=(i?-1:1)*(.25+.3*Math.max(0,Math.sin(t*.35)));p.userData.head.rotation.z=(i?1:-1)*.06});
 I.h.forEach((m,i)=>{const f=(t*.22+i/3)%1;m.visible=two;m.position.set(3.97+Math.sin(t*1.3+i*2)*.1,1.5+f*1.1,N+4.2);m.rotation.y=Math.sin(t+i)*.5;m.scale.setScalar(.9*Math.sin(Math.min(1,f*1.02)*3.1416)+.001)})}
// Kiffy and Dibbs take the bench every third evening, and on New Year's Eve
// never while they're out shopping: nobody can be in two places at once
export const pair=late=>!Z.V&&late&&!Z.L.folk.some(c=>c.maker)&&(Z.S.day%3===0||Z.S.bench||Z.nye());
export const clear=(x,z)=>x>Z.BX-3.4&&x<Z.BX+13||x>-5.5&&x<5;
