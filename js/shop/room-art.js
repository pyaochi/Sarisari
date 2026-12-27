// SVG art for the shop's storage room: backdrop, wooden cabinet, shelf stock,
// egg trays, fridge notes, fridge/freezer doors and open cold compartments.
// Defines roomBackdrop, woodenCabinet, shelfStock, eggTrays, fridgeNotes,
// closedDoor, openCompartment and fridgeArt. Depends on SVG helpers and globals
// from world/art.js, world/render.js, goods.js and catalog.js; syncRoom() in
// room.js calls these. Uses live state (layout, displayed, stock, hasFridge and
// door open flags) so drawing reflects the current save.
// Furniture is drawn in the same SVG as the shop so stock and labels stay live.
function roomBackdrop(w,tall){
 const defs=`<defs>
  <linearGradient id="maple"><stop stop-color="#da834c"/><stop offset=".13" stop-color="#f6ac6e"/><stop offset=".58" stop-color="#ffc488"/><stop offset="1" stop-color="#e48950"/></linearGradient>
  <linearGradient id="shelfBack" x2="0" y2="1"><stop stop-color="#211914"/><stop offset=".8" stop-color="#392b22"/><stop offset="1" stop-color="#524133"/></linearGradient>
  <linearGradient id="shelfRail" x2="0" y2="1"><stop stop-color="#fff8ea"/><stop offset=".25" stop-color="#f1e8d6"/><stop offset="1" stop-color="#bead98"/></linearGradient>
  <linearGradient id="iceDoor" x2=".15" y2="1"><stop stop-color="#cbf7fe"/><stop offset=".2" stop-color="#84dcee"/><stop offset="1" stop-color="#8cd9ee"/></linearGradient>
  <linearGradient id="iceBack" x2="0" y2="1"><stop stop-color="#65c7ce"/><stop offset="1" stop-color="#93e8e1"/></linearGradient>
 </defs>`
 // Continue the actual sky, roof, sill and counter at the storefront's coordinates.
 const wall=`<use href="#backdrop" transform="translate(1440 0) scale(-1 1)"/>`+
  r(0,90,1440,445,'url(#bars)',0,0)+post(0,30)+post(1410,30)+
  board(0,344,1440,20)+board(0,510,1440,25)+cottageRoof()
 const base=tall?
  g(0,0,wall,shop.querySelector('#street').getAttribute('transform'))+
  ['portraitHeader','portraitRack','portraitTable','portraitTools','portraitBase'].map(id=>`<use href="#${id}"/>`).join(''):
  wall+'<use href="#tableBoards"/>'+many(3,i=>board(0,712+i*105,1440,105,'#874427'))
 return defs+`<g pointer-events="none" clip-path="url(#shopBounds)">`+
  r(0,-1000,w,5000,'url(#cabinet)',0,0)+base+
  sprig('vine',15,85,1.2)+sprig('vine',w-12,80,1.2)+
  sprig('blooms',18,135,.87)+sprig('rose',w-18,138,.9)+
  '<use href="#shopShade"/></g>'
}
// Draws the wooden storage cabinet with five shelf rows at the given width.
function woodenCabinet(narrow){
 const width=narrow?370:700
 return e(width/2,953,width/2+15,25,'#46211266',0)+r(0,0,width,960,'url(#maple)',7,5)+
  p(`M8 948V8H${width-8}`,'none',3,'#ffd9a0')+
  many(5,j=>g(20,20+j*184,
   r(0,0,width-40,184,'url(#shelfBack)',0,2)+
   p(`M0 0L18 16V135L0 150ZM${width-40} 0l-18 16V135l18 15Z`,'#67402d',0)+
   p(`M0 150L18 135H${width-58}L${width-40} 150Z`,'#a39783',0)+
   r(-2,149,width-36,35,'url(#shelfRail)',2,2)+
   p(`M0 151H${width-40}`,'none',4,'#fffcf4')))
}
// Renders a product's shelf slot art with stacked copies, price tag and stock
// count, highlighting it when a customer order requests it.
function shelfStock(i,qty,requested){
 const shape=goods[i][4],price=pesos(salePrice(i))
 const narrow=isBottledDrink(i)||['pen','brush'].includes(shape)
 const stacking=cannedGoods.has(i)||['box','tin','sponge','bread'].includes(shape)
 const sweets=sweetCategory.has(i)
 const copies=Math.min(qty,sweets?1:narrow?3:stacking?4:2)
 const columns=Math.min(copies,narrow?3:2)
 const scale=sweets?1.03:narrow ? .91 : stacking&&copies>2 ? .62 : columns===1?1:isSnack(i) ? .66 : .78
 const height=shape==='box'||shape==='bread'||shape==='sponge'?39:shape==='fruit'?44:60
 const art=displayArt(i)
 const products=shape==='egg'?eggTrays(qty):many(copies,j=>{
  const row=Math.floor(j/columns)
  const x=82.5+(j%columns-(columns-1)/2)*(narrow?51:78)
  const y=148-(height+row*height*2)*scale
  return g(x,y,art,`scale(${scale})`)
 })
 return r(1,0,163,183,requested?'#ffcc424d':'transparent',5,0)+
  e(82,146,77,5,'#271e1866',0)+products+
  r(14,150,137,32,requested?'#ffc144':'#b73323',6,0)+
  r(19,153,89,26,'#fffef5',13,0)+
  txt(63,173,price,Math.min(21,145/price.length),'round',overpriced(i)?'#b73323':'#281e19')+
  txt(129,173,'×'+qty,18,'round',requested?'#432c1d':'white')
}
// Draws stacked egg trays holding up to qty eggs.
function eggTrays(qty){
 return many(Math.ceil(qty/5),row=>g(6,141-row*59,
  many(Math.min(5,qty-row*5),k=>e(17+30*k,-30,14,25,'#fff9e9',1.6))+
  p('M0 -23H153L145 5H8Z','#d6af83',2)+r(-2,-27,157,10,'#f4d2a5',4,2)+
  many(4,k=>p(`M${32+k*30} -16l5 19h-10Z`,'#986b47',0))))
}
const fridgeEdge='#286683'
// Draws a white appliance panel with the fridge enamel outline.
function enamel(x,y,w,h,color,radius=22){
 return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${color}" stroke="${fridgeEdge}" stroke-width="5"/>`
}
// Draws decorative fridge magnets, notes and a planner pinned to the door.
function fridgeNotes(){
 const pin=(x,y,c)=>e(x,y,14,14,c,3)+e(x-4,y-4,5,4,'#ffffff99',0)
 const memo=(x,y,angle,c,body)=>g(x,y,r(-33,-33,66,69,c,6,2.5)+body,`rotate(${angle})`)
 const note=p('M-19 -10H15M-19 3H8M-19 16H14','none',4,'#a55b65')
 const dates=many(5,j=>p(`M${-52+j*26} -24V36M-66 ${j*15-24}H66`,'none',2,'#987875'))
 return memo(164,185,-14,'#ffe699',e(-12,-5,4,6,ink,0)+e(12,-5,4,6,ink,0)+p('M-17 7Q0 25 17 7','none',4)+pin(17,-34,'#bf86db'))+
  memo(302,240,7,'#fff6d6',note)+memo(252,224,12,'#ffabc3',note)+
  g(292,190,p('M0 -28L10 -10L30 -7L16 9L20 28L0 20L-20 28L-16 8L-30 -7L-10 -10Z','#ffd15b',3),'rotate(-12)')+
  g(187,366,r(-79,-60,158,120,'#fff9e7',10,3)+dates+
   txt(0,-33,'PLANS',16,'pack','#916248')+e(-12,0,6,6,'#e6777b',0)+e(36,13,7,7,'#4aa98a',0)+
   p('M-35 9L-25 18M-25 9L-35 18','none',3,'#315f8d')+
   heart(-78,-55,1.25,'#fa7eaa')+pin(75,-60,'#41c99a'),'rotate(3)')+
  g(325,355,p('M-27 14Q-49 6 -30 -9Q-27 -34 -5 -24Q14 -39 26 -13Q49 2 30 17Z','#e1f8ff',3,fridgeEdge)+
   e(-12,0,3,4,ink,0)+e(11,0,3,4,ink,0)+p('M-3 5Q1 8 4 5','none',2))
}
// Draws a closed blue freezer or fridge door with a clickable open hit area.
function closedDoor(top,h){
 const id=top?'openFreezer':'openDrinks'
 return hit(id,top?'Open freezer':'Open fridge',
  enamel(0,0,460,h,'url(#iceDoor)',32)+
  p(`M218 5H300L${300-h*.30} ${h-5}H${218-h*.30}Z`,'#ffffff29',0)+
  p(`M320 5H345L${345-h*.30} ${h-5}H${320-h*.30}Z`,'#ffffff26',0)+
  p('M12 59V33Q12 12 35 12H422','none',6,'#e4ffffbf')+
  enamel(-2,67,27,165,'#60b5d4',9)+p('M7 77V215','none',4,'#b2edff')+
  (top?'':fridgeNotes())+txt(230,h-26,top?'Freezer  ›':'Fridge  ›',24,'pack','#245e75'))
}
// Draws one glass cold shelf at vertical position y with height h.
function iceShelf(y,h){
 const line='#4d919d'
 return g(26,y,
  r(0,0,408,h,'#b4f5f3',6,3)+
  p(`M0 0L32 18H376L408 0M0 ${h}L32 ${h-30}H376L408 ${h}`,'none',3,line)+
  p(`M32 18H376V${h-30}H32Z`,'url(#iceBack)',3,line)+
  p(`M0 ${h}H408V${h+9}H0Z`,'#dcffff',3,line))
}
// Draws an opened freezer (ice shelves) or fridge (drink rows) compartment with
// frost trim, product cells and a close hit area.
function openCompartment(top,h){
 const label=top?'Freezer':'Fridge  ·  Cold +₱2'
 const frost=p('M32 50Q71 40 90 53Q131 40 179 52Q225 45 264 52Q320 42 350 52Q388 37 426 51L423 66L401 68Q396 158 388 68L371 69Q360 123 356 68H80Q72 155 65 68L33 67Z','#edffff',2,'#bcecef')+
  p('M32 302Q34 274 51 282Q65 253 81 290Q113 292 119 302ZM370 302Q367 282 380 283Q391 255 407 280Q434 281 427 302Z','#ecfcff',3,'#a2dbe9')
 const contents=top?iceShelf(48,259)+frost+
  coldIds.map((i,j)=>roomCell(i,39+j%3*128,66+Math.floor(j/3)*123,128,120)).join(''):
  many(3,j=>iceShelf(47+j*175,167))+
  drinkIds.map((i,j)=>{
   const row=j<4?0:j<7?1:2,col=j<4?j:(j-4)%3,w=row?128:96
   return roomCell(i,38+col*w,53+row*175,w,161)
  }).join('')
 return enamel(0,0,460,h,'#ccf9fc',27)+contents+
  hit(top?'openFreezer':'openDrinks','Close '+label,r(4,1,452,46,'transparent',12,0)+
   txt(230,32,label+'   ×',24,'pack','#235972'))
}
// Draws the whole refrigerator in the room: a locked level-6 placeholder until
// state.hasFridge is set, otherwise closed doors or open compartments.
function fridgeArt(){
 if(!state.hasFridge)return g(230,480,r(-211,-75,422,150,'#fff0cb',14,4)+txt(0,-10,'Refrigerator · Level 6',31,'pack')+txt(0,34,'Phone › Upgrades',26))
 return e(230,954,257,26,'#48271959',0)+enamel(0,14,460,947,'#66bcdb',22)+
  p('M6 26L42 2H418L454 26Z','#a5e7f9',5,fridgeEdge)+
  g(0,27,freezerOpen?openCompartment(true,324):closedDoor(true,324))+
  g(0,371,drinksOpen?openCompartment(false,570):closedDoor(false,570))+
  txt(230,1010,drinksOpen?'Tap a drink to chill it':'Tap a door to open',26,'pack',paper,ink,5)+
  txt(230,1041,drinksOpen?'↑  Move back to shelf':'',22,'round',paper,ink,5)
}
