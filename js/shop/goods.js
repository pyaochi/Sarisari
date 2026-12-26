// Name, base retail price, packaging color, optional category and snack shape.
const goods=[
 ['Pattos',16,'#344ba3','junkfood','chip'],['ChiChi',14,'#df343f','junkfood','curl'],
 ['Mang JanJan',15,'#398253','junkfood'],['Clovy',14,'#ffbc25','junkfood'],
 ['Candy',1,'#ec5141'],['Gum',1,'#41aabd'],['ChocoNub',2,'#df863e'],
 ['Sardines',24,'#d13b29'],['Corned Beef',35,'#fac431'],['Tuna',38,'#327ab8'],
 ['Migo',12,'#278747'],['Ting',10,'#f88419'],['Coffee',9,'#86402a'],
 ['Cola',20,'#c52c22'],['Orange Soda',18,'#ff8923'],['Lemon Soda',18,'#78b640'],['Ice Candy',5,'#72c4da'],
 ['Grape Soda',19,'#9359b3'],['Iced Tea',12,'#b53526'],['Mints',2,'#70bc88'],
 ['Ringos',12,'#953f99','junkfood','ring'],['KroKro',15,'#138c95','junkfood','curl'],
 ['Nachoo',18,'#eb602a','junkfood','triangle'],['Stixie',10,'#cc4272','junkfood','stick'],
 ['Ice',5,'#91dcef','frozen']
]
const iceId=goods.findIndex(item=>item[3]==='frozen')
function shelfPrice(i){
 return `${pesos(state.price[i])}(${state.displayed[i]})`
}
function label(x,y,i,width){
 const text=shelfPrice(i),w=Math.min(width-2,Math.max(78,text.length*11+10))
 return g(x,y,r(-w/2,-12,w,29,'#90502d',4,2)+r(-w/2,-15,w,29,paper,4,2)+
  txt(0,6,text,Math.min(20,(w-6)/(text.length*.55)),'round',priceColor(i)))
}
function snackPiece(shape){
 switch(shape){
  case 'chip':return p('M-17 0L-10 -11H10L17 1L8 11H-10Z','#ffe28b',1.7,'#b76019')
  case 'curl':return p('M-17 0Q1 -15 16 0L11 8Q0 2 -11 10Z','#ffcb55',2,'#ab481c')
  case 'ring':return e(0,0,13,11,'#ffea8d',2)+e(0,0,6,5,'#d97726',1.5)
  case 'triangle':return p('M-16 10L0 -15L16 10Z','#ffe479',2,'#a7501f')+e(3,4,2,2,'#dc8026',0)
  case 'stick':return r(-18,-4,36,8,'#ffea92',3,1.5)
  default:return e(0,0,15,9,'#ffdc77',1.6)+p('M-10 2Q-2 -6 8 -4','none',2,'#ffb33f')
 }
}
function packet(i){
 const [name,,color]=goods[i]
 const shape='M-58 -74H58L54 -58Q49 -12 59 72H-59Q-49 0 -55 -57Z'
 return p(shape,color,3.5)+p('M-51 41Q-10 18 52 4L55 63H-55Z',i===3?'#fff7d8':'#f9aa32',0)+
  many(10,j=>g(j*33%83-40,21+j*17%35,snackPiece(goods[i][4]),`rotate(${j*57})`))+
 (i===0?p('M-51 -25L0 -57L51 -25L0 8Z','#54a5da',2,'#ffd361'):'')+
  (i===2?txt(-5,-30,'Mang',21,'pack',gold,'#34451c',6)+txt(0,-1,'JanJan',32,'pack',paper,'#34451c',6):
 g(0,-13,txt(0,8,name,i===0?28:32,'pack',i===0?'#ffdb59':i===3?'#214388':'#fff6db',i===0?'#b3301a':i===3?'white':'#762423',6),'rotate(-9)'))+
 p(shape,'url(#glaze)',1)+many(2,j=>g(0,j?60:-73,r(-57,0,114,11,color,0,1.5)+many(25,k=>p(`M${k*4.4-53} 2v7`,'none',1,'#542d2177'))))+
 p('M-49 -55L-48 -30M47 33L49 51','none',4,'#fff6ba88')
}
function jar(i){
 const color=goods[i][2]
 return r(-49,-56,98,112,'url(#glass)',21)+
 many(26,j=>g(-32+j%4*21+4*Math.sin(j),38-Math.floor(j/4)*13,
 i===6?r(-12,-7,24,14,j%3?'#a15532':'#f6b65b',3,1.5):e(0,0,11,8,['#fd8479','#f9cc49','#9dcc5d','#a780c7','#59b7e2'][j%5],1.5),`rotate(${j*47})`))+
 r(-43,-71,86,22,color,7)+r(-42,-70,84,20,'url(#glaze)',6,0)+many(15,j=>p(`M${j*5-36} -66v12`,'none',1,'#521a1677'))+
  r(-42,-18,84,38,paper,10,2)+txt(0,9,goods[i][0],i===6?17:23,'pack','#803427')+p('M-41 -32V-22M-41 26V34','none',5,'#fff')
}
function sweetPiece(i){
 return i===4?
  p('M-24 -4L-43 -18L-35 0L-43 18L-24 4Z','#ffd35c',3,'#b76019')+
  p('M24 -4L43 -18L35 0L43 18L24 4Z','#ffd35c',3,'#b76019')+
  e(0,0,28,18,'#ef5a47',3)+
  p('M-12 -11Q0 0 -12 11M12 -11Q0 0 12 11','none',3.2,'#ffdda0')+e(-11,-7,5.5,3.4,'#ffb3a0',0)+e(11,8,4,2.4,'#c43e2e',0)
 :i===5?
  r(-30,-16,60,32,'#4fb4c2',11,3)+
  p('M-21 -5H12','none',4.2,'#c4f1f5')+e(18,6,3.2,3.2,'#1f7886',0)
 :
  r(-28,-17,56,34,'#a96139',7,3)+
  p('M-18 -7H14','none',3.6,'#e6ac77')+
  many(3,j=>e(-12+j*12,6,2.4,2.4,'#6f3d24',0))+
  p('M-20 10H20','none',2.4,'#6f3d24aa')
}
function sweetPouch(entries,removable=true){
 const count=entries.length,w=118+Math.max(0,count-1)*62,half=w/2
 const pieces=entries.map(({v,j},k)=>g((k-(count-1)/2)*62,3,removable?hit('remove'+j,'Remove '+goods[v][0],g(0,0,sweetPiece(v),'scale(.82)')):g(0,0,sweetPiece(v),'scale(.82)'))).join('')
 return `<rect x="${-half}" y="-48" width="${w}" height="100" rx="18" fill="#dff7ff66" stroke="#5b9498" stroke-width="3.2"/>`+
  `<rect x="${-half+5}" y="-66" width="${w-10}" height="24" rx="7" fill="#e1f6f8e6" stroke="#5b9498" stroke-width="3"/>`+
  many(Math.floor((w-20)/6.8),j=>p(`M${-half+10+j*6.8} -65v7`,'none',1.5,'#5b949890'))+
  p(`M${-half+9} -43H${half-9}`,'none',1.8,'#5b949880')+
  pieces+
  p(`M${-half+15} -32Q${-half+11} -2 ${-half+17} 28`,'none',4,'#ffffffd9')+
  p(`M${half-16} -26L${half-13} 16`,'none',2.8,'#ffffffb3')+
  (w>240?p(`M${-half+80} -28Q${-half+78} 0 ${-half+82} 26M${half-82} -28L${half-80} 22`,'none',2.4,'#ffffffa6'):'')+
  p(`M${-half+22} 34H${half-22}`,'none',3.2,'#ffffffb3')+
  `<rect x="${-half+3}" y="41" width="${w-6}" height="12" rx="4" fill="#d9f4f799" stroke="#5b949866" stroke-width="2.2"/>`+
  p(`M${-half+9} 47H${half-9}`,'none',2,'#5b949866')
}
function can(i){
 return r(-49,-50,98,102,goods[i][2],4)+e(0,50,49,8,'url(#tin)')+
 p('M-49 30Q0 45 49 24V45Q0 59 -49 45Z',i===8?'#bb3021':'#ffd865',1)+
 e(0,17,35,19,'#fff3c8',2)+
 (i===8?many(12,j=>e(j*19%42-21,11+j*13%16,7,5,j%2?'#a2371e':'#db6039',1)):
 p('M-28 14Q-9 -1 16 16L28 8V26L16 20Q-9 36 -28 14Z','#86b6c1',2)+e(-17,13,2,2,ink,0)+p('M-10 11L-12 21','none',1))+
 txt(0,-11,i===8?'Corned Beef':goods[i][0],i===8?18:22,'pack',i===8?'#ab2720':paper,i===8?'#ffed82':'#702719',3)+
 r(-49,-49,98,96,'url(#glaze)',4,0)+e(0,-48,50,10,'url(#tin)')+e(0,-48,40,6,'none',1)+e(13,-48,10,3,'none',1)
}
function sachet(i){
 return r(-48,-61,96,122,goods[i][2],4)+p('M-46 1Q-13 40 46 -16V49H-46Z','#ffe5a5',0)+
  e(0,-19,41,26,'#fff9dd',1.5)+g(0,-9,txt(0,1,goods[i][0],i===18?20:i===12?26:32,'pack',i===10?'#17764c':i===11?'#ff721e':ink),'rotate(-10)')+
 (i===11?e(0,29,20,19,'#ff9224',2)+e(-6,19,8,4,'#ffdf75',0)+e(14,12,10,5,'#7caa2d',1):
 p('M15 18Q37 14 26 30L15 32','none',5)+p('M-20 15H20L15 39Q0 47 -15 39Z','white',2)+e(0,15,20,6,'#753518',2))+
 many(2,j=>p(`M-48 ${j?51:-51}h96`,'none',2))+r(-48,-61,96,122,'url(#glaze)',4,0)
}
function bottle(i){
 const color=goods[i][2]
 const d='M-11 -58H11L14 -30Q28 -18 26 0L24 15L27 48Q27 63 0 59Q-27 63 -27 48L-24 15L-26 0Q-28 -18 -14 -30Z'
 return p(d,i===13?'#542319':color)+r(-14,-67,28,14,color,4,2)+
 p('M-25 -4Q0 1 25 -4V31Q0 37 -25 31Z',i===15?'#137454':color,2)+
 g(0,17,txt(0,3,goods[i][0].split(' ')[0],i===13?19:15,'pack',paper),'rotate(-13)')+p(d,'url(#glaze)',2)+
 p('M-6 -50L-9 -30L-16 -19M-18 39V49','none',4,'#ffffff99')
}
function cooler(){
 return r(-78,-49,156,106,'#e55739',10)+r(-84,-61,168,29,'url(#glass)',8)+r(-80,-45,160,12,'#c6d6cd',5,2)+r(-28,-42,56,15,'#fffbe2',4,2)+
  r(-62,-15,124,57,'#dcf6ed',6,2)+txt(0,10,'ICE CANDY',23,'pack','#29668a')+txt(0,35,shelfPrice(16),Math.min(19,194/shelfPrice(16).length),'round',priceColor(16,'#276386'))
}
function iceBag(){
 return p('M-12 -43L-22 -65L0 -59L20 -65L12 -43Q54 -28 47 47Q45 60 32 57H-34Q-48 60 -47 42Q-54 -27 -12 -43Z','#ddf7ff',3.5)+
  many(6,j=>g(j%2?19:-19,Math.floor(j/2)*27-21,
   r(-16,-14,32,29,'#91dcef',7,1.5)+p('M-10 2V-7H3','none',4,'#efffff'),`rotate(${j%2?15:-13})`))+
  r(-16,-47,32,9,'#ec8287',4,2)+r(-43,-10,86,36,'#3889b0',10,2)+
  txt(0,18,'ICE',29,'pack','#fff')+p('M-39 -13Q-38 -24 -29 -29M-39 31V41','none',4,'white')
}
function icon(i){
 if(goods[i][3]==='catalog')return catalogArt(i)
 if(i===iceId)return iceBag()
  return isSnack(i)?packet(i):i<7?sweetPiece(i):i===19?jar(i):i<10?can(i):i<13||i===18?sachet(i):i===16?
 g(0,0,r(-17,-48,34,108,'#ff9474',12)+p('M0 -44L-13 -61H13Z','#ffdad1')+p('M-8 -28V41','none',6,paper),'rotate(15)'):bottle(i)
}
// One location per product. Spare hooks double as display space until needed.
const shelfPlaces=[
 ...[62,187,312,437,1003,1128,1253,1378].map(x=>[x,112,118]),
 ...[61,182,303,1117,1244,1371].map(x=>[x,284,116]),
 ...[61,182,303].map(x=>[x,449,116]),
 [1085,449,62],[1150,449,62],[1215,449,62],[1340,449,176]
]
const hookCount=8
const isSnack=i=>goods[i]?.[3]==='junkfood'
const isBottledDrink=i=>[13,14,15,17].includes(i)||goods[i]?.[4]==='drink'
const fitsShelf=(i,slot)=>i!==iceId&&(slot>=hookCount||isSnack(i))
// Only for old saves that predate player-arranged shelves.
const legacyLayout=()=>[0,null,1,null,2,null,3,null,4,5,6,10,11,12,7,8,9,13,14,15,16]
// Each purchase appends permanent slots without renumbering existing displays.
const slotsPerExpansion=10,shelfHeight=168
const displayExpansions=()=>state.meshUpgrades
const displayCapacity=()=>shelfPlaces.length+displayExpansions()*slotsPerExpansion
function displayArt(i){
 return sweetItems.includes(i)?jar(i):i===16?cooler():icon(i)
}
// Keep the small handles mounted. Build only the open panel, so hidden displays
// don't clone the animated street or add every catalog illustration to the SVG.
const meshPanels=new Map()
function shelves(){
 meshPanels.clear()
  const arranging=storageOpen||state.delivery?.[0].kind==='product'&&state.delivery[0].i!==iceId
 const showHooks=storageOpen?(placing===null?storedItems().some(isSnack):isSnack(placing)):isSnack(state.delivery?.[0].i)
 function place(x,y,w,slot){
  const i=state.layout[slot]
  const empty=i==null,hook=slot<hookCount
  const target=arranging&&(!hook||showHooks)&&(empty||i===state.delivery?.[0].i||storageOpen&&inDrawer(i)>0&&state.displayed[i]<displayLimit)
  const frame=target?`<rect class="stockTarget" x="${-w/2}" y="-73" width="${w}" height="157" rx="13"/>`:''
  const clip=hook?r(-7,-92,14,35,'#eda766',3,2)+p('M-3 -88V-63','none',2,paper):''
  if(i==null)return g(x,y,clip+(target?hit('slot'+slot,'Open shelf slot '+(slot+1),`<g class="${hook?'hookSpace':'shelfSpace'}">${frame+txt(0,16,'+',48,'round',paper)}</g>`):''))
  const scale=Math.min(hook?1:.94,w/(i===16?174:isSnack(i)?121:isBottledDrink(i)?58:104))
  const body=g(0,hook?0:60-63*scale,displayArt(i),`scale(${scale})`)+clip+
   (i===16&&scale>.8?'':label(0,hook?79:71,i,w))
  return g(x,y,hit(state.delivery&&arranging?'slot'+slot:'buy'+i,goods[i][0]+' • '+pesos(state.price[i])+' • '+state.displayed[i]+' left',body+frame))
 }
 // Leave room beside the right post for the Acash plaque.
 const slots=shelfPlaces.map(([x,y,w],slot)=>state.hasAcash&&y===284&&x>720?
  place(1150+(x-1117)*.88,y,104,slot):place(x,y,w,slot))
 const sides=[false,true].map(right=>{
  const cord=right?'M928 23Q1190 60 1450 13':'M-10 13Q250 60 512 23'
  return `<g id="${right?'right':'left'}Shelf">`+p(cord,'none',8)+p(cord,'none',4,'#f0c384')+
   slots.filter((_,slot)=>(shelfPlaces[slot][0]>720)===right).join('')+'</g>'
 }).join('')
 if(!displayExpansions())return sides
 return sides+`<g id="extraShelves"><clipPath id="meshBounds"><rect width="1440" height="540"/></clipPath>${meshDisplay(place)}</g>`
}
function meshDisplay(place){
 const pages=Math.ceil(displayExpansions()/3)
 return many(pages,page=>meshPage(place,page,pages))
}
function meshPage(place,page,pages){
 const count=Math.min(3,displayExpansions()-page*3)
 const w=446,half=slotsPerExpansion/2,pitch=(w-16)/half
 const step=count===3?144:shelfHeight,top=532-count*step,scale=step/shelfHeight
 return many(2,side=>{
  const name=side?'Right':'Left',x=side?1440-w:0
  const key=name+(page?page+1:'')
  const first=shelfPlaces.length+page*3*slotsPerExpansion+side*half
  const slotAt=(row,col)=>first+row*slotsPerExpansion+col
  const stock=Array.from({length:count*half},(_,j)=>state.layout[slotAt(Math.floor(j/half),j%half)])
  const needed=state.open&&!state.delivery&&state.order.some(([i,n])=>stock.includes(i)&&state.tray.filter(k=>k===i).length<n)
  const title=`${name} display${pages>1?' '+(page+1):''} · ${stock.filter(i=>i!=null).length}/${stock.length}`
  meshPanels.set(key,()=>{
   const href=shop.classList.contains('portrait')?'#shelfSky':'#backdrop'
   const backing=r(0,top-54,w,588-top,'#a86537',12,5)+
   `<svg x="8" y="${top}" width="${w-16}" height="${532-top}" viewBox="${x+8} ${top} ${w-16} ${532-top}" overflow="hidden"><use class="meshView" href="${href}"/></svg>`+
   r(8,top,w-16,532-top,'url(#bars)')+
   r(4,top-51,w-8,50,'#ffe2aa',10,3)+txt(w/2,top-17,title,26)+
   sprig('blooms',39,top-26,.47)+sprig('blooms',w-39,top-26,.47)
   const rows=many(count,row=>g(0,top+row*step,board(0,step-23,w,23)+many(half,col=>
   g(8+(col+.5)*pitch,0,place(0,81,(pitch-5)/scale,slotAt(row,col)),`scale(${scale})`)
  )))
   return g(x,0,backing+rows)
  })
  const arrow='M-8 -14L8 0L-8 14'
  const handle=g(side?1472:-32,340+(page-(pages-1)/2)*68,
   r(-32,-34,64,68,'transparent',0,0)+
   g(0,0,`<g class="meshArrow">${p(arrow,'none',14,paper)+p(arrow,'none',8,needed?'#c23824':'#215d50')}</g>`,side?'scale(-1 1)':''))
  return `<g class="meshSide" data-side="${key}">`+
   `<g class="meshHandle">${hit('mesh'+key,title+(needed?' · Requested item':''),handle)}</g>`+
   '<g clip-path="url(#meshBounds)"><g class="meshPanel"></g></g></g>'
 })
}
