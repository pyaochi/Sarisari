// Reusable garden sprites (<defs> groups) and decorative greenery around the
// shop: cottage roof/hedge, shop sign and Open/Close switch, drawer faces and
// portrait/edge plants.
// Globals: sprig, plantInk, gardenDefs, cottageRoof, shopSwitch, storeNameText,
// cottageSign, drawerFront, gardenTrim, gardenEdge, portraitGarden.
// Load order: after art.js and before layout.js; buildShop() injects
// defs + gardenDefs once, and sprig() emits only <use href="#..."> references,
// so every referenced id must stay in gardenDefs (welcome.js also injects it).
// Art is authored in the 1440x1075 shop coordinate system (some pieces are
// repositioned in portraitLayout). Functions return SVG strings; the switch and
// sign helpers read state.
// Reuse the painted plants throughout the shop without duplicating their paths.
const sprig=(id,x,y,k=1,angle=0)=>`<use href="#${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${k})"/>`
// Shared outline ink for all garden sprite shapes.
const plantInk='#815c4a'
// Reusable plant <defs> (petal, bud, rose, leaf, ivy, moss, blooms, vine, paw,
// glint) referenced by sprig(); ids must stay unique within one SVG root.
const gardenDefs=`<defs>
 <g id="petal">
 ${p('M-5 -11C-2 -22 10 -19 10 -10C22 -11 21 2 13 5C18 16 4 20 0 13C-8 21 -19 14 -14 5C-24 0 -20 -12 -10 -10Q-7 -13 -5 -11Z','#fffdf5',2.6,plantInk)}
 ${e(0,0,5,5,'#ffca60',0)+e(-1,-2,2,1.5,'#ffefa7',0)}
 </g>
 <g id="bud">${p('M-4 -9Q1 -19 7 -8Q19 -7 10 3Q11 15 0 9Q-12 16 -9 4Q-20 -6 -4 -9Z','#ffb5aa',2.5,plantInk)+e(0,0,3,3,'#fff2a7',0)}</g>
 <g id="rose">${p('M-17 3Q-24 -8 -12 -11Q-6 -22 5 -15Q19 -17 18 -5Q26 5 13 12Q9 21 -2 17Q-18 20 -17 3Z','#f5a6b2',2.8,plantInk)+
 p('M-12 -4Q-7 -12 3 -9Q14 -7 9 3Q4 11 -4 6Q-10 2 -5 -2Q0 -5 3 0M-13 0Q-14 10 -5 13','none',2.5,'#c46b78')+
 p('M3 -11Q10 -12 12 -7','none',3,'#ffe0c9')}</g>
 <g id="leaf">${p('M0 0Q-18 -22 11 -38Q26 -11 0 0Z','#94bd76',2.6,plantInk)+p('M0 -1L7 -23','none',2,'#6f905c')}</g>
 <g id="ivy">${p('M0 0C-11 -20 -29 -5 -9 11L0 22L13 10C28 -7 9 -19 0 0Z','#91c582',2.4,plantInk)+p('M0 2V12','none',2,'#d4e39b')}</g>
 <g id="moss">
 ${p('M-76 3Q-83 -14 -63 -22Q-62 -43 -40 -36Q-27 -55 -9 -43Q7 -58 31 -39Q54 -46 60 -22Q86 -19 77 5Q83 29 61 28Q51 46 31 33Q17 50 -2 35Q-25 48 -35 31Q-60 39 -62 23Q-81 21 -76 3Z','#80af69',3,plantInk)+
 p('M-74 -1Q-78 -14 -60 -20Q-58 -40 -39 -32Q-24 -51 -9 -39Q9 -54 29 -35Q52 -42 57 -18Q75 -17 75 -4Q73 11 53 10Q49 26 30 17Q14 33 -2 17Q-23 33 -31 13Q-53 22 -56 6Q-70 13 -74 -1Z','#b2d985',0)+
 p('M-55 -19Q-54 -27 -45 -26M6 -34L10 -35M34 -23Q43 -27 45 -19','none',5,'#daeda2')+
 e(-19,-18,4,3,'#e1eea6',0)+e(-11,-13,2,2,'#ecf1b0',0)+e(46,10,3,2,'#759c61',0)}
 </g>
 <g id="blooms">${sprig('moss',0,0)+sprig('petal',-29,-4,1.13,-13)+sprig('petal',42,8,.78,23)+sprig('bud',9,-26,.9)+sprig('bud',-55,15,.62)}</g>
 <g id="vine">${p('M0 0C19 39 -24 66 -6 106Q8 136 -11 162','none',4,plantInk)+
 [[6,19,-43],[-1,39,67],[-7,63,-51],[-15,81,53],[-7,104,-42],[0,127,47],[-7,150,12]].map(([x,y,a],n)=>sprig('ivy',x,y,1.05-n*.06,a)).join('')+
 sprig('bud',-10,73,.87)+sprig('petal',5,119,.55)}</g>
 <g id="paw">${p('M-21 10Q-21 3 -12 0Q0 -22 12 0Q22 3 21 11Q20 22 6 18Q0 16 -7 18Q-22 23 -21 10Z','#fff0c9',2.7)+
 [-22,-8,8,22].map((x,j)=>e(x,j===0||j===3?-6:-16,5,7,'#fff1cb',2.3)).join('')}</g>
 <g id="glint">${p('M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13Z','#fffbd4',0)}</g>
</defs>`

// Strip of roof ridges, hedge and flowers above the shop window; buildShop() places
// it after the doors and room-art/counter reuse it.
function cottageRoof(){
 const ridge=many(16,j=>g(j*96-46,0,
  p('M0 -210H96L92 79Q46 102 0 79Z',j%3===0?'#f8d79e':'#ffdfad',3,'#a07556')+
  p('M8 -209V73Q43 88 77 78','none',4,'#fff1bc')+
  p('M73 -30L71 18M80 40L79 55','none',2,'#cc9364')))
 const hedge=many(14,j=>sprig(j%3?'blooms':'moss',j*112-8,[-12,1,-10,6][j%4],1.14+(j%3)*.09,j%2?8:-6))
 return board(-20,57,1480,42,'#b07a51')+ridge+hedge+
  sprig('rose',1090,-7,.9)+sprig('rose',1383,9,.92)+sprig('petal',1268,10,1.15)+
  sprig('vine',496,82,.88,4)+sprig('vine',1017,84,.88,-5)+
  sprig('blooms',466,141,.78,-9)+sprig('blooms',1000,142,.74,18)
}
// Open/Close store toggle (data-id=toggleShop) drawn on the cottage sign; color and label follow state.open.
function shopSwitch(){
 const label=state.open?'Close':'Open'
 return g(0,-66,hit('toggleShop',label+' store',
  r(-87,-28,174,61,'#905942',22,4)+r(-87,-32,174,59,paper,21,4)+
  r(-80,-26,160,47,state.open?'#b5524c':'#457856',16,1.8)+
  sprig('paw',-52,-1,.65)+txt(17,9,label,31,'pack','#fff9e0')))
}
// Escape the custom store name (or 'Sari-Sari') for SVG <text>; shared with the register receipt.
function storeNameText(){
 return (state.storeName||'Sari-Sari').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
// Decorative shop sign with the store name and Open/Close switch; render() writes it into #sign whenever state.open or storeName changes.
function cottageSign(){
 return g(720,72,
  p('M-200 78V-14L0 -117L200 -14V78Q1 109 -200 78Z','#ad7654',5)+
  p('M-190 66V-19L0 -114L190 -19V66Q1 99 -190 66Z','#ffe1ae',4)+
  many(7,j=>p(`M${j*48-144} ${Math.abs(j-3)*24-106}v${179-Math.abs(j-3)*25}`,'none',2,'#d4a678'))+
  p('M-219 -8L0 -125L219 -8L210 12L0 -99L-210 12Z','#db9b69',4)+
  p('M-211 -7L0 -118L211 -7','none',5,'#fff1bd')+
  sprig('blooms',-133,-63,1.17,-26)+sprig('blooms',132,-64,1.12,26)+sprig('moss',0,-105,1.07)+
  sprig('petal',-33,-108,1.08)+sprig('bud',30,-96,.98)+
  p('M-186 -10L-61 -76M61 -76L180 -12','none',15,'#966550')+
  p('M-186 -11L-61 -77M61 -77L180 -13','none',9,'#f4c486')+
  shopSwitch()+
  sprig('vine',-201,5,.68,-9)+sprig('vine',201,5,.61,8)+
  sprig('blooms',-195,-19,.76,-31)+sprig('blooms',196,-19,.78,32)+
  sprig('rose',-173,0,.9)+sprig('rose',182,-22,.78)+
   txt(0,31,storeNameText(),state.storeName?Math.min(62,470/state.storeName.length):64,'script','#775042','#fff4d8',8)+
   txt(0,68,state.storeName?'Sari-Sari Store':'S T O R E',22,'round','#7f5640')+
   p('M-114 60H-88M88 60H114','none',3,'#b17b52')+
  sprig('petal',-141,47,.89)+sprig('petal',144,44,.87))
}
// Drawer/bag front panel at (x,y) in desktop counter coordinates; y===867 adds the paw emblem on the bottom weapon drawer.
function drawerFront(x,y,w,h){
 return g(x,y,board(0,0,w,h,'url(#cabinet)')+
  r(12,11,w-24,h-23,'#edbf90',11,2)+
  p(`M19 ${h-19}H${w-19}V20`,'none',4,'#ffdfac')+
  p(`M20 18H${w-19}M18 20V${h-22}`,'none',3,'#ce9668')+
  (y===867?g(w/2,64,e(0,5,29,27,'#b47d57')+e(0,0,28,27,'#d89d68')+sprig('paw',0,1,.81)):''))
}
// Mirrored plant clusters and sparkles along the counter's left/right edges; included in counter().
function gardenTrim(){
 return `<g pointer-events="none" aria-hidden="true">`+
  [0,1].map(j=>g(j?1440:0,0,
   sprig('vine',19,681,.93)+sprig('vine',35,813,.94,-10)+
   sprig('blooms',33,694,.82,17)+sprig('rose',48,706,.85)+
   sprig('blooms',48,j?835:863,.82,26)+sprig('leaf',102,j?884:910,1.2,49)+
   sprig('moss',78,989,1.18,8)+sprig('blooms',j?202:184,998,.95,-14)+
   sprig('petal',43,960,1.1)+sprig(j?'petal':'rose',101,956,1.2)+sprig('bud',131,978,.9)+
   sprig('vine',j?602:510,701,.8,0)+sprig('blooms',j?602:507,699,.72,-9)+
   sprig('leaf',494,974,1.14,-72)+sprig('leaf',489,982,1.1,30)+sprig('petal',487,978,1.03)+
   sprig('glint',j?252:393,931,.86)+sprig('glint',j?266:408,916,.43),
   j?'scale(-1 1)':'')).join('')+'</g>'
}
// Side-fill garden strip SVG for aspect ratios wider than the shop; resize() mounts it in #shopFrame.
function gardenEdge(width,height){
 return `<svg width="${width}" height="${height}" overflow="hidden">`+r(0,0,width,height,'#d6daaa',0,0)+
  many(Math.ceil(height/137),j=>sprig(j%2?'blooms':'moss',width-55+(j%3)*16,j*137,1.8,j*57))+
  many(Math.ceil(height/195),j=>sprig(j%3?'petal':'rose',width-91,j*195+46,1.3,j*37))+
  board(width-32,0,32,height,'url(#beam)')+sprig('vine',width-33,0,1.35)+'</svg>'
}
// Potted vines/flowers flanking the portrait side windows; shelfWall() places them in #portraitPlants.
function portraitGarden(){
 return [67,922].map((x,j)=>g(x,0,
  sprig('vine',0,84,1.2)+sprig('blooms',0,105,1.1,8)+sprig('rose',31,128,.88)+
  sprig('leaf',-12,477,1.8,-69)+sprig('leaf',0,473,2.5,-8)+sprig('leaf',18,475,1.6,42)+
  p('M-43 465H43L34 510H-34Z','#e19572')+r(-48,459,96,16,'#ffc097',5)+
  sprig('petal',-24,439,1.15)+sprig('bud',9,425,1.2)+sprig('petal',34,449,.94),
  j?'scale(-1 1)':'')).join('')
}
