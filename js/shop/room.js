// Storage room view and interaction: cabinet shelf slots, cold fridge/freezer
// compartments, edge swipe navigation and move-to-front drag targets. Defines
// room state (roomOpen, roomPage, roomFocus, freezerOpen, drinksOpen), setRoom,
// roomAllowed, roomAction, frontTargets, moveToFront, roomCell and syncRoom.
// Loaded after room-art.js and before layout.js; actions.js dispatches
// data-act ids through roomAction, while render and layout call syncRoom.
// Reads or writes state.layout, displayed, chilled, hasFridge, delivery, order
// and tray. Only setRoom should toggle roomOpen.
// Cabinet slots retain the old expansion indices, including those on legacy receipts.
let roomOpen=false,roomPage=0
let roomFocus='cabinet',freezerOpen=false,drinksOpen=false
let movingStock=null
// Drag helper: records the product being dragged to the front shelf and
// refreshes shelf targets and SVG layout.
function frontTargets(id){
 movingStock=id
 updateLayer(shop.querySelector('#merchandise'),shelves())
 resize()
}
// Swaps a shelf product into a front-shelf slot, preserving the displaced item
// (or empty slot) in the original position; re-renders the shop.
function moveToFront(i,slot){
 const old=state.layout.indexOf(i)
 if(old<shelfPlaces.length||slot>=shelfPlaces.length||!fitsShelf(i,slot))return
 const previous=state.layout[slot]
 state.layout[old]=previous
 state.layout[slot]=i
 render()
}
// First cabinet slot index shown on the current cabinet page.
const cabinetStart=()=>shelfPlaces.length+roomPage*20
// Total number of cabinet pages needed to show all display expansions.
const cabinetPages=()=>Math.max(1,Math.ceil(displayExpansions()/2))
// True when the room may be shown (has fridge/expansions and no blocking
// customer, event or delivery state in progress).
function roomAllowed(){
 if(state.riderPayment)return false
 const parcel=state.delivery?.[0]
 if(parcel&&(parcel.kind!=='product'||inCooler(parcel.i)||!displayExpansions()))return false
 return (state.hasFridge||displayExpansions())&&!activePatrol()&&!state.haunt&&!hauntOmen&&!state.acashVisit&&!state.billVisit&&
  !state.payment&&!state.cashOffer&&!state.qrOffer&&!state.feedback&&!state.handover&&state.threat?.kind!=='holdaper'
}
// Opens or closes the storage room, cancelling bundles as needed, and syncs the
// room view.
function setRoom(on){
 if(on&&(!roomAllowed()||zoom.open))return
 if(on!==roomOpen&&bundle){
  if(!on&&bundle.ghost)bundle.source=null
  else clearBundle()
 }
 roomOpen=on
 if(on){
  hideDock()
  const needed=state.order.find(([i,n])=>state.layout.indexOf(i)>=shelfPlaces.length&&state.tray.filter(v=>v===i).length<n)
  if(needed)roomPage=Math.floor((state.layout.indexOf(needed[0])-shelfPlaces.length)/20)
  const cold=state.order.find(([i,n])=>inCooler(i)&&state.tray.filter(v=>v===i).length<n)
  roomFocus=state.hasFridge&&(cold||!displayExpansions())&&!storageOpen&&!state.delivery?'fridge':'cabinet'
  if(cold){
   if(isCold(cold[0]))freezerOpen=true
   else drinksOpen=true
  }
 }
 syncRoom()
}
// Handles room-related action ids (open/back, expand, cabinet/fridge focus,
// doors, pages, chill moves); returns true when the action was consumed.
function roomAction(a){
 if(a==='roomOpen'||a==='roomBack'){setRoom(a==='roomOpen');return true}
 if(!roomOpen)return false
 if(a==='roomExpand'){
  if(!state.delivery&&!storageOpen&&!state.threat){
   setRoom(false)
   showUpgrades('mesh')
  }
  return true
 }
 if(['roomCabinet','roomFridge','openFreezer','openDrinks'].includes(a)){
  if(a==='roomCabinet'||a==='roomFridge')roomFocus=a==='roomCabinet'?'cabinet':'fridge'
  if(a==='openFreezer')freezerOpen=!freezerOpen
  if(a==='openDrinks')drinksOpen=!drinksOpen
  syncRoom()
  return true
 }
 if(/^roomPage\d+$/.test(a)){
  roomPage=Number(a.slice(8))
  syncRoom()
  return true
 }
 if(/^chill\d+$/.test(a)){
  const i=Number(a.slice(5))
  if(!state.hasFridge||!drinkIds.includes(i)||!state.stock[i]||state.tray.includes(i)||state.coldOrder===i||
   state.delivery||storageOpen||state.threat)return true
  state.chilled??=[]
  if(state.chilled.includes(i)){
   const slot=state.layout.findIndex((v,j)=>v==null&&j>=hookCount)
   if(slot<0){message('Clear a shelf before moving this drink.');return true}
   state.layout[slot]=i
   state.chilled=state.chilled.filter(id=>id!==i)
  }else state.chilled.push(i)
  render()
  return true
 }
 if(a.startsWith('buy')&&!storageOpen||a.startsWith('coldOrder'))setRoom(false)
 return false
}
// Builds a small room button with an SVG hit target and text label.
function roomButton(id,x,y,width,text,fill='#256659'){
 return g(x,y,hit(id,text,r(0,4,width,62,'#4c2b22',14,2)+r(0,0,width,60,fill,14,3)+txt(width/2,40,text,26,'pack',paper)))
}
// Renders one cabinet or cold compartment cell with clickable hit areas for
// ordering, chilling, slot targets and moving to the shelf.
function roomCell(i,x,y,w,h,slot){
 const cabinet=slot!=null,empty=i==null
 const stock=empty?0:cabinet?state.displayed[i]:state.stock[i]
 const qty=empty?0:remainingUnits(i,stock)
 const drink=!cabinet&&drinkIds.includes(i),warm=drink&&!inCooler(i)
 const requested=state.order.some(([id,n])=>id===i&&state.tray.filter(v=>v===i).length<n)
 const name=empty?'Empty':goods[i][0]
 const target=cabinet&&(storageOpen||state.delivery)&&(empty||inDrawer(i)>0||state.delivery?.[0].i===i)
 const id=target?'slot'+slot:empty||storageOpen||state.delivery?'':!stock?canOrder(i)?'coldOrder'+i:'':!qty?'':warm?'chill'+i:'buy'+i
 if(empty&&!target)return ''
 const caption=empty?'+':!stock?canOrder(i)?'+ '+name:'Lv '+requiredLevel.get(i):warm?'Chill ›':`${pesos(salePrice(i))} × ${qty}`
 if(cabinet){
  const art=empty?txt(w/2,94,'+',52,'round',paper):shelfStock(i,qty,requested)
  const frame=target?`<rect class="stockTarget" width="${w}" height="${h}" rx="12"/>`:''
  return g(x,y,id?hit(id,name+' · '+caption,art+frame):art)
 }
 const scale=Math.min((w-8)/121,(h-48)/142,1.08)
 const base=h-33
 const art=r(0,0,w,h,requested?'#fff38a77':'transparent',12,0)+
  (qty?e(w/2,base-3,w*.36,8,'#42241540',0)+
   `<g opacity="${warm ? .58 : 1}">${g(w/2,base-66*scale,isCold(i)?icon(i):displayArt(i),`scale(${scale})`)}</g>`:'')+
  (qty?txt(w/2,17,name,Math.min(18,(w-5)*1.7/name.length),'pack','#19465a'):'')+
  r(3,base,w-6,29,requested?'#ffdb67':'#e7ffff',6,requested?3:1.5)+
  txt(w/2,base+21,caption,Math.min(20,(w-13)*1.7/caption.length),'round',warm?'#126483':'#344336')
 return g(x,y,(id?hit(id,name+' · '+caption,art):art)+
  (drink&&!warm&&qty?hit('chill'+i,'Move to shelf',r(w-34,23,33,36,'#316e79',9)+txt(w-18,50,'↑',26,'round',paper)):''))
}
// Builds the current cabinet page art, including empty/expand states, slot cells
// and previous/next page buttons.
function cabinetArt(){
 const start=cabinetStart(),count=Math.max(0,Math.min(20,state.layout.length-start))
 const bounds=roomPage*20
 if(!count)return g(345,425,r(-235,-86,470,172,'#fff0cb',15,4)+txt(0,-18,'Storage cabinet',37,'pack')+
  txt(0,31,'Add shelves in Phone › Upgrades',26))
 // A first ten-slot section is narrow. Its second upgrade widens the same
 // shelves to the right, leaving all ten previous positions in place.
 const narrow=count===10
 const cells=many(count,j=>{
  const column=(j<10?0:2)+j%2
  const shelf=Math.floor(j%10/2)
  return roomCell(state.layout[start+j],20+column*165,20+shelf*184,165,184,start+j)
 })
 return `<g class="cabinetSection">${woodenCabinet(narrow)+cells}</g>`+
  (narrow&&displayExpansions()<shelfCosts.length&&!storageOpen&&!state.delivery&&!state.threat?
   roomButton('roomExpand',483,435,183,'Expand ›'):'')+
  (roomPage?roomButton('roomPage'+(roomPage-1),0,985,144,'‹ Prev'):'')+
  txt(350,1029,`Slots ${bounds+1}–${bounds+count} of ${state.layout.length-shelfPlaces.length}`,27,'pack',paper,ink,5)+
  (roomPage+1<cabinetPages()?roomButton('roomPage'+(roomPage+1),554,985,144,'Next ›'):'')
}
let roomPush=null
// Re-renders the room layer and animates the layer strip in or out; keeps the
// room closed when roomAllowed() is false.
function syncRoom(){
 const layer=shop.querySelector('#roomLayer')
 if(!layer)return
 const allowed=roomAllowed()
 if(!allowed)roomOpen=false
 const {y,height:h}=shop.viewBox.baseVal
 const tall=shop.classList.contains('portrait'),x=0,w=tall?1020:1440
 const bounds=shop.querySelector('#shopBounds rect'),strip=shop.querySelector('#shopStrip')
 bounds.setAttribute('width',w)
 bounds.setAttribute('height',h)
 bounds.setAttribute('y',y)
 const changed=shop.classList.contains('inRoom')!==roomOpen
 shop.classList.toggle('inRoom',roomOpen)
 shop.querySelector('#storeView').toggleAttribute('inert',roomOpen)
 if(changed){
  const from=getComputedStyle(strip).transform
  roomPush?.cancel()
  roomPush=null
  strip.style.transform=roomOpen?`translateX(-${w}px)`:'none'
  if(allowed&&!reducedMotion.matches){
   const animation=roomPush=strip.animate([{transform:from},{transform:strip.style.transform}],
    {duration:340,easing:'ease-in-out'})
   animation.onfinish=()=>{
    if(roomPush!==animation)return
    roomPush=null
    if(!roomOpen)syncRoom()
    syncWait()
   }
  }
  // A top-layer popover cannot slide with the SVG. Hide it throughout
  // the transition and restore the remaining reply time on return.
  syncWait()
 }
 if(roomOpen)strip.style.transform=`translateX(-${w}px)`
 if(!allowed){
  syncRoach()
  return updateLayer(layer,'')
 }
 if(!roomOpen){
  syncRoach()
  if(roomPush)return
  layer.removeAttribute('transform')
  const edge=tall?48:30
  return updateLayer(layer,hit('roomOpen','Enter storage',r(w-edge,y,edge,h,'transparent',0,0)))
 }
 layer.setAttribute('transform',`translate(${w} 0)`)
 roomPage=Math.min(roomPage,cabinetPages()-1)
 const W=tall?760:1280,H=tall?1270:1180
 const scale=Math.min(w/W,h/H)
 const label=state.delivery?'Choose a cabinet slot':storageOpen?'Choose a slot for stored stock':state.order.map(([i,n])=>`${n}× ${saleName(i)}`).join(' · ')||'Drag to the counter or a front shelf'
 const top=tall?175:100
 const body=(tall?roomButton('roomFridge',60,16,310,'Fridge',roomFocus==='fridge'?'#267891':'#695043')+
   roomButton('roomCabinet',390,16,310,'Cabinet',roomFocus==='cabinet'?'#a55831':'#695043'):'')+
  r(tall?60:140,tall?93:12,tall?640:1000,65,'#fff2d2',22,4)+
  txt(W/2,tall?137:57,label,Math.min(31,(tall?604:970)*1.65/label.length),'pack','#563020')+
  (!tall||roomFocus==='fridge'?g(tall?150:30,top,fridgeArt()):'')+
  (!tall||roomFocus==='cabinet'?g(tall?30:547,top,cabinetArt()):'')
 const edge=hit('roomBack','Return to storefront',r(0,y,tall?52:38,h,'transparent',0,0))
 updateLayer(layer,roomBackdrop(w,tall)+edge+
  g(x+(w-W*scale)/2,y+(h-H*scale)/2,body,`scale(${scale})`))
 syncRoach()
}
// Only real pointer movement should trigger a push: the incoming edge travels
// under the stationary pointer during the animation.
shop.addEventListener('pointermove',event=>{
 if(event.pointerType!=='mouse'||event.buttons||roomPush)return
 if(roomOpen&&event.target.closest('[data-id="roomBack"]'))setRoom(false)
 else if(!roomOpen&&!bundle&&event.target.closest('#roomLayer [data-id="roomOpen"]'))setRoom(true)
})
let edgeTouch=null
shop.addEventListener('pointerdown',event=>{
 if(event.pointerType==='touch'&&event.isPrimary&&event.target.closest('[data-id="roomBack"],[data-id="roomOpen"]'))
  edgeTouch={id:event.pointerId,x:event.clientX,y:event.clientY,opening:!roomOpen}
})
shop.addEventListener('pointermove',event=>{
 if(edgeTouch?.id!==event.pointerId)return
 if(Math.abs(event.clientY-edgeTouch.y)>35)edgeTouch=null
 else if((event.clientX-edgeTouch.x)*(edgeTouch.opening?-1:1)>30){
  const opening=edgeTouch.opening
  edgeTouch=null
  blockClick=true
  setRoom(opening)
 }
})
for(const type of ['pointerup','pointercancel'])shop.addEventListener(type,()=>{edgeTouch=null})
document.addEventListener('keydown',event=>{
 if(roomOpen&&event.key==='Escape'){event.stopImmediatePropagation();setRoom(false)}
},true)
