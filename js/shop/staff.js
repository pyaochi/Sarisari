// Staff app: hires (applicants), weekly wages, the delivery rider's stock bill,
// and the packer/cashier auto-serving loop. Loaded before core/actions.js and
// core/clock-market.js, which call staffAction() and tickStaff(elapsed).
// Save fields: state.staff[role]={id,until,paused}, state.stockBill, state.riderPayment, state.riderLater.
// Contracts cover seven game days, starting on the day of payment.
const staffRoles={
 delivery:['Delivery','When 10 or more products have 3 units or fewer, refills them all to 10. Extras go into storage. Drag cash to the table to pay.'],
 packer:['Order assistant','Picks and packs orders, then hands the items to the customer after payment.'],
 cashier:['Cashier','Handles cash, change, QR payments and customer Acash services.'],
 tanod:['Barangay Tanod','Stops fights, recovers stolen goods and calls the police during a holdap.']
}
const staffLevel=role=>role==='tanod'?8:17
// Candidate list; ids are array indices stored in state.staff and used in data-act values.
const applicants=[
 ['delivery','Nico',240,12,'#db7143'],['delivery','Liza',420,5,'#538fbd'],
 ['packer','Mia',300,3,'#30967f'],['packer','Ben',510,1,'#bc5941'],
 ['cashier','Jun',380,3,'#507db3'],['cashier','Ana',600,1,'#995487'],
 ['tanod','Romy',350,4,'#416799'],['tanod','Tomas',550,2,'#253d62']
].map(([role,name,wage,speed,color],id)=>({role,name,wage,speed,color,id}))
// Counts hires whose paid week has ended; drives the phone's staff badge.
const staffDue=()=>Object.values(state.staff||{}).filter(h=>h.until<=state.day).length
// Badge total: due contracts plus one if a rider delivery bill is waiting.
const staffBadge=()=>staffDue()+(state.stockBill?1:0)
// Night patrol covers the same overnight window as robberies and holdaps.
const patrolHours=()=>minutes()>=nightStart||minutes()<hauntWindow[1]
const shiftHours=role=>role==='tanod'?'6 PM – 4 AM':'8 AM – 8 PM'
// Both automation and portraits use the same availability check.
function onDuty(role){
 const hire=state.staff?.[role]
 if(!(role==='tanod'?patrolHours():ordersOpen()))return null
 return state.level>=staffLevel(role)&&hire&&!hire.paused&&hire.until>state.day?applicants[hire.id]:null
}
function staffStatus(role){
 const hire=state.staff[role]
 if(hire.until<=state.day)return 'Sweldo due · Off duty'
 return hire.paused?'Paused':onDuty(role)?'On duty':'Off shift'
}
// Builds the SVG art for an applicant's face; reused by the Staff app and staff bar.
function staffPortrait(id){
 if(applicants[id].role==='tanod')return g(0,-13,guardPortrait('calm',id),'scale(.39)')
 const {color}=applicants[id],long=[1,2,5].includes(id),skin=['#efae77','#ffcca2','#eaa676'][id%3]
 return (long?r(-36,-27,72,62,'#512e27',21,3):'')+
  p('M-36 43Q-35 14 0 14Q35 14 36 43Z',color,3)+
  p('M-12 20L0 33L12 20','#fff6d4',2)+
  e(0,-6,30,30,skin,3)+p('M-31 -4Q-37 -40 0 -40Q35 -40 31 -4Q17 -9 10 -23Q-2 -7 -31 -4Z','#523328',3)+
  [-1,1].map(s=>e(12*s,0,3,4,ink,0)+e(20*s,7,5,3,'#ee8a71',0)).join('')+
  p('M-6 10Q0 17 6 10','none',2)+
  (id<2?p('M-33 -21Q-24 -51 13 -42Q29 -38 32 -21Z',color,3)+r(-35,-24,74,9,color,4,2):
   id>3?e(-12,0,10,8,'none',2)+e(12,0,10,8,'none',2)+p('M-2 0H2','none',2):flower(-26,-18,.48))
}
// Renders the Staff app in the phone panel: hire/renew/pause buttons and the rider's bill.
function showStaff(note=''){
 const bill=state.stockBill
 const balance=state.cash
 const invoice=bill&&!onDuty('delivery')?'<div class="staffBill">Delivery saved. Call when the rider is on duty.</div>':bill?`<div class="staffBill"><b>${applicants[state.staff.delivery.id].name} · Delivery ready</b>
  ${bill.map(({name,qty,amount},j)=>row(`${qty}× ${name}`,button('Bring · '+pesos(amount),'staffBring'+j))).join('')}
  ${bill.length>1?button('Bring all · '+pesos(billTotal(bill)),'staffBringAll','primary'):''}
  <small>Pay the rider at the counter. Unpaid items stay with the rider.</small></div>`:''
 const list=Object.entries(staffRoles).map(([role,[label,description]])=>{
  if(state.level<staffLevel(role))return ''
  const hire=state.staff?.[role],paid=hire?.until>state.day
  const choices=applicants.filter(person=>person.role===role).map(person=>{
   const {id,wage,name,speed}=person,chosen=hire?.id===id
   const control=chosen&&paid?button(hire.paused?'Resume':'Pause','staffPause'+id):
    button(chosen?'Renew':'Hire','staffHire'+id,'primary',paid||balance<wage)
   const status=chosen?staffStatus(role)+(paid?` · Pay again Day ${hire.until}`:''):
    balance<wage?'Need '+pesos(wage-balance)+' more':''
   return `<div class="staffChoice ${chosen?'hired':''}"><svg viewBox="-54 -54 108 108" stroke="${ink}" stroke-linejoin="round">${staffPortrait(id)}</svg>
    <div><b>${name}</b> · ${pesos(wage)}/wk<small>${speed}s ${role==='tanod'?'response':role==='delivery'?'per trip':'per step'}</small></div>${control}
    ${status?`<small>${status}</small>`:''}</div>`
  }).join('')
  return `<div class="staffRole"><h3>${label}</h3><small>${shiftHours(role)} · ${description}</small>${choices}</div>`
 }).join('')
 phoneScreen('Staff',`<div class="staffApp">
  <div class="staffHeader"><b>Day ${state.day} · ${pesos(balance)} cash</b><small>Pay sweldo up front for 7 days. Hire one per role. Renew or switch when the week ends. Put the phone away to start serving.</small>
  ${state.staff?`<small>Weekly pay · ${pesos(Object.values(state.staff).reduce((sum,h)=>sum+applicants[h.id].wage,0))}</small>`:''}</div>
  ${note?`<p role="status">${note}</p>`:''}${invoice}${list}</div>`)
}
// Handles staff* action ids from core/actions.js: open app, hire/renew, pause, bring delivery.
function staffAction(a){
 if(state.level<8||state.haunt||state.threat||hauntOmen||state.delivery||state.feedback)return
 if(a==='staff')return showStaff()
 if(!zoom.open||!panel.querySelector('.staffApp'))return
 if(a.startsWith('staffBring'))return callStaffRider(a.slice(10))
 const person=applicants[Number(a.match(/\d+$/)?.[0])]
 if(!person||state.level<staffLevel(person.role))return
 const {role,id,wage,name}=person,hire=state.staff?.[role]
 if(a==='staffPause'+id&&hire?.id===id&&hire.until>state.day){
  hire.paused=!hire.paused
  staffWork.delete(hire)
 }else if(a==='staffHire'+id){
  if(hire?.until>state.day||state.cash<wage)return showStaff()
  state.cash=rounded(state.cash-wage)
  state.wages=rounded((state.wages||0)+wage)
  state.staff??={}
  state.staff[role]={id,until:state.day+7}
  playMoneySound(wage)
 }else return
 render()
 showStaff(`${name} · ${staffStatus(role)}`)
}

// Remember the last display location after a product sells out. Never replace
// another product or route frozen stock through an ordinary shelf.
// Rider only runs when at least this many stocked products are low.
const riderMinimum=10
// True when a stocked product has 3 units or fewer and should be refilled.
const riderLow=i=>state.stock[i]<=3
// Builds the rider's purchase list (products to refill to displayLimit, plus bags/sweets).
function stockRun(){
 const {offers}=wholesale()
 return offers.slice(0,goods.length+2).flatMap(({kind,i,name,batch,price,left})=>{
  if(kind==='product'?(!riderLow(i)||!canOrder(i)||!state.stockedIds.includes(i)):left>=5)return []
  const batches=kind==='product'?Math.ceil((displayLimit-left)/batch):1
  return [{kind,i,name,qty:batch*batches,amount:rounded(price*batches)}]
 })
}
// Sums the rounded cent amounts of rider bill lines.
const billTotal=lines=>lines.reduce((sum,line)=>sum+cents(line.amount),0)/100
// Whether a bill line is still low enough to justify buying it now.
const billLow=line=>line.kind==='product'?riderLow(line.i):state[line.kind]<5
// Selects bill lines for rider payment; key is 'All' or a stringified line index.
const riderLines=key=>state.stockBill.filter((_,j)=>key==='All'||key===String(j))
// Amount still owed on the active rider payment after notes already dragged in.
const riderDue=()=>rounded(billTotal(riderLines(state.riderPayment.key))-
 state.riderPayment.notes.reduce((sum,v)=>sum+cents(v),0)/100)
// True only when the shop is open, unblocked and the counter has no active interaction.
function staffCounterFree(){
 return state.open&&!meshClosed()&&!state.delivery&&!state.payment&&!state.pendingSale&&!state.acashVisit&&
  !state.billVisit&&!state.cashOffer&&!state.qrOffer&&!state.handover&&!state.feedback&&!state.walkout&&
  !state.waitReply&&!state.tray.length&&!drag&&!cashDrag&&!bundle&&!doorDrag&&!storageOpen&&!roomOpen&&
  !state.haunt&&!state.threat&&!hauntOmen&&replyingTo!==state.order&&!shop.querySelector('#customerScene.walking')
}
// Starts the rider payment overlay for the given bill lines; closes zoom and re-renders.
function callStaffRider(key='All'){
 if(!state.stockBill||state.riderPayment||!onDuty('delivery'))return
 if(!staffCounterFree()){
  if(zoom.open)showStaff('Open the mesh and clear the table first.')
  return
 }
 const lines=riderLines(key)
 if(!lines.length||!lines.every(billLow))return
 delete state.riderLater
 state.riderPayment={key,notes:[]}
 clearMessage()
 zoom.close()
 render()
}
// Abandons the current payment attempt, keeps state.stockBill and tells the player to retry via Staff.
function deferRider(note='Delivery saved. Call the rider again in Staff.'){
 delete state.riderPayment
 state.riderLater=true
 render()
 message(note)
}
// Animates queued shoppers aside while paying the rider, or sends them back on cancel.
// The rider borrows the window, never the order or any position in state.line.
function syncRiderShoppers(line){
 const layer=shop.querySelector('#riderShoppers')
 if(!layer)return
 if(!state.riderPayment&&!state.delivery){
  if(!layer.childElementCount)return
  if(reducedMotion.matches||state.walkout||state.haunt||state.threat||!state.open||meshClosed()){
   layer.replaceChildren()
   return
  }
  if(layer.classList.contains('returning'))return
  layer.classList.add('returning','stepping')
  const steps=Array.from(layer.children,person=>{
   const motion=person.getAnimations()[0]
   if(!motion)return
    const progress=motion.effect.getComputedTiming().localTime-motion.effect.getTiming().delay
    if(progress<=0)return
    motion.effect.updateTiming({delay:0})
    motion.currentTime=progress
    motion.reverse()
   return motion.finished
  })
  Promise.allSettled(steps).then(()=>{
   if(layer.classList.contains('returning'))layer.replaceChildren()
  })
  return
 }
 if(layer.childElementCount){
  if(!layer.classList.contains('returning'))return
  layer.replaceChildren()
 }
 layer.setAttribute('class',reducedMotion.matches?'':'stepping')
 const people=line.map((who,j)=>({
  who,front:queueSpots[j],side:j?{x:963,y:441,scale:.4}:{x:552,y:445,scale:.37}
 }))
 if(state.open&&!meshClosed()&&state.order.length)people.push({
  who:{customer:state.customer,look:state.look},
  front:{x:658,y:356,scale:1},
  side:line.length?{x:617,y:423,scale:.43}:{x:584,y:416,scale:.55}
 })
 const steps=people.map(({who,front,side},j)=>{
  const person=document.createElementNS(shop.namespaceURI,'g')
  person.dataset.face=`${who.customer}-${who.look}`
  person.style.transform=atSpot(side)
  person.innerHTML=`<g class="asidePose">${waitingTorso(who)+g(-658,-356,customer('',who,false,true))}</g>`+
   `<g class="asideWalk">${g(0,0,walkingCustomer(who.customer,who.look),`scale(${side.x<front.x?-1:1} 1)`)}</g>`
  layer.append(person)
  if(reducedMotion.matches)return
  const frames=Array.from({length:7},(_,k)=>{
   const t=k/6
   return {transform:atSpot({x:front.x+(side.x-front.x)*t,y:front.y+(side.y-front.y)*t-7*(k%2),
    scale:front.scale+(side.scale-front.scale)*t})}
  })
  return person.animate(frames,{duration:760,delay:360+j*65,fill:'both',easing:'ease-in-out'}).finished
 })
 Promise.allSettled(steps).then(()=>{
  if(!layer.classList.contains('returning'))layer.classList.remove('stepping')
 })
}
// SVG markup for the rider, speech bubble and parcel; used by world/layout.js while riderPayment is active.
function staffRiderScene(){
 const lines=riderLines(state.riderPayment.key)
 const {kind,i,qty,name}=lines[0]
 const label=lines.length>1?`${lines.length} items`:`${qty}× ${name}`
 const parcel=kind==='product'?displayArt(i):kind==='bags'?bagIcon():sweetPouch([])
 return `<g class="delivery arriving" id="staffRider">${g(865,210,
  p('M-100 -43H100Q126 -43 126 -17V46Q126 70 100 70H-70L-134 93L-110 68Q-126 64 -126 44V-17Q-126 -43 -100 -43Z','#fffbe9',4)+
  txt(0,-7,'Delivery po!',30,'pack','#993820')+
  txt(0,40,`Bayad: ${pesos(billTotal(lines))}`,25,'pack','#11635b'))+
  g(854,437,g(0,-58,parcel,'scale(.81)')+
  r(-115,-21,230,121,'#d89149',6)+p('M-115 -21H115L133 3H-133Z','#ffd690')+
  txt(0,33,label,Math.min(24,345/label.length),'pack')+
   hit('riderLater','Pay later',r(-77,42,154,46,'#fff4d0',13)+txt(0,73,'Later',24,'round','#92371e')),'scale(.73)')}</g>`
}
// Adds/removes a cash note dragged to/from the rider payout (called by ui/drag.js).
// On full payment, buys the bill lines into stock/layout and resets the delivery bill.
function moveRiderCash(value,returning,n=1){
 const {notes,key}=state.riderPayment
 if(!registerValues.includes(value))return
 if(returning){
  const j=notes.indexOf(value)
  if(j<0)return
  notes.splice(j,1)
 }else{
  if(cents(value*n)>cents(riderDue()))return
  if(billTotal(riderLines(key))>state.cash)return message('Not enough cash. Choose Later to pay for fewer items.')
  notes.push(...Array(n).fill(value))
 }
 if(riderDue()>0){
  syncPayout()
  localStorage.setItem(saveKey,JSON.stringify(state))
  return
 }
 const bill=state.stockBill,lines=riderLines(key)
 if(!lines.every(billLow))return deferRider('Stock changed. No cash taken.')
 const layout=state.layout.slice()
 // Reserve assigned shelves before using free space for products without a slot.
 const products=lines.filter(line=>line.kind==='product'&&!inCooler(line.i))
 for(const {i} of products){
  const slot=state.staffSlots?.[i]
  if(!layout.includes(i)&&slot!=null&&slot<layout.length&&layout[slot]==null&&fitsShelf(i,slot))layout[slot]=i
 }
 for(const {i} of products){
  if(layout.includes(i))continue
  const slot=layout.findIndex((v,j)=>v==null&&fitsShelf(i,j))
  if(slot>=0)layout[slot]=i
 }
 const sum=billTotal(lines)
 if(!purchase(sum))return deferRider('Not enough cash in the Cash Box.')
 delete state.riderPayment
 state.layout=layout
 for(const {kind,i,qty} of lines){
  if(kind==='product'){
   state.stock[i]+=qty
    state.displayed[i]=inCooler(i)||layout.includes(i)?Math.min(displayLimit,state.stock[i]):0
  }else state[kind]+=qty
 }
 state.stockBill=bill.filter(line=>!lines.includes(line))
 if(!state.stockBill.length)delete state.stockBill
 playMoneySound(sum)
 zoom.close()
 if(state.open&&!state.order.length&&!state.arrivalWait&&!state.walkout&&!state.acashVisit&&!state.billVisit&&state.displayed.some(Boolean))state.arrivalWait=1
 render()
 message(`Paid ${pesos(sum)} · ${lines.length} restocked`)
}

// Temporary progress belongs to the current hire and customer. Only completed
// actions affect the saved sale, so reloading cannot repeat a debit.
// Per-hire in-progress task timers keyed by the state.staff[role] object; not saved.
const staffWork=new WeakMap()
// Advances a hire's current task by elapsed seconds and calls finish() once when it completes.
function staffStep(person,owner,label,elapsed,finish){
 const hire=state.staff[person.role]
 let task=staffWork.get(hire)
 if(task?.owner!==owner||task.label!==label){
  task={owner,label,left:person.speed}
  staffWork.set(hire,task)
 }
 if((task.left-=elapsed)>0)return
 staffWork.delete(hire)
 finish()
}
// Runs the delivery hire: drops sold-out bill lines and periodically builds a new rider bill.
function tickDelivery(elapsed){
 const rider=onDuty('delivery')
 if(!rider||state.delivery||state.pendingSale||state.feedback)return
 if(state.stockBill&&!state.stockBill.every(billLow)){
  state.stockBill=state.stockBill.filter(billLow)
  if(!state.stockBill.length)delete state.stockBill
  localStorage.setItem(saveKey,JSON.stringify(state))
  if(zoom.open&&panel.querySelector('.staffApp'))showStaff('Delivery updated.')
  return
 }
 // Never add to a bill under the player's finger while they are approving it.
 if(state.stockBill&&zoom.open&&panel.querySelector('.staffApp'))return
 const billed=new Set(state.stockBill?.map(line=>line.i??line.kind))
 const low=state.stockedIds.filter(i=>!billed.has(i)&&riderLow(i)&&canOrder(i))
 if(low.length<riderMinimum){
  staffWork.delete(state.staff.delivery)
  return
 }
 staffStep(rider,state,'Buying stock',elapsed,()=>{
  state.stockBill=(state.stockBill||[]).concat(stockRun().filter(line=>!billed.has(line.i??line.kind)))
  delete state.riderLater
  localStorage.setItem(saveKey,JSON.stringify(state))
  message(`${rider.name}: Delivery ready! ${pesos(billTotal(state.stockBill))} due.`)
  if(zoom.open&&panel.querySelector('.staffApp'))showStaff()
  else if(zoom.open&&panel.querySelector('.appIcon[data-act=staff]'))phoneHome()
 })
}
// Greedily breaks an amount into register denominations for cashier change/payout.
function staffCash(amount){
 let left=cents(amount)
 const notes=[]
 for(const value of registerValues){
  while(left>=cents(value)){notes.push(value);left-=cents(value)}
 }
 return notes
}
// Advances a cashier through an Acash visit stage (accept, confirm, cash, fulfill, payout).
function staffAcash(person,visit,elapsed){
 const {kind,stage}=visit
 if(visit.refunded||acashDispute()||stage==='done')return
 if(kind==='out'&&stage!=='payout'&&state.cash<visit.amount||
    kind!=='out'&&state.acash<orderAcashCost(visit))return
 if(stage==='payout'&&!payoutDue())return
 staffStep(person,visit,stage,elapsed,()=>{
  if(stage==='request')acashAction('acashAccept')
  if(stage==='review')acashAction('acashConfirm')
  if(stage==='cash')collectCash()
  if(stage==='ready')fulfillPrepaid(visit)
  if(stage==='payout'){
   visit.notes=[...(visit.notes||[]),...staffCash(payoutDue())]
   visit.collectIn=2
   playMoneySound(visit.amount)
   render()
  }
  staffFlight('cashier',stage==='payout'?tenderArt(visit.amount):phone())
 })
}
// Runs packer and cashier automation at the counter: packing, QR, cash, change, handover.
function tickCounterStaff(elapsed){
 if(!state.open||state.delivery||state.billVisit||state.walkout||state.feedback||state.arrivalWait||
    storageOpen||roomOpen||zoom.open||drag||cashDrag||bundle||doorDrag||shop.querySelector('#customerScene.walking'))return
 const cashier=onDuty('cashier'),packer=onDuty('packer')
 if(state.acashVisit)return cashier&&staffAcash(cashier,state.acashVisit,elapsed)
 const order=state.order
 if(!order.length||replyingTo===order)return
 if(state.handover){
   if(!packer||customerSeesRoach())return
  return staffStep(packer,order,'Handover',elapsed,()=>{
   const units=trayUnits(state.tray)
   const art=needsBag(state.tray)?bagIcon(state.tray):units.map((unit,j)=>
    g((j-(units.length-1)/2)*85,0,unit.sweets?sweetPouch(unit.sweets,false):icon(unit.v),
      `scale(${unit.sweets?.length>1 ? .5 : .8})`)).join('')
   staffFlight('handover',art)
   action('handover')
  })
 }
 if(state.payment||state.cashOffer||state.qrOffer){
  if(!cashier)return
  if(state.qrOffer)return staffStep(cashier,order,'Scan QR',elapsed,()=>{
   action('scanQR')
   staffFlight('cashier',phone())
  })
  if(state.cashOffer)return staffStep(cashier,order,'Collect',elapsed,()=>{
   const amount=state.cashOffer
   collectCash(true)
   staffFlight('cashier',tenderArt(amount))
  })
  if(state.payment<total())return
  return staffStep(cashier,order,'Change',elapsed,()=>{
   if(state.hasRegister)state.rung=state.tray.slice()
   coins=staffCash(rounded(state.payment-total()))
   playMoneySound(state.payment)
   if(coins.length)staffFlight('change',tenderArt(changeTotal()))
   action('sell')
  })
 }
 if(!packer||!dock.inert)return
 const missing=order.find(([i])=>!state.stock[i])
 if(missing)return staffStep(packer,order,'Substitute',elapsed,()=>declineRequest(missing[0]))
 const extra=state.tray.findIndex((i,j)=>state.tray.slice(0,j+1).filter(v=>v===i).length>(order.find(([id])=>id===i)?.[1]||0))
 if(extra>=0)return staffStep(packer,order,'Return item',elapsed,()=>action('remove'+extra))
 for(const [i,n] of order){
  const qty=n-state.tray.filter(v=>v===i).length
  if(!qty)continue
  if(state.displayed[i]<n&&state.stock[i]>=n&&(inCooler(i)||state.layout.includes(i))){
   state.displayed[i]=Math.min(displayLimit,state.stock[i])
  }
  if(state.displayed[i]<n||pouches(state.tray.concat(Array(qty).fill(i)))>state.plastic)return
  return staffStep(packer,order,'Pick '+i,elapsed,()=>{
   action('buy'+i,qty)
   playProductSound(i)
   staffFlight('packer',icon(i),i)
  })
 }
 if(matches()&&needsBag(state.tray)&&state.bags)staffStep(packer,order,'Bagging',elapsed,()=>{
  action('dropBag')
  staffFlight('packer',bagIcon(state.tray))
 })
}
// Main per-tick entry point called from core/clock-market.js: delivery, counter work, staff bar.
function tickStaff(elapsed){
 if(state.level<17||!ordersOpen()||state.haunt||hauntOmen||state.threat||state.riderPayment)return
 tickDelivery(elapsed)
 if(state.stockBill&&!state.riderLater&&!zoom.open&&staffCounterFree()&&onDuty('delivery'))return callStaffRider()
 tickCounterStaff(elapsed)
}
// Right-align hired profiles, keeping the same Staff shortcut off shift.
function syncStaff(){
 const layer=shop.querySelector('#staffBar')
 if(!layer)return
 if(!state.staff||state.level<8||state.haunt||state.threat||state.delivery||state.feedback||storageOpen)
  return updateLayer(layer,'')
 const roles=Object.keys(staffRoles).filter(role=>state.staff[role]&&state.level>=staffLevel(role))
 updateLayer(layer,roles.map((role,j)=>{
  const {id}=state.staff[role],active=onDuty(role)
  const label=[staffRoles[role][0],applicants[id].name,staffStatus(role),shiftHours(role)].join(' · ')
  return g(145-(roles.length-1-j)*99,46,hit('staff',label,
   e(0,0,44,44,active?'#fff0c5':'#d4d5d6',4)+
   `<g class="${active?'available':'unavailable'}">${g(0,0,staffPortrait(id),'scale(.84)')}</g>`+
   e(32,30,12,12,active?'#45da72':'#969ca3',3)), '','staff-'+role)
 }).join(''))
}
// Plays a short flying-item animation between shelf, tray, guest and register.
// Map animated pickups into the shop's coordinate system in either orientation.
function staffFlight(kind,art,i){
 if(reducedMotion.matches)return
 const center=selector=>{
  const rect=shop.querySelector(selector)?.getBoundingClientRect()
  if(!rect?.width)return
  return new DOMPoint(rect.x+rect.width/2,rect.y+rect.height/2).matrixTransform(shop.getScreenCTM().inverse())
 }
 const tray=center('#tray'),guest=center('#customerScene .counterGuest')||center('#customerScene')||tray
 const shelf=center(`#merchandise [data-id="buy${i}"]`)||center('#stockDrawer')
 const register=center('#deskTools [data-id="calc"]')
 const [from,to]=kind==='packer'?[shelf,tray]:
  kind==='handover'?[tray,guest]:kind==='change'?[register,guest]:[guest,register]
 if(!from||!to)return
 const node=document.createElementNS(shop.namespaceURI,'g')
 node.setAttribute('pointer-events','none')
 node.setAttribute('aria-hidden','true')
 node.classList.add('staffFlight')
 node.innerHTML=g(0,0,art,'scale(.7)')+e(-24,36,13,10,'#f5b889',3)+e(24,36,13,10,'#f5b889',3)
 shop.append(node)
 const frames=[from,{x:(from.x+to.x)/2,y:(from.y+to.y)/2-88},to].map(({x,y},k)=>({
  transform:`translate(${x}px,${y}px) scale(${k===1?1:.6}) rotate(${k===1?-9:0}deg)`,opacity:k===2?0:1
 }))
 const motion=node.animate(frames,{duration:720,easing:'ease-in-out'})
 motion.onfinish=motion.oncancel=()=>node.remove()
}
