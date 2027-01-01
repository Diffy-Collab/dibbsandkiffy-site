// All the numbers and words of the game live here, so balance changes never touch code.
// val: what customers pay. cost: wholesale. make: recipe at a station. grow: days in a planter.
export const CATS={res:'Resources',tool:'Tools',cloth:'Clothes',food:'Food',veg:'Vegetables',home:'Household',elix:'Elixirs'};
const G=(id,n,cat,lvl,cost,val,w,x={})=>[id,{id,n,cat,lvl,cost,val,w,...x}];
export const GOODS=Object.fromEntries([
 G('apple','Apples','food',1,3,5,10),G('nails','Nails','tool',1,4,7,9,{at:'forge',make:{iron:1},time:3,out:2}),G('candle','Candles','home',1,5,8,8),
 G('wood','Firewood','res',1,3,5,8),G('bread','Bread','food',1,6,10,10,{at:'stove',make:{flour:1},time:4}),
 G('carrot','Carrots','veg',2,4,7,8,{grow:2,seed:1}),G('rope','Rope','tool',2,8,13,6),G('shirt','Shirts','cloth',3,12,20,8,{at:'loom',make:{linen:1},time:5}),
 G('eggs','Eggs','food',3,6,10,7),G('clogs','Clogs','cloth',4,15,25,7,{at:'loom',make:{wood:2},time:6}),G('potato','Potatoes','veg',4,5,9,8,{grow:2,seed:2}),
 G('iron','Iron','res',4,5,8,5),G('linen','Linen','res',4,6,10,5),G('flour','Flour','res',4,4,7,6),
 G('pot','Clay pots','home',5,16,26,6),G('horseshoe','Horseshoes','tool',6,20,33,6,{at:'forge',make:{iron:2},time:7}),G('cheese','Cheese','food',6,18,29,7),
 G('coal','Coal','res',6,5,9,5),G('herbs','Herbs','veg',7,9,15,6,{grow:1,seed:4}),G('wool','Wool','res',7,9,15,5),
 G('cabbage','Cabbages','veg',8,11,19,6,{grow:3,seed:4}),G('honey','Honey','food',8,22,36,6),G('hammer','Hammers','tool',9,30,49,6,{at:'forge',make:{iron:2,wood:1,coal:1},time:9}),
 G('stew','Vegetable stew','food',10,30,50,6,{at:'stove',make:{potato:1,carrot:1,cabbage:1},time:8}),G('herbcandle','Herb candles','home',10,26,42,5,{at:'still',make:{candle:1,herbs:1},time:7}),
 G('tea','Tea tins','food',11,34,55,5),G('leather','Leather','res',11,16,26,4),G('blanket','Blankets','cloth',12,48,78,5,{at:'loom',make:{wool:3},time:10}),
 G('pie','Apple pies','food',12,34,56,6,{at:'stove',make:{flour:1,apple:3,eggs:1},time:9}),G('tonic','Sleep tonics','elix',13,46,75,5,{at:'still',make:{herbs:2,pot:1},time:9}),
 G('lantern','Lanterns','home',14,62,100,5,{at:'forge',make:{iron:3,candle:1,coal:1},time:12}),G('honeycake','Honey cakes','food',15,56,92,5,{at:'stove',make:{flour:2,honey:1,eggs:1},time:11}),
 G('book','Books','home',16,85,138,4),G('cloak','Cloaks','cloth',17,98,160,5,{at:'loom',make:{wool:3,leather:2},time:14}),
 G('potion','Love potions','elix',18,115,188,4,{at:'still',make:{herbs:3,honey:2,pot:1},time:14}),G('musicbox','Music boxes','home',21,210,340,3),
 // island goods. boat: only the fruit boats sell them
 G('orange','Bitter oranges','food',1,5,9,7,{boat:1,use:'Three make a jar of marmalade at the stove.'}),G('mango','Mangoes','food',1,9,15,7,{boat:1}),G('coconut','Coconuts','food',1,12,20,6,{boat:1}),
 G('peel','Bitter orange peel','res',1,7,12,5,{boat:1,use:'Two go into blue cordial at the alchemy table.'}),
 G('marmalade','Orange marmalade','food',6,20,33,8,{at:'stove',make:{orange:3},time:6}),G('cordial','Blue orange cordial','elix',9,30,51,6,{at:'still',make:{peel:2,pot:1},time:8}),
]);
// buying finished goods in costs more than making them, so a workshop earns its keep
for(const g of Object.values(GOODS))if(g.make&&g.lvl>5)g.cost=Math.round(g.cost*1.2);
// appeal: how much it draws people in. slots: goods it shows, cap: how many of each. hold: extra storage.
const F=(id,n,tab,lvl,cost,w,d,x={})=>[id,{id,n,tab,lvl,cost,w,d,appeal:0,...x}];
export const FIX=Object.fromEntries([
 F('counter','Counter','sell',1,15,2,1,{only:1,appeal:3}),
 F('crate','Market crate','sell',1,14,1,1,{slots:1,cap:6,sides:1,appeal:2}),F('table','Display table','sell',1,25,2,1,{slots:2,cap:4,sides:1,appeal:4}),
 F('shelf','Tall shelf','sell',4,70,2,1,{slots:3,cap:4,appeal:6}),F('stand','Tiered stand','sell',7,95,1,1,{slots:2,cap:4,appeal:11,sides:1}),F('glass','Glass case','sell',13,320,2,1,{slots:2,cap:6,appeal:30}),
 F('pallet','Storage pallet','store',1,20,1,1,{hold:15}),F('stairs','Stairs up','store',6,300,1,2,{stairs:1,appeal:6}),F('chest','Storage chest','store',5,75,1,1,{hold:35,appeal:2}),
 F('planter','Planter','craft',2,30,1,1,{garden:1,appeal:2}),
 F('forge','Forge','craft',5,150,2,1,{station:1,appeal:10}),F('stove','Stove','craft',5,150,2,1,{station:1,appeal:10}),F('loom','Tailor\'s desk','craft',5,150,2,1,{station:1,appeal:10}),F('still','Alchemy table','craft',5,150,1,1,{station:1,appeal:10}),
 F('fern','Potted fern','decor',1,12,1,1,{appeal:5}),F('rug','Woven rug','decor',2,30,2,2,{flat:1,appeal:10}),F('flowers','Flower barrel','decor',3,40,1,1,{appeal:13}),
 F('painting','Painting','decor',3,35,1,1,{wall:1,appeal:11}),F('wreath','Berry wreath','decor',4,45,1,1,{wall:1,appeal:13}),F('lamp','Standing lamp','decor',5,70,1,1,{appeal:18}),
 F('bunting','Bunting','decor',6,65,1,1,{wall:1,appeal:16}),F('sconce','Wall lantern','decor',7,90,1,1,{wall:1,appeal:20}),F('chair','Reading chair','decor',8,130,1,1,{appeal:27}),
 F('cat','Shop cat','decor',10,220,1,1,{appeal:42}),F('hearth','Fireplace','decor',12,420,2,1,{appeal:66}),F('clock','Tall clock','decor',15,650,1,1,{appeal:85}),
]);
// Each shop grade raises the ceiling on appeal by five levels, and brings a new wall.
// Showpieces: each is sold by one shop only (from), some only to shops ranked high enough (rank).
for(const [k,v] of [
 F('boat','Rowing-boat shelf','find',1,240,2,1,{from:0,slots:3,cap:4,appeal:24}),F('spud','The Great Potato','find',1,320,2,2,{from:1,appeal:40}),F('candletree','Candle tree','find',1,380,1,1,{from:2,appeal:38}),
 F('teapot','Teapot fountain','find',1,560,2,2,{from:3,appeal:62}),F('butler','Tin butler','find',1,520,1,1,{from:4,appeal:52}),F('appletree','Indoor apple tree','find',1,640,2,2,{from:5,appeal:70}),
 F('gnome','Grumpy gnome','find',1,260,1,1,{from:7,appeal:30}),F('tank','Grand aquarium','find',1,1400,2,1,{from:8,appeal:120}),F('parrot','Rude parrot','find',1,780,1,1,{from:9,appeal:75}),
 F('train','Tabletop railway','find',1,1600,2,2,{from:11,appeal:130}),F('horse','Carousel horse','find',1,1900,2,1,{from:13,appeal:150}),F('piano','Harbor piano','find',1,2600,2,2,{from:13,appeal:190,rank:9}),F('goose','The golden goose','find',1,6000,1,1,{from:14,appeal:320,rank:4})])FIX[k]={...v,sides:1};
export const XWALLS={tartan:{n:'Tartan paper',from:6,cost:450},stars:{n:'Night-sky paper',from:12,cost:1200}};
export const XHATS={captain:{n:'Captain\'s hat',from:0,cost:150},flower:{n:'Flower crown',from:5,cost:220},wizard:{n:'Star hat',from:12,cost:600},crown:{n:'Harbor crown',from:14,cost:3000,rank:6}};
export const WALLS=[{id:'plaster',n:'Lime plaster',cost:0,lvl:1},{id:'sage',n:'Sage paint',cost:180,lvl:4},{id:'rose',n:'Rose paint',cost:600,lvl:8},{id:'stripe',n:'Striped paper',cost:1500,lvl:12},{id:'brick',n:'Old brick',cost:3500,lvl:17},{id:'blue',n:'Delft blue',cost:7000,lvl:22}];
export const FLOORS=[{id:'plank',n:'Pine boards',cost:1,lvl:1},{id:'flag',n:'Flagstones',cost:2,lvl:3},{id:'check',n:'Checker tiles',cost:4,lvl:7},{id:'walnut',n:'Dark walnut',cost:5,lvl:10},{id:'patch',n:'Patchwork floor',cost:3,lvl:1,from:10,buy:500},{id:'starry',n:'Star floor',cost:4,lvl:1,from:12,buy:900}];
export const MODES={relaxed:{n:'Relaxed',debt:0,cost:1,day:150,say:'No debt, so you can\'t lose.'},easy:{n:'Easy',debt:.7,cost:.95,day:150,say:'Small payments, longer days.'},normal:{n:'Normal',debt:1,cost:1,day:130,say:'The proper way to begin.'},hard:{n:'Hard',debt:1.4,cost:1.05,day:120,say:'Bigger payments, thinner profits.'},veryhard:{n:'Very hard',debt:1.9,cost:1.1,day:110,say:'For seasoned shopkeepers.'},creative:{n:'Creative',debt:0,cost:1,day:150,free:1,say:'Everything is free. Build away.'}};
export const PAYMENTS=20,EVERY=5;export const payment=i=>Math.round(70*Math.pow(1.21,i)/5)*5;
export const LEVELS=[0,0];for(let l=2;l<=30;l++)LEVELS[l]=LEVELS[l-1]+Math.round(28*Math.pow(l-1,1.62));
export const APPEAL=[0];for(let l=1;l<=30;l++)APPEAL[l]=APPEAL[l-1]+Math.round(9+l*4.2);
export const SEASONS=['Spring','Summer','Autumn','Winter'],SDAYS=15;
// price swings: cat or good -> multiplier on what people pay
export const SEASONAL=[{veg:.85,tool:1.15,rope:1.2,herbs:1.25},{food:1.1,shirt:1.2,cloth:.85,honey:1.2},{veg:1.2,apple:.8,pie:1.25,home:1.1},{cloth:1.25,wood:1.35,coal:1.35,veg:1.35,elix:1.2,candle:1.2}];
export const EVENTS=[{n:'Harvest feast',say:'Everyone is cooking.',up:{food:1.4,veg:1.3}},{n:'Road repairs',say:'The town needs tools.',up:{tool:1.5}},{n:'A royal visit',say:'Folk want to look their best.',up:{cloth:1.5}},{n:'Fever about',say:'Remedies are sought after.',up:{elix:1.6,herbs:1.6,honey:1.3}},{n:'Lantern night',say:'The streets glow until late.',up:{candle:1.5,lantern:1.5,herbcandle:1.5}},{n:'War in the south',say:'Metal is dear to buy, and dear to sell.',up:{tool:1.35,iron:1.5},cost:{iron:1.5,coal:1.3}},{n:'A cold snap',say:'Fires are lit early.',up:{wood:1.6,coal:1.6,blanket:1.4,cloak:1.4}},{n:'Failed crops',say:'Greens cost more at the wholesaler.',up:{veg:1.5},cost:{veg:1.4}},{n:'House-raising',say:'Neighbors are building.',up:{wood:1.4,nails:1.6,hammer:1.5,pot:1.3}}];
export const NAMES='Alda Bram Corrie Dirk Elspeth Floris Gerda Hugo Ilse Joost Katrin Lievin Maud Nico Oda Piers Rosalind Sander Tilly Ulric Vera Wouter Ysolde Zeger'.split(' ');
// Goals, in order. k: which counter to watch.
export const GOALS=[['Order 6 goods at the counter','order',6,10],['Put goods on 3 displays','shown',3,10],['Sell 8 goods','sold',8,15],['Buy a decoration','decor',1,10],['Sell to 2 people waiting at the counter','served',2,15],['Reach appeal level 2','appeal',2,20],['Buy something from a trader','trade',1,20],['Buy 2 storage pallets','pallet',2,20],['Harvest 4 vegetables','harvest',4,30],['Earn 100 shells in one day','bestday',100,30],['Enlarge the shop to 24 tiles','tiles',24,50],['Upgrade the walls','grade',1,60],['Unlock a crafting station','stations',1,60],['Sell 100 goods','sold',100,80],['Craft 10 goods','crafted',10,60],['Reach appeal level 6','appeal',6,90],['Craft something of quality III','q3',1,90],['Show 10 kinds of goods at once','kinds',10,100],['Earn 400 shells in one day','bestday',400,120],['Sell to 25 people waiting at the counter','served',25,120],['Unlock a second station','stations',2,150],['Enlarge the shop to 40 tiles','tiles',40,200],['Sell 500 goods','sold',500,250],['Reach appeal level 12','appeal',12,300],['Craft 100 goods','crafted',100,300],['Craft something of quality V','q5',1,350],['Earn 1,200 shells in one day','bestday',1200,400],['Own a shop cat','cat',1,200],['Harvest 100 vegetables','harvest',100,400],['Reach appeal level 20','appeal',20,800],['Sell 2,000 goods','sold',2000,1000],['Unlock every station','stations',4,800],['Reach shop level 30','level',30,2000],['Reach appeal level 30','appeal',30,2000]];

// The other shops on the street. cat: what they mostly sell. pol: how dear they are. lvl: how far along they start.
export const RIVALS=[['Cheap as Chaff','res',.9,1,'mouse','#a37a35','cap'],['The Second Potato','veg',.92,2,'rabbit','#5f9a4a','straw'],['Wick & Wax','home',1,2,'goose','#b06a7c','bonnet'],['The Leaky Ladle','food',.94,3,'badger','#a8433a','none'],['Clank & Daughter','tool',1.04,4,'bear','#4d5b8c','none'],['Root Cellar','veg',1.02,5,'hedgehog','#40706b','cap'],['Bolt & Button','cloth',.98,6,'fox','#76577f','scarf'],['Grumble\'s Goods','home',1.1,7,'frog','#7c7468','top'],['Moss & Mortar','elix',1.05,8,'mouse','#40706b','glasses'],['The Proud Pigeon','food',1.08,9,'goose','#3f6f86','top'],['Thrice Stitched','cloth',.95,11,'mouse','#a8433a','bonnet'],['Soot & Sons','tool',.97,13,'badger','#7c7468','cap'],['Madam Fizz','elix',1.12,15,'fox','#b06a7c','top'],['Odds & Evens','home',1.03,18,'penguin','#e07b2a','glasses'],['The Gilded Goose','cloth',1.18,22,'goose','#a37a35','top']].map(([n,cat,pol,lvl,sp,coat,hat],i)=>({id:i,n,cat,pol,lvl,look:{sp,coat,hat}}));
export const rivalTake=l=>54*Math.pow(l,1.25);
GOALS.splice(6,0,['Visit another shop on the street','visited',1,15]);GOALS.splice(16,0,['Climb to 12th on the street','rank12',1,80]);GOALS.splice(26,0,['Climb to 6th on the street','rank6',1,300]);GOALS.push(['Become the best shop on the street','rank1',1,3000]);

export const ONLY=[...Object.values(FIX).filter(f=>f.from!=null).map(f=>({k:'fix',id:f.id,n:f.n,from:f.from,cost:f.cost,rank:f.rank,appeal:f.appeal})),...Object.entries(XWALLS).map(([id,w])=>({k:'wall',id,...w})),...FLOORS.filter(f=>f.from!=null).map(f=>({k:'floor',id:f.id,n:f.n,from:f.from,cost:f.buy})),...Object.entries(XHATS).map(([id,h])=>({k:'hat',id,...h}))];
export const FOLK={
 bramble:{n:'Bramble',sp:'badger',job:'beekeeper',coat:'#b8862f',hat:'straw',likes:['bread','honey','rope'],perk:'Honey costs 30% less',disc:{honey:.7},
  talk:['My bees don\'t like strangers. They like you, though.','Your great-aunt sold me my first hive, you know. On credit. I still feel bad.','I named a queen after your shop. Highest honor a bee can get.']},
 barnaby:{n:'Barnaby',sp:'rabbit',job:'farmer',coat:'#5b7d9a',hat:'cap',likes:['carrot','rope','bread'],perk:'Apples and carrots cost 25% less',disc:{apple:.75,carrot:.75},
  talk:['I grow carrots all day, then I come here and buy carrots. Don\'t ask.','Nobody else puts my crop at the front. I noticed that.','I\'ve kept the best row for you. Family price.']},
 odette:{n:'Odette',sp:'goose',job:'baker',coat:'#c4576a',hat:'bonnet',likes:['eggs','flour','cheese'],perk:'Eggs and flour cost 30% less',disc:{eggs:.7,flour:.7},
  talk:['I\'m only here to look at your prices. Hm. Fine. They\'re fair.','I told the whole quay you short-changed me. You hadn\'t. I\'ve told them that too.','Come by before dawn some time. I\'ll show you the good oven.']},
 nettle:{n:'Nettle',sp:'mouse',job:'schoolteacher',coat:'#7a5a9c',hat:'glasses',likes:['candle','apple','book'],perk:'You learn 15% faster',
  talk:['Eleven pupils, two chairs and one good candle. We manage.','I set your price list as a math test. They all passed. Even Tobb.','The school has a shelf now. It has your shop\'s name on it.']},
 marrow:{n:'Marrow',sp:'bear',job:'carpenter',coat:'#6d7f45',hat:'none',likes:['rope','cheese','hammer'],perk:'Furniture costs 20% less',
  talk:['Good joints on that table. Who made it? ...Oh. I did.','I don\'t talk much. I like that you don\'t mind.','If anything in here ever wobbles, you come and wake me up.']},
 wick:{n:'Wick',sp:'frog',job:'lamplighter',coat:'#d08a2e',hat:'top',likes:['candle','pot','lantern'],perk:'Shop days last 10% longer',
  talk:['Forty-one lamps on this quay. Yours is the only one I wave at.','I used to be scared of the dark. That\'s why I took the job.','I light your lamp last now, so your evening runs a bit long.']},
 thistle:{n:'Thistle',sp:'hedgehog',job:'herbalist',coat:'#4f8a83',hat:'scarf',likes:['pot','herbs','potion'],perk:'Herbs cost 30% less',disc:{herbs:.7},
  talk:['Mind the spines. I shed when I\'m nervous.','Half of my cures are just tea and sitting down. Don\'t tell anyone.','I wrote you down as next of kin. It\'s only for the library card.']},
 fennick:{n:'Fennick',sp:'fox',job:'tailor',coat:'#2f5f73',hat:'scarf',likes:['wool','cheese','blanket'],perk:'Wool costs 30% less',disc:{wool:.7},
  talk:['I only came in to measure your curtains. For professional reasons.','I tried to copy your window display. Mine looked like a jumble sale.','I\'m knitting you something. It has three sleeves. Don\'t ask yet.']},
};
for(const k in FOLK)FOLK[k].id=k;
for(const k in FOLK)FOLK[k].id=k;export const HEARTS=[0,4,10,20,34,50];
export const EGGS={honeymoon:['The honeymoon bench','Some evenings, the bench by the water is taken.','Kiffy and Dibbs came here on their honeymoon. In a way, they never left.'],bottle:['A message in a bottle','Something bobs in the canal now and then.','It says: \u201cSend more biscuits.\u201d There\u2019s no address.'],ants:['Small visitors','Look down. They carry more than they weigh.','They marched all the way from under somebody\u2019s shoe.'],bee:['A very small customer','Flowers bring more than people.','She didn\u2019t buy anything, but she danced on the way out.'],cat:['The cat\u2019s gift','Be very, very nice to the cat.','It\u2019s a button. You\u2019re not sure whose.'],penguins:['The makers','Two penguins like to drop by. One wears a bow.','Kiffy and Dibbs made this place. They tip well.'],name:['What\u2019s in a name','Some shop names have been used before.','That name has history. The door sticks a little, respectfully.'],monster:['The canal looks back','Some nights, don\u2019t look at the canal. Or do.','It winked. Nobody will believe you.'],fireworks:['Last night of the year','Come down to the quay when the year turns.','Happy New Year from everyone on the quay.']};
GOALS.splice(9,0,['Buy a showpiece from another shop','only',1,40]);GOALS.push(['Build an upstairs','upstairs',1,150]);GOALS.push(['Put a rival out of business','bust',1,300],['Move into better premises','moved',1,200]);GOALS.push(['Own 8 showpieces','only',8,1500]);
export const NEWCOMERS=['Fresh Paint','Second Wind','The Hopeful Newt','Beginner\'s Luck','Plan B','Third Time Lucky','The Brave Turnip','Clean Slate'];

// People you can hire. pay: wages grow with your level. They come in when you open and are paid when you close.
export const STAFF={stacker:{n:'Pip',job:'shelf stacker',lvl:4,pay:2,look:{sp:'mouse',coat:'#e07b2a',hat:'cap'},does:'Refills the shelves from your back room all day.',say:['Shelves are full! Well, nearly.','I can carry six cheeses at once. Don\'t watch.']},
 clerk:{n:'Juniper',job:'counter clerk',lvl:7,pay:1.8,look:{sp:'goose',coat:'#40706b',hat:'glasses'},does:'Sells from your back room to people waiting at the counter.',say:['Next, please! Oh, it\'s you, boss.','Everyone gets a smile. Even the rude ones.']},
 porter:{n:'Mossop',job:'night porter',lvl:10,pay:2.2,look:{sp:'badger',coat:'#4d5b8c',hat:'scarf'},does:'Orders again what sold and fills the shelves overnight. Keeps your loan money safe.',say:['I work nights.']}};
GOALS.push(['Hire your first helper','hired',1,100]);
