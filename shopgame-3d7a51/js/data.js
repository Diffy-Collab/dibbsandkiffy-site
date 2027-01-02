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
 G('globe','Globes','home',31,300,470,5),G('spyglass','Spyglasses','tool',33,345,545,5,{at:'forge',make:{iron:3,leather:1,lantern:1},time:14}),G('wedding','Wedding cakes','food',36,390,620,5,{at:'stove',make:{honeycake:2,eggs:3,flour:2},time:15}),
 G('violin','Violins','home',41,620,960,4),G('gown','Ball gowns','cloth',43,690,1080,4,{at:'loom',make:{linen:4,cloak:1,wool:2},time:16}),G('starlight','Bottled starlight','elix',46,760,1200,4,{at:'still',make:{potion:1,lantern:1,honey:2},time:16}),
 G('bluebird','Clockwork birds','tool',51,1150,1760,4,{at:'forge',make:{musicbox:1,iron:4,coal:2},time:18}),G('tiara','Pearl tiaras','cloth',53,1300,2000,4),G('moonwine','Moon cordial','elix',56,1450,2250,4,{at:'still',make:{cordial:2,starlight:1},time:18}),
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
 F('cabinet','Pearl cabinet','sell',32,2600,2,1,{slots:3,cap:7,appeal:70}),F('island','Marble island','sell',42,18000,2,2,{slots:4,cap:9,sides:1,appeal:130}),F('roundabout','Turning display','sell',52,70000,2,2,{slots:5,cap:12,sides:1,appeal:230}),
 F('rack','Storage rack','store',31,900,2,1,{hold:110,appeal:4}),F('cellar','Cellar hatch','store',41,7000,2,1,{hold:260,appeal:6}),F('lift','Goods lift','store',51,30000,1,1,{hold:600,appeal:20}),
 F('trough','Kitchen garden','craft',34,1400,2,1,{garden:2,appeal:12}),F('glasshouse','Glasshouse','craft',44,14000,2,2,{garden:5,appeal:60}),F('orchard','Walled orchard','craft',54,60000,2,2,{garden:10,appeal:140}),
 F('candelabra','Candelabra','decor',33,2200,1,1,{appeal:135}),F('harp','Golden harp','decor',37,3900,1,1,{appeal:175}),F('swan','Marble swan','decor',43,16000,1,1,{appeal:250}),F('orrery','Brass planets','decor',47,28000,2,2,{appeal:360}),F('shellseat','Shell throne','decor',53,70000,1,1,{appeal:430}),F('tideclock','Tide clock','decor',57,120000,2,1,{appeal:620}),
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
 F('train','Tabletop railway','find',1,1600,2,2,{from:11,appeal:130}),F('horse','Carousel horse','find',1,1900,2,1,{from:13,appeal:150,std:4}),F('piano','Harbor piano','find',1,2600,2,2,{from:13,appeal:190,rank:9,std:5}),F('goose','The golden goose','find',1,6000,1,1,{from:14,appeal:320,rank:4,std:6})])FIX[k]={...v,sides:1};
export const XWALLS={tartan:{n:'Tartan paper',from:6,cost:450},stars:{n:'Night-sky paper',from:12,cost:1200}};
export const XHATS={captain:{n:'Captain\'s hat',from:0,cost:150},flower:{n:'Flower crown',from:5,cost:220},wizard:{n:'Star hat',from:12,cost:600,std:4},crown:{n:'Harbor crown',from:14,cost:3000,rank:6,std:5},pearl:{n:'Pearl coronet',from:14,cost:60000,rank:3,std:6}};
export const WALLS=[{id:'plaster',n:'Lime plaster',cost:0,lvl:1},{id:'sage',n:'Sage paint',cost:180,lvl:4},{id:'rose',n:'Rose paint',cost:600,lvl:8},{id:'stripe',n:'Striped paper',cost:1500,lvl:12},{id:'brick',n:'Old brick',cost:3500,lvl:17},{id:'blue',n:'Delft blue',cost:7000,lvl:22},{id:'damask',n:'Plum damask',cost:24000,lvl:31},{id:'shell',n:'Shell pink panels',cost:110000,lvl:41},{id:'gold',n:'Gilded paper',cost:400000,lvl:51}];
export const FLOORS=[{id:'plank',n:'Pine boards',cost:1,lvl:1},{id:'flag',n:'Flagstones',cost:2,lvl:3},{id:'check',n:'Checker tiles',cost:4,lvl:7},{id:'walnut',n:'Dark walnut',cost:5,lvl:10},{id:'patch',n:'Patchwork floor',cost:3,lvl:1,from:10,buy:500},{id:'starry',n:'Star floor',cost:4,lvl:1,from:12,buy:900},{id:'mosaic',n:'Harbor mosaic',cost:40,lvl:32},{id:'marble',n:'White marble',cost:90,lvl:42},{id:'pearl',n:'Mother of pearl',cost:200,lvl:52}];
export const MODES={relaxed:{n:'Relaxed',debt:0,cost:1,day:150,say:'No rent to pay.'},easy:{n:'Easy',debt:.7,cost:.95,day:150,say:'Low rent, longer days.'},normal:{n:'Normal',debt:1,cost:1,day:130,say:'The proper way to begin.'},hard:{n:'Hard',debt:1.4,cost:1.05,day:120,say:'High rent, thinner profits.'},veryhard:{n:'Very hard',debt:1.9,cost:1.1,day:110,say:'For seasoned shopkeepers.'},creative:{n:'Creative',debt:0,cost:1,day:150,free:1,say:'Everything is free. Build away.'}};
// Rent is due at the end of every month. A month is five days, so there are twelve in a year, and the shop is yours after two years
export const PAYMENTS=24,EVERY=5,TWO=120;export const payment=i=>i>=PAYMENTS?0:60+20*i+2.5*i*i;export const SHARE=i=>.06+.007*i;
export const LEVELS=[0,0];for(let l=2;l<=61;l++)LEVELS[l]=LEVELS[l-1]+Math.round(28*Math.pow(l-1,1.62)*(1+Math.max(0,l-6)*.11));
export const APPEAL=[0];for(let l=1;l<=46;l++)APPEAL[l]=APPEAL[l-1]+Math.round(9+l*4.2);
export const SEASONS=['Spring','Summer','Autumn','Winter'],SDAYS=15;
// price swings: cat or good -> multiplier on what people pay
export const SEASONAL=[{veg:.85,tool:1.15,rope:1.2,herbs:1.25},{food:1.1,shirt:1.2,cloth:.85,honey:1.2},{veg:1.2,apple:.8,pie:1.25,home:1.1},{cloth:1.25,wood:1.35,coal:1.35,veg:1.35,elix:1.2,candle:1.2}];
export const EVENTS=[{n:'Harvest feast',say:'Everyone is cooking.',up:{food:1.4,veg:1.3}},{n:'Road repairs',say:'The town needs tools.',up:{tool:1.5}},{n:'A royal visit',say:'Folk want to look their best.',up:{cloth:1.5}},{n:'Fever about',say:'Remedies are sought after.',up:{elix:1.6,herbs:1.6,honey:1.3}},{n:'Lantern night',say:'The streets glow until late.',up:{candle:1.5,lantern:1.5,herbcandle:1.5}},{n:'War in the south',say:'Metal is dear to buy, and dear to sell.',up:{tool:1.35,iron:1.5},cost:{iron:1.5,coal:1.3}},{n:'A cold snap',say:'Fires are lit early.',up:{wood:1.6,coal:1.6,blanket:1.4,cloak:1.4}},{n:'Failed crops',say:'Greens cost more at the wholesaler.',up:{veg:1.5},cost:{veg:1.4}},{n:'House-raising',say:'Neighbors are building.',up:{wood:1.4,nails:1.6,hammer:1.5,pot:1.3}}];
export const NAMES='Abel Ada Agnes Alba Albie Aldo Alfie Alma Ambrose Amos Anders Annika Anouk Ansel Archie Arlo Arne Asta Astrid Atlas Audra August Aurelio Avery Axel Babette Barnet Basil Bastian Bea Beatrix Benno Bernadette Berta Bertram Bess Bettina Birdie Birgit Blanche Blythe Bo Boris Bram Bridget Briony Bruno Bryn Calla Calvin Camille Carlo Carmen Casper Cato Cecil Cecily Celeste Celia Cerys Chester Clara Clarence Claudette Clement Cleo Clive Colette Conrad Constance Cora Cordelia Corrie Cosmo Cyril Dagmar Dahlia Daphne Darcy Delia Delphine Desmond Dinah Dirk Dolores Dora Dorian Dorothea Douglas Duncan Edda Edgar Edith Edmund Effie Eileen Elda Eleanor Eli Elias Elise Ella Ellis Eloise Elsie Elspeth Emil Emmeline Enid Enzo Erna Ernest Esme Esther Ethel Etta Eugene Eunice Evander Evie Faye Felicity Felix Fenna Ferdinand Fergus Finn Fiona Flora Florian Floris Flossie Franka Freda Freya Frida Fritz Gaston Gemma Geneva George Gerda Gertie Gideon Gilbert Gilda Giles Ginny Greta Griffin Gus Gwen Hal Hamish Hank Harriet Hattie Hazel Hector Hedda Heidi Helga Henrik Herbert Hettie Hilda Holger Homer Honor Horace Howard Hugo Humphrey Ida Ignatius Ike Ilse Imogen Ines Inga Ingrid Irma Isidor Ivor Ivy Jasper Jemima Jens Joan Jonas Joost Josephine Joss Judith Jules June Juno Kaspar Katrin Kit Klara Knut Lars Laszlo Leif Lena Leopold Leta Lettie Levi Lievin Linus Lionel Lise Lotte Louis Lucinda Ludo Luna Lydia Mabel Magnus Maisie Manfred Margot Marigold Marlow Martha Mathilda Maud Maurice Maxim Mercy Merle Mila Mildred Milo Mina Minnie Mirabel Monty Morris Mortimer Muriel Myrtle Nadia Nan Nell Nelson Nico Niels Nina Nora Norbert Oda Odile Olaf Oleander Opal Orla Orson Oscar Oswin Otis Ottilie Otto Pascal Patience Paulina Pearl Percy Petra Philippa Phoebe Piers Polly Prudence Quentin Quinn Ramona Ray Reggie Reuben Rhoda Rollo Romy Rosalind Roscoe Rosie Rufus Rupert Ruth Sabine Sander Saskia Selma Seth Sidney Sigrid Silas Simone Sonja Stella Sven Sybil Tabitha Tess Thea Theo Tilly Tobias Tove Tristan Trudy Ulla Ulric Una Ursula Valentin Vera Verity Victor Vince Violet Wanda Wendel Wesley Wilbur Wilfred Willa Wilma Winifred Winston Wouter Ysolde Yvette Zeger Zelda Zita'.split(' ');
// Goals, in order. k: which counter to watch.
export const GOALS=[['Order 6 goods at the counter','order',6,10],['Put goods on 3 displays','shown',3,10],['Sell 8 goods','sold',8,15],['Buy a decoration','decor',1,10],['Sell to 2 people waiting at the counter','served',2,15],['Reach appeal level 2','appeal',2,20],['Buy something from a trader','trade',1,20],['Buy 2 storage pallets','pallet',2,20],['Harvest 4 vegetables','harvest',4,30],['Earn 100 shells in one day','bestday',100,30],['Enlarge the shop to 24 tiles','tiles',24,50],['Upgrade the walls','grade',1,60],['Unlock a crafting station','stations',1,60],['Sell 100 goods','sold',100,80],['Craft 10 goods','crafted',10,60],['Reach appeal level 6','appeal',6,90],['Craft something of quality III','q3',1,90],['Show 10 kinds of goods at once','kinds',10,100],['Earn 400 shells in one day','bestday',400,120],['Sell to 25 people waiting at the counter','served',25,120],['Unlock a second station','stations',2,150],['Enlarge the shop to 40 tiles','tiles',40,200],['Sell 500 goods','sold',500,250],['Reach appeal level 12','appeal',12,300],['Craft 100 goods','crafted',100,300],['Craft something of quality V','q5',1,350],['Earn 1,200 shells in one day','bestday',1200,400],['Own a shop cat','cat',1,200],['Harvest 100 vegetables','harvest',100,400],['Reach appeal level 20','appeal',20,800],['Sell 2,000 goods','sold',2000,1000],['Unlock every station','stations',4,800],['Reach shop level 30','level',30,2000],['Reach appeal level 30','appeal',30,2000]];

// The other shops on the street. cat: what they mostly sell. pol: how dear they are. lvl: how far along they start.
export const RIVALS=[['Cheap as Chaff','res',.9,1,'mouse','#a37a35','cap'],['The Second Potato','veg',.92,2,'rabbit','#5f9a4a','straw'],['Wick & Wax','home',1,2,'goose','#b06a7c','bonnet'],['The Leaky Ladle','food',.94,3,'badger','#a8433a','none'],['Clank & Daughter','tool',1.04,4,'bear','#4d5b8c','none'],['Root Cellar','veg',1.02,5,'hedgehog','#40706b','cap'],['Bolt & Button','cloth',.98,6,'fox','#76577f','scarf'],['Grumble\'s Goods','home',1.1,7,'frog','#7c7468','top'],['Moss & Mortar','elix',1.05,8,'mouse','#40706b','glasses'],['The Proud Pigeon','food',1.08,9,'goose','#3f6f86','top'],['Thrice Stitched','cloth',.95,11,'mouse','#a8433a','bonnet'],['Soot & Sons','tool',.97,13,'badger','#7c7468','cap'],['Madam Fizz','elix',1.12,15,'fox','#b06a7c','top'],['Odds & Evens','home',1.03,18,'penguin','#e07b2a','glasses'],['The Gilded Goose','cloth',1.18,22,'goose','#a37a35','top']].map(([n,cat,pol,lvl,sp,coat,hat],i)=>({id:i,n,cat,pol,lvl,look:{sp,coat,hat}}));
export const rivalTake=l=>54*Math.pow(l,1.25)*(1+(l/40)**2);
GOALS.splice(6,0,['Visit another shop on the street','visited',1,15]);GOALS.splice(16,0,['Climb to 12th on the street','rank12',1,80]);GOALS.splice(26,0,['Climb to 6th on the street','rank6',1,300]);GOALS.push(['Become the best shop on the street','rank1',1,3000]);

export const ONLY=[...Object.values(FIX).filter(f=>f.from!=null).map(f=>({k:'fix',id:f.id,n:f.n,from:f.from,cost:f.cost,rank:f.rank,std:f.std,appeal:f.appeal})),...Object.entries(XWALLS).map(([id,w])=>({k:'wall',id,...w})),...FLOORS.filter(f=>f.from!=null).map(f=>({k:'floor',id:f.id,n:f.n,from:f.from,cost:f.buy})),...Object.entries(XHATS).map(([id,h])=>({k:'hat',id,...h}))];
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
for(const k in FOLK)FOLK[k].id=k;export const HEARTS=[0,4,10,20,34,50,80,120,170];
export const EGGS={honeymoon:['The honeymoon bench','Some evenings, the bench by the water is taken.','Kiffy and Dibbs came here on their honeymoon. In a way, they never left.'],bottle:['A message in a bottle','Something bobs in the canal now and then.','It says: \u201cSend more biscuits.\u201d There\u2019s no address.'],ants:['Small visitors','Look down. They carry more than they weigh.','They marched all the way from under somebody\u2019s shoe.'],bee:['A very small customer','Flowers bring more than people.','She didn\u2019t buy anything, but she danced on the way out.'],cat:['The cat\u2019s gift','Be very, very nice to the cat.','It\u2019s a button. You\u2019re not sure whose.'],penguins:['The makers','Two penguins like to drop by. One wears a bow.','Kiffy and Dibbs made this place. They tip well.'],name:['What\u2019s in a name','Some shop names have been used before.','That name has history. The door sticks a little, respectfully.'],monster:['The canal looks back','Some nights, don\u2019t look at the canal. Or do.','It winked. Nobody will believe you.'],fireworks:['Last night of the year','Come down to the quay when the year turns.','Happy New Year from everyone on the quay.']};
GOALS.splice(9,0,['Buy a showpiece from another shop','only',1,40]);GOALS.push(['Build an upstairs','upstairs',1,150]);GOALS.push(['Put a rival out of business','bust',1,300],['Move into better premises','moved',1,200]);GOALS.push(['Own 8 showpieces','only',8,1500]);
export const NEWCOMERS=['Fresh Paint','Second Wind','The Hopeful Newt','Beginner\'s Luck','Plan B','Third Time Lucky','The Brave Turnip','Clean Slate'];

// People you can hire, three for each job: k is how good they are, pay is how dear. Wages grow with your level.
export const JOBS={manager:['Manager','Runs a shop while you\'re in the other one: orders, stocks, serves'],stacker:['Shelf stacker','Refills the shelves from your back room'],clerk:['Counter clerk','Sells from the back room to people waiting at the counter'],porter:['Night porter','Orders again what sold and fills the shelves overnight'],maker:['Maker','Buys what they need and makes goods at your workshop'],gardener:['Gardener','Waters, picks and replants your planters'],greeter:['Greeter','Calls people in from the street'],buyer:['Buyer','Haggles, so everything you order costs less'],cleaner:['Cleaner','Keeps the shop sparkling, so it looks nicer'],player:['Musician','Plays while people browse, and they buy more']};
export const KS=[0,.65,1,1.5];
export const STAFF=Object.fromEntries([ ['tansy','Tansy','manager',8,1,2.6,'rabbit','#4d5b8c','glasses','I made a list of my lists.'],
 ['ferris','Ferris','manager',12,2,4,'badger','#a8433a','cap','Go on, go out. It\'s handled.'],
 ['odalys','Odalys','manager',20,3,6,'goose','#33405f','top','I have run three shops, two boats and a circus.'],
 ['stacker','Pip','stacker',4,2,2,'mouse','#e07b2a','cap','Shelves are full! Well, nearly.'],
 ['bunty','Bunty','stacker',6,1,1.1,'rabbit','#b06a7c','none','Is this the top shelf or the other top shelf?'],
 ['boulder','Boulder','stacker',14,3,3.2,'bear','#3f6f86','cap','I carry the shelf to the boxes. Saves time.'],
 ['clerk','Juniper','clerk',7,2,1.8,'goose','#40706b','glasses','Next, please! Oh, it\'s you, boss.'],
 ['dot','Dot','clerk',5,1,1,'hedgehog','#e07b2a','bonnet','I counted it twice and got two answers.'],
 ['sterling','Sterling','clerk',15,3,3,'fox','#33405f','top','The customer is always right. I simply help them be right faster.'],
 ['porter','Mossop','porter',10,2,2.2,'badger','#4d5b8c','scarf','I work nights. This is my morning voice.'],
 ['nib','Nib','porter',8,1,1.3,'mouse','#7c7468','glasses','I wrote a list. Then I lost the list.'],
 ['hester','Hester','porter',18,3,3.2,'goose','#76577f','scarf','The wholesaler and I go way back. He owes me.'],
 ['rivet','Rivet','maker',11,2,2.4,'bear','#a37a35','glasses','If it holds together, it\'s finished.'],
 ['crumb','Crumb','maker',9,1,1.4,'rabbit','#a8433a','bonnet','That one is meant to lean.'],
 ['madrigal','Madrigal','maker',19,3,3.6,'badger','#5f9a4a','scarf','I only make one kind of thing. Perfect things.'],
 ['puddle','Puddle','gardener',3,1,0.5,'frog','#5f9a4a','straw','I water the plants. Sometimes I water me.'],
 ['clover','Clover','gardener',6,2,0.9,'rabbit','#3f6f86','straw','Carrots like a compliment.'],
 ['rowan','Rowan','gardener',12,3,1.5,'hedgehog','#a37a35','straw','Everything grows if you stare at it.'],
 ['squeak','Squeak','greeter',4,1,0.6,'mouse','#a8433a','bonnet','HELLO! Sorry. Hello.'],
 ['jubilee','Jubilee','greeter',8,2,1.1,'goose','#e07b2a','straw','Step in, step in! Mind the step!'],
 ['baxter','Baxter','greeter',16,3,1.8,'fox','#b06a7c','top','I could sell sand to a beach.'],
 ['olive','Olive','buyer',7,1,0.5,'mouse','#40706b','scarf','I asked nicely. They took a little off.'],
 ['hawkins','Hawkins','buyer',10,2,0.9,'fox','#a37a35','cap','Never say yes to the first price.'],
 ['brine','Captain Brine','buyer',20,3,1.5,'bear','#33405f','cap','Every boat in this harbor owes me a favor.'],
 ['posy','Posy','cleaner',5,1,0.6,'rabbit','#76577f','bonnet','I dusted the cat. She didn\'t mind.'],
 ['bristle','Bristle','cleaner',9,2,1.1,'hedgehog','#3f6f86','none','I am the brush.'],
 ['lustre','Madame Lustre','cleaner',17,3,1.8,'goose','#b06a7c','glasses','Shine is a feeling, darling.'],
 ['toot','Toot','player',6,1,0.6,'mouse','#5f9a4a','cap','I know three songs. Two are the same song.'],
 ['fife','Fife','player',11,2,1.1,'frog','#a8433a','top','A slow tune for browsing. A quick one for the till.'],
 ['cadenza','Cadenza','player',21,3,1.9,'fox','#76577f','scarf','I played for a queen once. She bought a hat.']].map(([id,n,role,lvl,tier,pay,sp,coat,hat,say])=>[id,{id,n,role,lvl,tier,k:KS[tier],pay,look:{sp,coat,hat},say}]));
GOALS.push(['Hire your first helper','hired',1,100]);
// Names a new shop might get: every pairing of these two lists, and some odd ones
export const SHOPS='Copper Crooked Merry Salty Sleepy Velvet Lucky Tin Dancing Humble Jolly Painted Plum Silver Speckled Toasty Wobbly Blue Whistling Cozy'.split(' ').flatMap(a=>'Kettle Teacup Lantern Button Barrel Pelican Turnip Seashell Thimble Acorn Anchor Biscuit Whisker Spoon Pebble'.split(' ').map(b=>`The ${a} ${b}`)).concat(['Odds and Mends', 'A Penny for Them', 'Bits and Bobbins', 'Sundry Best', 'Shelf Esteem', 'Till Tomorrow', 'Stock and Barrel', 'Counter Clockwise', 'Shelf Life', 'Knick and Knack', 'Fancy That', 'Mind the Shop', 'Nook and Corner', 'Bread and Buttons', 'Tide and Tidy', 'The Last Crumb', 'Half a Dozen Things', 'This and That', 'Open Sesame Seeds', 'Good Goods', 'The Useful Shop', 'Mostly Honey', 'Two Shells Short', 'Whatnots', 'Sell by the Seashore', 'The Full Basket', 'Buttons and Beans', 'Just Popping In', 'Everything but Hats', 'Kept Under the Stairs']);
// What the other shopkeepers say when they ring, by trade
export const RINGS={res:'Overbought again. Take it off my hands?',veg:'Dug up this morning. Far too many, as usual.',home:'My shelves are full and my broom has nowhere to go. Interested?',food:'Still warm! Well, it was when I picked up the phone.',tool:'Sturdy stuff, this. I dropped one on my foot to check.',cloth:'Last season\'s colors, this season\'s price.',elix:'Perfectly safe. Mostly. Shall I send some over?'};
GOALS.push(['Own a second shop','second',1,500],['Knock two shops into one','joined',1,1000]);

// Standing: how the street sees you. Each rung asks for a few things, and opens the next layer of everything. Rungs 1 to 4 fill the two years of rent; 5 to 7 are for afterwards.
// need: [words, counter to watch, how much]
export const STAND=[{n:'Newcomer'},
 {n:'Stallkeeper',need:[['See out your first season','month',3],['Sell 40 goods','sold',40],['Reach appeal level 4','appeal',4]],opens:[['st:dot','First helpers'],['st:squeak','Greeters and cleaners']]},
 {n:'Shopkeeper',need:[['Trade for three seasons','month',9],['Sell 350 goods','sold',350],['Climb to 11th on the street','climb',6],['Reach appeal level 9','appeal',9]],opens:[['f:stairs','An upstairs'],['st:stacker','Skilled helpers']]},
 {n:'Merchant',need:[['Trade for five seasons','month',15],['Sell 1,200 goods','sold',1200],['Climb to 8th on the street','climb',9],['Show 12 kinds of goods at once','kinds',12]],opens:[['st:sterling','The best helpers in town'],['f:glass','The grocer\'s trust']]},
 {n:'Freeholder',need:[['Pay two years of rent','free',1]],opens:[['p:shop','Second shops'],['f:stairs','A third floor'],['s:penguin','The bench by the water'],['f:cabinet','New furniture'],['globe','New goods'],['st:rivet','Training']]},
 {n:'Guild Member',need:[['Build the Pearl Fountain','built',1],['Reach shop level 36','level',36],['Reach appeal level 32','appeal',32],['Craft 3 things of quality VIII','q8',3]],opens:[['p:shop','Knock two shops into one'],['f:stairs','A fourth floor'],['f:island','Grander furniture'],['violin','Finer goods'],['st:madrigal','Better training']]},
 {n:'Harbor Master',need:[['Build the bandstand','built',2],['Reach shop level 46','level',46],['Reach six hearts with 3 regulars','six',3],['Train your helpers 8 times','trained',8]],opens:[['orange','Your own fruit boat'],['f:stairs','A fifth floor'],['f:roundabout','The grandest furniture'],['bluebird','The rarest goods'],['f:forge','Master tools']]},
 {n:'Legend of the Lane',need:[['Build the clock tower','built',3],['Reach shop level 56','level',56],['Be the best shop on the street','climb',16],['Craft something of quality X','q10',1]],opens:[['s:goose','A statue of you on the quay'],['candle','Fireworks at every season\'s end']]}];
// What the town builds with your help, one after the other. Everyone on the street can see them
export const WORKS=[{id:'fountain',n:'The Pearl Fountain',cost:80000,say:'The green behind the shops has always wanted a fountain.'},{id:'bandstand',n:'The bandstand',cost:350000,say:'Somewhere for Toot to play all three songs.'},{id:'tower',n:'The clock tower',cost:1200000,say:'So nobody can say they thought you were still open.'}];
export const TOOLCOST=[12000,60000,240000],TRAINCOST=[4000,20000,80000];

// Nods to shows and a stage musical the makers love. All in our own words and drawings: no names, quotes or logos
Object.assign(EGGS,{
 duel:['Ten paces','On gray days something gets settled behind the fence.','Two snails, two very small pistols. They have been walking ten paces since spring.'],
 quill:['Running out of ink','Some nights, a desk by the water never rests.','Fifty-one essays, all about money. He did the other fellows\' share as well.'],
 room:['The room','A decision was made. You weren\'t there.','It\'s just a door. Something enormous was agreed behind it, and nobody will say what.'],
 mittens:['A quieter cat','Is your cat making too much noise?','Tiny knitted mittens, so you never hear the cat coming. This feels like a mistake.'],
 string:['It all connects','Somebody has pinned up a great deal of mail.','Red string everywhere. His theory: half the people who get letters here don\'t exist.'],
 menu:['Today\'s special','A café board with only one dish on it.','Steak, simmered in milk, with the finest jellybeans on the side. Nobody has ordered it twice.'],
 rats:['Cellar work','Somebody left a tool by the drain.','A stick with nails in it, some cheese, and a sign. The spelling is a cry for help.'],
 jelly:['Not again','Look closely at your own counter. Someone\'s been busy.','Your stapler, set in lemon jelly. You know exactly who did this.'],
 chili:['Made with love','Something went badly wrong on the cobbles.','The whole pot. He was up all night with it. Best not to say anything.'],
 beets:['Root vegetables','A crate nobody ordered, and its guard.','Farm beets, and a wooden bear to protect them. The note ranks every kind of bear.'],
 mug:['Employee appreciation','A boss with three helpers deserves a mug.','It says THE LANE\'S MOST OKAY BOSS. You bought it for yourself.'],
 pony:['The smallest legend','Once in a while, the town stops for someone very small.','A tiny horse, and a great many candles. Grown bears are weeping. You had to be there.'],
 pit:['Coming soon','There\'s a hole behind the fence. It has big dreams.','PARK COMING SOON, says the sign. The paint is years old. Somebody never gave up.'],
 waffles:['Breakfast for dinner','Follow the smell of syrup.','A tower of waffles under a mountain of whipped cream. No salad. She checked.'],
 raccoons:['The night council','Someone runs the bins after dark.','Three raccoons and a very serious meeting. This end of town belongs to them now.'],
 foot:['Lost property','Odd things turn up among the goods.','A wooden foot. That\'s the third this year, and nobody will talk about it.'],
 apron:['Who are you today?','A blue apron hangs by the water. Check the name tag.','Different name from yesterday. Nobody who shops here has ever noticed.'],
 stars:['Stars indoors','Look up after closing time.','Paper stars that glow in the dark. Somebody wanted the long shift to have one lovely moment.'],
 cart:['We never close','After a big storm, check the trees.','A shopping cart, up a tree. The receipt is still in it. The shop stayed open throughout.']});

/* ---------- the two places at the ends of the lane: somewhere to sit, drink and meet people ---------- */
export const CAFE=50,DECK=51,VENUES={50:{s:50,n:'The Drowsy Bean',say:'Sit anywhere. The cat has the good chair.',keep:{n:'Mocha',sp:'bear',coat:'#8a5a34',hat:'none'}},51:{s:51,n:'The Salt Deck',say:'Kick your shoes off. Everybody does.',keep:{n:'Coco',sp:'frog',coat:'#e07b2a',hat:'straw'}}};
for(const [id,n,w,d,x] of [['cafebar','Coffee bar',2,1,{}],['espresso','Coffee machine',1,1,{}],['cakecase','Cake stand',2,1,{}],['cafetable','Cafe table',1,1,{}],['cafeseat','Stool',1,1,{}],['tikibar','Juice bar',2,1,{}],['parasol','Parasol table',1,1,{}],['log','Log seat',1,1,{}],['decking','Deck',10,7,{flat:1}],['stage','Bandstand',3,2,{}],['palm','Palm tree',1,1,{}],['speaker','Speaker',1,1,{}],['party0','Party lights',1,1,{}],['party1','Party lights',1,1,{}],['party2','Party lights',1,1,{}]])FIX[id]={id,n,tab:'venue',lvl:0,cost:0,w,d,appeal:0,...x};
// one drink from each place lasts the day. zip: walking, hands: making things, tip: what people pay, call: visitors
export const DRINKS={coffee:{n:'House coffee',at:50,cost:5,zip:.25,say:'You walk 25% faster today'},mocha:{n:'Double mocha',at:50,cost:16,zip:.45,say:'You walk 45% faster today'},tea:{n:'Mint tea',at:50,cost:10,hands:.25,say:'You make things 25% faster today'},
 fizz:{n:'Lime fizz',at:51,cost:8,tip:.05,say:'You\'re in a good mood, and people pay 5% more today'},punch:{n:'Island punch',at:51,cost:14,call:.1,say:'Word gets round. 10% more visitors today'},coconut:{n:'Iced coconut',at:51,cost:12,zip:.15,tip:.03,say:'You walk 15% faster, and people pay 3% more today'}};
// what each regular really likes to drink. The player has to find out
export const FAVE={bramble:'tea',barnaby:'coconut',odette:'coffee',nettle:'mocha',marrow:'coffee',wick:'fizz',thistle:'tea',fennick:'punch'};
// seven dates a year. The first list is this year's name for it, and it changes every year
export const FESTS=[
 {d:9,at:50,song:null,n:['Blossom Tea','The Great Cake Swap','Seed Swap Sunday'],say:['Petals on every table, and some in the tea.','Bring a cake. Leave with a different, better cake.','Everyone empties their pockets of seeds.'],gift:['honeycake','pie','seeds']},
 {d:19,at:51,song:'social',n:['Boat Race Day','The Raft Race','The Crab Derby'],say:['Three boats, one cup, no rules anybody remembers.','If it floats, it counts.','The crabs have names. The names are on a board.'],gift:['coconut','rope','cheese']},
 {d:27,at:51,song:'carnival',n:['Island Night','Carnival on the Quay','The Big Jump-Up'],say:['The whole lane is dancing. Even Soot.','Feathers, drums and far too much punch.','Jump when the cowbell tells you.'],gift:['mango','orange','marmalade']},
 {d:37,at:50,song:null,n:['Harvest Supper','Pie Night','The Soup Swap'],say:['One very long table, and everybody at it.','Eleven pies. Judging starts soon and ends never.','Every pot has a secret. One secret is turnip.'],gift:['stew','pie','cabbage']},
 {d:43,at:51,song:'jump',n:['Harvest Jump','The Pumpkin Parade','Bonfire Songs'],say:['Hand drums and stamping feet, until the lamps burn down.','Every pumpkin has a face, and every face has a pumpkin.','Somebody brought a guitar. Nobody minds.'],gift:['honey','candle','potato']},
 {d:51,at:50,song:null,n:['Ghost Stories','The Long Night Quiz','First Snow Stories'],say:['Blow out a candle after every story. It gets very dark.','Question one: who ate the prize?','Cocoa, blankets, and a story that goes on a bit.'],gift:['candle','book','blanket']},
 {d:59,at:51,song:'palms',n:['Year\'s End on the Deck','The Lantern Float','The Snowball Social'],say:['Steel pans and snowflakes. It shouldn\'t work. It does.','Write a wish, light it, let it go.','No throwing. Well, one.'],gift:['lantern','tea','cordial']}];
export const GOSSIP={plain:['My feet are killing me. Best seat in town, this.','I come here for the coffee and stay for the arguments.','Somebody left a tiny horse statue on the quay again.','Do the snails ever finish that duel?','I\'ve never seen the same name tag on that apron twice.']};
