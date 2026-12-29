// Visitors: queue spawning, mesh-door rules, waiting replies and table parties.
// Owns state.line, joinIn, followers, party, tableOrder, coldOrder, walkout, arrivalWait.
// The clock calls tickTables and tickQueue. Orders call specialOrder, waitExpired and endVisit.
// True when the roll-up mesh door is fully closed (blocks visitors).
const meshClosed=()=>state.doorPosition>=.99
// Random customer/look pair for a new visitor.
const visitorFace=()=>({customer:pick(5),look:pick(10000)})
// Randomized gap in game seconds before the next person joins the queue.
const arrivalGap=()=>quietShift()?nightQueueGap():3+pick(6)
const nightQueueGap=()=>weather()==='Bagyo'?90+pick(41):40+pick(36)
const queueDelay=()=>quietShift()?nightQueueGap():14+pick(12)
// Replace the old shift's spawn timers, never a live order, line or incident.
function changeShift(){
 delete state.followers
 if(state.joinIn!=null)state.joinIn=queueDelay()
 if(state.arrivalWait&&!state.line?.length&&!state.afterFight&&!state.walkout&&
    !state.threat&&!state.haunt&&state.party?.left!==0)state.arrivalWait=customerDelay()
}
// Alternates which side of the street the next visitor enters from; persists lastEntryRight.
function streetSide(){
 state.lastEntryRight=state.lastEntryRight==null?!!pick(2):!state.lastEntryRight
 return state.lastEntryRight
}
// Price of the dine-in table upgrade (bought in the phone).
const tableCost=4500
// Returns a random element from a list.
const pickOne=list=>list[pick(list.length)]
// Clears per-visit leftovers (bundle, staff timers, waitReply, table order/party state).
function endVisit(){
 clearBundle()
 delete state.tipsyBuyer
 for(const who of state.line||[])delete who.drunkWait
 delete state.cutIn
 delete state.roachWait
 if(state.staff){
  staffWork.delete(state.staff.packer)
  staffWork.delete(state.staff.cashier)
 }
 delete state.waitReply
 delete state.coldOrder
 if(state.tableOrder&&state.party){
  if(state.tableOrder==='served')state.party.left=25+pick(36)
  else delete state.party
 }
 delete state.tableOrder
}
// Hard-resets all visitors and tables (used on threats/day rollover and escape events).
function clearVisitors(){
 endVisit()
 delete state.party
 delete state.line
 delete state.joinIn
 delete state.followers
 delete state.walkout
 delete state.arrivalWait
 delete state.afterFight
}
// Visually walks queued shoppers out of the mesh before syncVisitors clears them.
function dismissQueue(leaving=state.line,angry=false,scared=false){
 const visitors=shop.querySelector('#visitors')
 if(reducedMotion.matches)return
 for(const person of visitors.querySelectorAll('#queue > g')){
  const j=+person.dataset.place
  const start=j===0&&state.walkout?.bruised?{...queueSpots[j],x:582}:queueSpots[j]
  const who=state.line[j]
  if(!who||!leaving?.includes(who))continue
  const walker=document.createElementNS(shop.namespaceURI,'g')
  walker.setAttribute('class',scared?'queueExit panicExit':angry?'queueExit angryMarch':'queueExit')
  // Bystanders flinch at the first hit. The injured shopper has already
  // reacted by the time the dust settles and can run immediately.
  const startled=scared&&!state.walkout
  const shock=startled?`<g class="queueShock">${waitingTorso(who)+g(-658,-356,customer('witness',who,false,true))}</g>`:''
  walker.innerHTML=shock+g(0,0,walkingCustomer(who.customer,who.look,scared,angry),`scale(${j?1:-1} 1)`,startled?'panicProfile':'')
  const group=document.createElementNS(shop.namespaceURI,'g')
  group.setAttribute('clip-path','url(#opening)')
  group.setAttribute('pointer-events','none')
  group.setAttribute('aria-hidden','true')
  group.append(walker)
  visitors.after(group)
  const frames=Array.from({length:13},(_,step)=>{
   const x=start.x+((j?1350:80)-start.x)*step/12
   const lean=scared?(step?12:0):4
   return {transform:atSpot({...start,x,y:start.y-(step%2)*(scared?12:7)})+` rotate(${j?lean:-lean}deg)`}
  })
  const exit=walker.animate(frames,{duration:scared?800:1350,delay:startled?900:j*140,fill:'both'})
  exit.onfinish=exit.oncancel=()=>group.remove()
 }
}
// Called when the mesh door moves: enforces payment blocks, cancels or waits for visits.
function meshChanged(){
 // The patrol stays outside. Closing the mesh must not dismiss a fighter
 // before the Tanod escorts them, or schedule a new arrival mid-escort.
 if(activePatrol()||state.walkout?.guardId!=null||state.threat?.guardId!=null)return
 if(state.riderPayment&&meshClosed()){
  state.doorPosition=0
  syncShopFront()
  return message('Pay the rider or choose Later before closing.')
 }
 if(shelterUntilMorning())return
 if(meshClosed()&&state.open&&!state.haunt&&!state.threat&&!hauntOmen){
  const visit=state.acashVisit
  // A payout, prepaid service or disputed change must be settled at the counter.
  if(state.feedback||state.handover&&!state.pendingSale||['ready','payout'].includes(visit?.stage)){
   state.doorPosition=0
   syncShopFront()
   return message('Finish the payment or refund before closing the mesh.')
  }
  const queued=!!state.line?.length
  if(queued)dismissQueue()
  state.line=[]
  delete state.joinIn
  delete state.followers
  if(!state.walkout&&!state.delivery&&(state.order.length||visit&&visit.stage!=='done')){
   delete state.acashVisit
   if(visit)delete state.cashOffer
   if(zoom.open)zoom.close()
   shop.querySelector('#passers').replaceChildren()
   shop.querySelector('#customerScene').classList.remove('walking')
   return cancelWaitingOrder('mesh')
  }
 }
 if(state.open&&!state.afterFight&&!state.order.length&&!state.acashVisit&&!state.handover&&!state.walkout&&!state.feedback)
  state.arrivalWait=state.line?.length?1:customerDelay()
 syncVisitors()
}
// If the haunt catches the shop closed and dark, ends it and jumps to 8 AM next morning.
function shelterUntilMorning(){
 if(!state.haunt||!meshClosed()||state.lightsOn!==false)return false
 finishHaunt()
 clearVisitors()
 // The apparition always arrives after midnight. This morning is already the new day.
 state.minute=480
 state.open=false
 state.lightsOn=true
 state.doorPosition=1
 delete state.previousDay
 render()
 message('Ligtas na! It’s 8 AM. Tap Open when ready.')
 return true
}
// Advances patience or the "Wait lang po" reply countdown; returns true when the customer gives up.
function waitExpired(elapsed){
 if(state.waitReply==null){
  state.patience-=elapsed
  if(state.patience>0)return false
  state.waitReply=10+state.patience
 }else state.waitReply-=elapsed
 syncWait()
 return state.waitReply<=0
}
// A popover inside the active dialog keeps the reply reachable even in a modal.
const waitNotice=document.createElement('aside')
waitNotice.id='waitNotice'
waitNotice.setAttribute('popover','manual')
waitNotice.innerHTML='<strong>Matagal pa po?</strong> <span></span><button>Wait lang po</button>'
waitNotice.querySelector('button').onclick=()=>{
 if(!(state.waitReply>0))return
 delete state.waitReply
 state.patience=30
 syncWait()
 localStorage.setItem(saveKey,JSON.stringify(state))
}
// Shows/hides the floating wait-reply popover and toggles the shop's waitingReply class.
function syncWait(){
 const active=state.waitReply>0&&!roomOpen&&!roomPush&&!state.delivery&&!gameView.inert&&!(zoom.open&&tool==='end')
 shop.classList.toggle('waitingReply',active)
 if(!active){
  waitNotice.remove()
  return
 }
 const owner=zoom.open?zoom:gameView
 if(waitNotice.parentElement!==owner)owner.append(waitNotice)
 waitNotice.querySelector('span').textContent=state.waitReply+'s'
 if(!waitNotice.matches(':popover-open'))waitNotice.showPopover()
 positionWait()
}
// Positions the wait popover near the counter in screen space (also on resize).
function positionWait(){
 if(!waitNotice.isConnected)return
 // The notice is only mounted when the storefront has settled.
 const street=shop.querySelector('#street')
 const matrix=Array.from(street.transform.baseVal).reduce((m,t)=>m.multiply(t.matrix),shop.getScreenCTM())
 const anchor=new DOMPoint(882,199).matrixTransform(matrix)
 const style=waitNotice.style
 style.fontSize=Math.max(13,Math.min(22,22*matrix.a))+'px'
 style.left=Math.max(6,Math.min(innerWidth-waitNotice.offsetWidth-6,anchor.x-waitNotice.offsetWidth/2))+'px'
 style.top=Math.max(6,Math.min(innerHeight-waitNotice.offsetHeight-10,anchor.y))+'px'
}
new ResizeObserver(positionWait).observe(shop)
zoom.addEventListener('close',syncWait)
// Returns the seat (x/y/scale and member index) for the party member whose turn it is.
function partySeat(party){
 const index=party.round%party.members.length,side=index%2
 const pair=party.members.length>side+2
 return {index,x:(side?931:580)+(pair?(index<2?-31:32):0),y:426,scale:.34}
}
// True once the table group has finished a round and is ordering drinks again.
const partyIsDrunk=party=>!!party&&party.round>0
// True only when the shopper currently at the counter is one of the drunk guests.
function partyGuestDrunk(){
 return !!state.tableOrder&&partyIsDrunk(state.party)
}
// A repeat drink order moves the unpaid shopper back to the head of the line.
// Protect money, active drags and service visits until they have been settled.
function cutWaitingLine(){
 const party=state.party
 if(!partyIsDrunk(party)||party.left||state.tableOrder||!state.line?.length||state.line[0].table||
    state.level<17||!quietShift()||
    !state.open||meshClosed()||state.delivery||state.riderPayment||state.billVisit||
    state.acashVisit||state.payment||state.cashOffer||state.qrOffer||state.feedback||
    state.handover||state.pendingSale||state.walkout||state.threat||state.haunt||hauntOmen||
    drag||cashDrag||doorDrag||replyingTo===state.order||shop.querySelector('#customerScene.walking')||
    !liquorIds.some(i=>state.displayed[i]>0))return false
 // Only two waiting shoppers are drawn; the rest of the line is offscreen.
 const displaced=state.line.filter(w=>!w.table).slice(0,queueSpots.length)
 if(!displaced.length)return false
 const current=state.order.length?{customer:state.customer,look:state.look}:null
 endVisit()
 // Tray selections do not deduct inventory until a sale is confirmed.
 state.tray=[]
 state.line=state.line.filter(w=>!w.table)
 if(current)state.line.unshift(current)
 state.cutIn=true
 delete state.arrivalWait
 delete state.followers
 delete state.declined
 state.joinIn=arrivalGap()
 expr=''
 clearMessage()
 specialOrder()
 state.patience=randomPatience()
 arriving=true
 if(!reducedMotion.matches)lineProtest=waitingDuringCut(current,displaced)
 return true
}
// With no other shoppers waiting, a guest may still join behind a lone customer.
function queueParty(){
 const party=state.party
 if(!party||party.left||state.tableOrder||meshClosed()||state.line?.some(w=>w.table))return
 if(partyIsDrunk(party)&&state.line?.length){
  if(!cutWaitingLine())return
  render()
  return true
 }
 if(state.line?.length>=queueLimit)return
 const {index}=partySeat(party)
 state.line??=[]
 state.line.push({...party.members[index],table:true})
 if(state.arrivalWait)state.arrivalWait=1
 return true
}
// Dissolves the table party and drops any seated guest from the queue.
function removeParty(){
 delete state.party
 if(state.line)state.line=state.line.filter(w=>!w.table)
}
// Each shopper has a separate short fuse, reset as soon as normal service resumes.
function tickDrunkLine(elapsed){
 const leaving=[]
 for(const who of state.line||[]){
  who.drunkWait??=10+pick(5)
  who.drunkWait-=elapsed
  if(who.drunkWait<=0)leaving.push(who)
 }
 if(leaving.length){
  dismissQueue(leaving,true)
  state.line=state.line.filter(who=>!leaving.includes(who))
  syncVisitors()
 }
}
// Per-tick queue spawning: counts down joinIn and appends visitors or party guests to state.line.
function tickQueue(elapsed){
 if(!state.open||meshClosed()||state.delivery||state.haunt||hauntOmen||state.threat||state.walkout||state.afterFight)return
 const drunk=partyGuestDrunk()
 if(drunk){
  if(shop.querySelector('#customerScene.walking'))return
  tickDrunkLine(elapsed)
  if(!quietShift())state.joinIn=Math.min(state.joinIn??6,6)
 }
 if(state.line?.length&&queueParty()){
  if(state.tableOrder)return
  syncVisitors()
  state.joinIn=arrivalGap()
  return
 }
 if((!state.order.length&&!state.acashVisit)||state.line?.length>=(quietShift()?1:queueLimit)||state.bills?.some(b=>!b.delivered))return
 state.joinIn??=queueDelay()
 state.joinIn-=elapsed
 if(state.joinIn>0)return
 delete state.joinIn
 if(state.party?.left===0&&queueParty()){
  syncVisitors()
  state.joinIn=arrivalGap()
  return
 }
 state.line??=[]
 state.line.push({...visitorFace(),fromRight:streetSide()})
 if(quietShift())state.joinIn=nightQueueGap()
 else if(drunk)state.joinIn=4+pick(3)
 else if(state.followers&&--state.followers>0)state.joinIn=arrivalGap()
 syncVisitors()
}
// Fills state.order for special/table requests; may start a party. Called from shop/orders.js.
// Table parties: round 1 is a drink plus snack; later rounds (partyIsDrunk) are liquor only.
function specialOrder(queued){
 const stocked=ids=>ids.filter(i=>state.displayed[i]>0)
 const drinks=state.level>=15?stocked(liquorIds):[]
 const snacks=stocked([...categories[0].ids,...milestones.find(m=>m.name==='Bread & Biscuits').ids])
 const tobacco=state.level>=15?stocked(tobaccoIds):[]
 const chilled=stocked(state.chilled||[])
 const evening=quietShift()
 if(!queued&&!state.queueCashOut&&state.hasTables&&state.level>=17&&evening&&!state.party&&drinks.length&&snacks.length&&pick(4)===0){
  state.party={members:Array.from({length:2+pick(3)},visitorFace),left:0,round:0}
 }
 if((!queued||queued.table)&&state.party?.left===0){
  // Round 1 adds a snack; every later round is another round of drinks only.
  if(drinks.length&&(snacks.length||partyIsDrunk(state.party))){
   const party=state.party,drink=pickOne(drinks)
   Object.assign(state,party.members[party.round%party.members.length])
   state.tableOrder='waiting'
   state.order=[[drink,Math.min(state.bags?party.members.length:1,state.displayed[drink])]]
   if(!partyIsDrunk(party))state.order.push([pickOne(snacks),1])
   if(chilled.includes(drink))state.coldOrder=drink
   return true
  }
  removeParty()
 }
 if(state.queueCashOut)return false
 // Walk-ins can arrive tipsy without owning tables. Keep table rounds,
 // cutting in line and fights tied to actual seated parties.
 if(evening&&drinks.length&&pick(4)<3){
  const drink=pickOne(drinks)
  state.tipsyBuyer=true
  state.order=[[drink,1]]
  if(chilled.includes(drink))state.coldOrder=drink
  else if(state.displayed[iceId]&&pick(4)===0)state.order.push([iceId,1])
  return true
 }
 if(chilled.length&&pick(4)===0){
  state.coldOrder=pickOne(chilled)
  state.order=[[state.coldOrder,1]]
 }else if(drinks.length&&state.displayed[iceId]&&pick(4)===0){
  state.order=[[pickOne(drinks),1],[iceId,1]]
 }else if(tobacco.length&&pick(4)===0)state.order=[[pickOne(tobacco),1]]
 else return false
 return true
}
// Per-tick table timer: removes daytime parties, and makes a tipsy party keep ordering liquor.
function tickTables(elapsed){
 if(!state.party||state.tableOrder||!state.open)return
 const party=state.party
 if(!quietShift()){removeParty();syncVisitors();return}
 if(party.left<=0)return
 party.left=Math.max(0,party.left-elapsed)
 if(!party.left){
  // After the first round the group is tipsy and keeps ordering alcoholic
  // drinks for as long as any liquor is on display. They only go home when
  // that stock runs out, the shop closes, or the party window ends.
  const moreDrinks=liquorIds.some(i=>state.displayed[i]>0)
  if(!moreDrinks)removeParty()
  else{
   party.round++
   if(state.line?.length||state.order.length||state.acashVisit)queueParty()
   else if(state.arrivalWait)state.arrivalWait=1
  }
  syncVisitors()
 }
}
// A small wordless speech bubble keeps table chatter distinct from order prompts.
function tableChat(){
 return `<g class="tableChat" aria-hidden="true">`+
  p('M-12 -10H12Q21 -10 21 0T12 10H1L-6 16L-5 10H-12Q-21 10 -21 0T-12 -10Z',paper,2)+
  many(3,i=>e(i*9-9,0,2.5,2.5,ink,0))+'</g>'
}
// Walkers live above the crowd. Repaint only their own table in street coordinates
// so the top and legs hide the same parts of a moving guest as a seated guest.
function tableForeground(seat){
 const side=seat.index%2
 return `<use class="tableForeground" href="#tableFront${side}" x="${side?931:580}" y="482" pointer-events="none"/>`
}
// Keep the lap and feet anchored to the chair while the torso leans and sips.
// The table edge covers y=-14..3 and the window sill starts at y=28.
function seatedLegs(direction){
 const leg=(x,far)=>{
  const denim=far?'#394967':'#536d95'
  return g(x,0,
   p('M-9 -4L3 -5Q10 -3 8 6L6 20H-5L-6 9Q-11 6 -9 -4Z',denim,1.5)+
   p('M-5 8Q0 5 5 7','none',1.4,'#94acca')+
   r(-6,14,13,4,'#92aaca',1.2,1.3)+
   p('M-5 18H6L10 20Q14 21 13 25H-6Z',far?'#ad4b37':'#e56b44',1.5)+
   p('M4 19L3 21M8 20L7 22','none',1.3,paper)+
   r(-6,24,20,3,paper,1.4,1.2),'','seatedLeg')
 }
 return g(0,0,e(3,26,23,2,'#39233955',0)+r(-19,-10,39,20,'#364361',7,1.6)+
  leg(-7,true)+leg(10,false),`scale(${direction} 1)`,'seatedLegs')
}
// Keep the seated legs still during the flinch, then switch to the street layer.
function startledGuest(who,x,direction,delay){
 return g(x,-56,`<g class="fightWitness" style="--leave:${delay}s">
   <g class="seatShock">${g(0,56,seatedLegs(direction))}
    <g class="startledTorso">${g(0,0,customer('witness',who),'scale(.34) translate(-658 -356)')}
    ${txt(0,-48,'!',32,'round','#ffdf60','#653224',4)}</g></g>
  </g>`)
}
// Anchor the walk at pavement height. Both shoes and the shadow travel on
// the same horizontal line, behind the chairs at either table.
function escapingGuest(who,seatX,delay){
 // The shelves are transparent through the mesh. Clear the full 1440-unit
 // opening, including the trailing foot, before ending the run.
 return g(seatX,478,`<g class="scaredExit" style="--leave:${delay}s;--exit:${1510-seatX}px">
  ${e(0,0,24,4,'#301c274d',0)}
  ${g(0,-104,tableWalker(who,1,false,true),'scale(.34)')}</g>`)
}
// SVG markup for the two table sides, seated party members, chairs and drinks.
function tableScene(guestInLine){
 if(!state.hasTables)return ''
 const witnesses=state.walkout?.witnesses
 const party=witnesses||state.party
 const walkers=[]
 const tables=[0,1].map(side=>{
  const people=(party?.members||[]).filter((_,j)=>j%2===side)
  const seats=people.length===1?[0]:[-31,32]
  const chairs=seats.map(x=>r(x-18,6,6,21,'#84382d',2,2)+r(x+12,6,6,21,'#84382d',2,2)+
   r(x-23,-56,46,69,'#923e32',9,3)+r(x-19,-51,38,27,'#e8874d',5,2)).join('')
  const guests=people.map((who,j)=>{
   if((witnesses||state.tableOrder||guestInLine)&&partySeat(party).index===j*2+side)return ''
   const skin=faceTraits(who.customer,who.look).skin
   const drunk=partyIsDrunk(party)
   const drinking=party.left>0||drunk
   const x=seats[j]
   const direction=people.length===1?(side?-1:1):(j?-1:1)
   const sip=`<g class="${drinking?'tableSip':''}">`+
    r(-9,-21,18,25,'#fff4d9',4,2)+(drinking?r(-7,-15,14,16,'#d68b24',2,0):'')+
    e(7,0,6,5,skin,1.5)+'</g>'
   const returning=partySeat(party).index===j*2+side
   // Partners are half a cycle apart: one speaks while the other takes a sip.
   const seated=`<g class="${returning?'returningGuest':''}${drunk?' drunkSeatGroup':''}" style="--seat-delay:-${j*2.6+side*1.2}s;--lean:${direction*7}deg">`+
     g(x,0,seatedLegs(direction))+
     g(x,-56,`<g class="seated${drunk?' drunkSeat':''}">${g(-658,-356,customer(drunk?'drunk':'',who))}</g>`,'scale(.34)')+
     g(x,-17,sip,`scale(${direction} 1)`)+(drunk?g(x,-114,tableChat()):'')+'</g>'
   if(!witnesses)return seated
   const delay=x<0?1.51:1.13
   walkers.push(escapingGuest(who,(side?931:580)+x,delay))
   return `<g class="beforeScare">${seated}</g>`+startledGuest(who,x,direction,delay)
  }).join('')
  const front=`<g id="tableFront${side}">`+r(-65,-14,130,17,'#b86036',5,3)+r(-53,3,12,30,'#8f4627',3)+r(41,3,12,30,'#8f4627',3)+'</g>'
   return g(side?931:580,482,chairs+guests+front)
  }).join('')
 return walkers.join('')+tables
}
// Only the next two shoppers fit shoulder to shoulder at the window.
// Maximum number of people allowed in state.line before spawning pauses.
const queueLimit=5
// Screen slots for the first two queued shoppers drawn at the counter window.
const queueSpots=[
 {x:539,y:397,scale:.75},{x:835,y:397,scale:.75}
]
// Builds a CSS transform string that places/scales a node at a queue or rider side point.
const atSpot=({x,y,scale})=>`translate(${x}px,${y}px) scale(${scale})`
// Returns the torso/shirt SVG for a waiting shopper (raincoat on wet days).
function waitingTorso(who){
 const traits=faceTraits(who.customer,who.look)
 const shirt=wetDay()?coatColor(who.look):traits.shirt
 return p('M-66 132H66L70 230H-70Z',shirt,4)+
  [-1,1].map(side=>g(0,0,p('M62 103H86L90 230H62Z',traits.skin,3),`scale(${side} 1)`)).join('')
}
// Re-renders #visitors (tables + queue), animates queue movements and syncs rider shoppers/wait UI.
function syncVisitors(){
 const layer=shop.querySelector('#visitors')
 if(!layer)return
 const line=state.open&&!meshClosed()&&!state.haunt&&!state.threat?state.line?.slice(0,queueSpots.length)||[]:[]
 syncRiderShoppers(line)
 shop.classList.toggle('hasLine',!!line.length||!!state.walkout?.queued)
 syncWait()
 const previous=new Map([...layer.querySelectorAll('#queue > g')].map(el=>[el.dataset.face,+el.dataset.place]))
 const angry=!!state.walkout?.drunk||partyGuestDrunk()&&!shop.querySelector('#customerScene.walking')
 const crowd=line.map((who,j)=>{
   const {x,y,scale}=queueSpots[j]
    const bruised=state.walkout?.bruised&&j===0
    const hit=state.walkout?.hit&&j===0&&!bruised
     const mood=bruised?'bruised':who.table?'drunk':angry?'angry':''
    const pose=expression=>g(0,0,g(-658,-356,customer(expression,who,false,true)),j?'':'rotate(-5)')
    const reaction=hit?`<g class="beforeHit">${pose(mood)}</g><g class="hurtPose">${pose('hurt')}</g>`:pose(mood)
    return `<g data-face="${who.customer}-${who.look}" data-place="${j}" transform="translate(${bruised?582:x} ${y}) scale(${scale})">`+
    `<g class="${angry?'angryPose':''}${hit?' recoiling':''}">`+
    waitingTorso(who)+reaction+'</g></g>'
 }).reverse().join('')
 if(!updateLayer(layer,`<g id="tables">${tableScene(line.some(w=>w.table))}</g><g id="queue">${crowd}</g>`)||reducedMotion.matches)return
 for(const el of layer.querySelectorAll('#queue > g')){
  const j=+el.dataset.place,old=previous.get(el.dataset.face)
  if(old===j)continue
  const seated=old==null&&line[j].table&&state.party
   const start=seated?partySeat(state.party):queueSpots[old]||{...queueSpots[j],x:(line[j].fromRight??!!j)?1360:80}
  const end=queueSpots[j]
  const frames=[{transform:atSpot(start)}]
   if(seated){
    // Replace the waiting pose just for the trip from the chair to the line.
    const pose=[...el.children]
    const walk=document.createElementNS('http://www.w3.org/2000/svg','g')
    walk.setAttribute('class','tipsy fromSeat')
    const aisleX=j===0?710:800
    walk.innerHTML=turnToShop(line[j],tableWalker(line[j],start.x>aisleX?-1:1,true),true)
    el.replaceChildren(walk)
    el.insertAdjacentHTML('afterend',tableForeground(start))
    const front=el.nextElementSibling
    frames.push({transform:atSpot(start),offset:.12},
     {transform:atSpot({...start,y:367,scale:.4}),offset:.4},
     {transform:atSpot({x:aisleX,y:345,scale:.49}),offset:.65})
    frames.push({transform:atSpot(end)})
    el.animate(frames,{duration:2650,easing:'linear'}).onfinish=()=>{
     front.remove()
     el.replaceChildren(...pose)
    }
    continue
   }
  frames.push({transform:atSpot(end)})
   el.animate(frames,{duration:old==null?1050:420,delay:old==null?j*160:0,fill:'backwards',easing:'ease-in-out'})
 }
}
// Animates seated guests fleeing during an alarm/threat, then removes the party.
function fleeTables(){
 if(!state.party)return
 const group=shop.querySelector('#tables')
 if(group&&!reducedMotion.matches){
  const runners=group.cloneNode(true)
  runners.removeAttribute('id')
  runners.querySelectorAll(':scope > g > rect,[id^="tableFront"],.tableSip').forEach(el=>el.remove())
  shop.querySelector('#street').append(runners)
  runners.animate([{transform:'translateX(0)'},{transform:'translateX(-1100px)',opacity:0}],{duration:950}).onfinish=()=>runners.remove()
 }
 removeParty()
}
