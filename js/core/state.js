// Core save state: owns the shared `state` object, loads/migrates it from localStorage,
// defines the `fresh()` save shape and exposes layout, packing and money helpers.
// Initialize after goods, catalog and phone definitions, before staff and clock setup.
// Must stay backward compatible with existing `sari-shop-1` / `sari-practice-1` saves:
// never reorder product IDs; add new fields with `??=` defaults and migration guards.
const shop=document.querySelector('#shop'),zoom=document.querySelector('#zoom'),panel=document.querySelector('section'),toast=document.querySelector('#toast')
const dock=document.querySelector('#counterTools')
const gameView=shop.closest('main')
const localShop=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const practiceKind=localShop?new URLSearchParams(location.search).get('practice'):null
const saveKey=practiceKind?'sari-practice-1':'sari-shop-1'
// Small random helper: returns a random integer in [0, n).
const pick=n=>Math.floor(Math.random()*n)
// True when product i is one of the 17 starter goods or ice.
const starterProduct=i=>i<17||i===iceId
// Builds a brand-new Day 1 save; used for missing saves and restarts. Must list every field a new game needs.
const fresh=()=>({
 weaponStock:initialWeapons(),
 catFood:0,
  open:false,lightsOn:true,meshUpgrades:0,day:1,minute:480,sales:0,revenue:0,salesCredit:0,spent:0,extraChange:0,shortChange:0,
 cash:500,acash:0,acashFees:0,acashNumber:String(100+pick(900)),bags:0,plastic:0,payment:0,handover:0,markup:20,
 look:Math.floor(Math.random()*10000),
 stock:goods.map(()=>0),displayed:goods.map(()=>0),layout:shelfPlaces.map(()=>null),
  price:goods.map(a=>a[1]),stockedIds:[],marketPrices:goods.map(a=>a[1]),
 order:[],customer:0,tray:[],extra:[],served:0
})
let state=JSON.parse(localStorage.getItem(saveKey))||fresh()
state.acash??=0
state.acashFees??=0
state.acashNumber??=newAcashNumber(state.acashVisit?.number)
// A stale installation flag must never give an early shop access to Acash.
if(!acashUnlocked()){
 const visit=state.acashVisit
 if(visit?.stage==='ready'||visit?.stage==='payout')state.deferredAcashVisit=visit
 if(visit?.stage==='cash')delete state.cashOffer
 delete state.acashVisit
 delete state.queueCashOut
 delete state.hasAcash
}else{
 if(!state.hasAcash)state.acashAvailable=false
 state.hasAcash=true
}
if(incomingAcash())state.acashVisit.number??=newAcashNumber(state.acashNumber)
// Older saves kept customer Load/Cash in requests in a phone-only review step
// that never collected cash. Resume them at the counter as unpaid requests.
if(state.acashVisit&&prepaidKinds.includes(state.acashVisit.kind)){
 state.acashVisit.number??=newAcashNumber(state.acashNumber)
 if(state.acashVisit.stage==='review')state.acashVisit.stage='request'
}
// Build the known-customer list from the active visit and past customer
// transactions so old saves can still use manual Send Acash on real numbers.
state.acashNumbers??=[]
if(state.acashVisit?.number)rememberAcashCustomer(state.acashVisit.number)
for(const entry of state.acashHistory||[])
 if(['Cash out','Load','Customer cash in','Refund'].includes(entry.label))rememberAcashCustomer(entry.number)
state.weaponStock={...initialWeapons(),...state.weaponStock}
// Legacy saves recorded each paid upgrade as a complete block of extra slots.
if(state.meshUpgrades==null){
 const extra=(state.layout?.length??0)-shelfPlaces.length
 state.meshUpgrades=Math.max(0,Math.min(shelfCosts.length,Math.floor(extra/slotsPerExpansion)))
}
// Append new products without shifting IDs in saved orders or deliveries.
goods.forEach(([,base],i)=>{
 state.stock[i]??=0
 state.price[i]??=base
 if(state.displayed)state.displayed[i]??=0
 if(state.marketPrices)state.marketPrices[i]??=base
 if(state.lastMarket)state.lastMarket[i]??=base
})
// Old saves did not track sold-out starter products. Preserve stocked items,
// previously purchased extras and any non-default selling prices.
state.stockedIds??=goods.flatMap(([,base],i)=>
 state.stock[i]>0||state.extra.includes(i)||(starterProduct(i)&&state.price[i]!==base)?[i]:[])
// Product IDs currently in stock (quantity above zero); used by the price editor.
const stockedProducts=()=>state.stock.flatMap((qty,i)=>qty>0?[i]:[])
// Preserve transactions already in progress when upgrading an older shop.
state.open??=!!(state.tray.length||state.cashOffer||state.payment||state.handover||state.feedback)
if(state.delivery&&!Array.isArray(state.delivery))state.delivery=[state.delivery]
// Grandfather stores with frozen groceries or a paid shipment in transit.
state.hasFridge??=frozenCategory.ids.some(i=>state.stock[i]>0||state.delivery?.some(line=>line.kind==='product'&&line.i===i))
const displayLimit=10
// Units of product i kept in the center drawer (stock not on display).
const inDrawer=i=>state.stock[i]-state.displayed[i]
// Unpaid items leave the shelf when placed on the table. The tray itself
// records the reservation, so undoing a drop or canceling restores it.
// Paid items awaiting handover have already been deducted at checkout.
function remainingUnits(i,quantity=state.displayed[i]){
 if(state.pendingSale||state.handover||state.feedback)return quantity
 return Math.max(0,quantity-state.tray.filter(id=>id===i).length)
}
// Startup migration: moves non-snack products out of the top hook row into free, snack or needed slots without changing total stock.
function migrateHooks(){
 // Move old displays without changing total stock or interrupting an order.
 // True when product i is on the tray or in the current order, so its display must be kept.
 const needed=i=>state.tray.includes(i)||state.order.some(([id])=>id===i)
 for(let hook=0;hook<hookCount;hook++){
  const i=state.layout[hook]
  if(i==null||isSnack(i))continue
  state.layout[hook]=null
  // Finds the first non-hook shelf slot at or below hookCount matching the given predicate.
  const lower=match=>state.layout.findIndex((id,slot)=>slot>=hookCount&&match(id))
  let slot=lower(id=>id==null)
  if(slot<0)slot=lower(isSnack)
  if(slot<0&&needed(i))slot=lower(id=>!needed(id))
  if(slot<0){state.displayed[i]=0;continue}
  const previous=state.layout[slot]
  if(isSnack(previous))state.layout[hook]=previous
  else if(previous!=null)state.displayed[previous]=0
  state.layout[slot]=i
 }
}
// Repairs state.layout/displayed against current shelf capacity and cooler rules; run at load and at the start of render().
function syncLayout(){
 state.layout??=legacyLayout()
 const capacity=displayCapacity()
 // Keep any surplus inventory in storage, outside the customer selection pool.
 if(state.layout.length>capacity){
  for(const i of state.layout.splice(capacity)){
   if(i!=null&&state.displayed&&!state.layout.includes(i))state.displayed[i]=0
  }
 }
 while(state.layout.length<capacity)state.layout.push(null)
 // Older saves tracked total stock and shelf locations only.
 state.displayed??=state.stock.map((qty,i)=>state.layout.includes(i)?Math.min(displayLimit,qty):0)
 for(const i of [...coldIds,...(state.chilled||[])])state.displayed[i]=Math.min(displayLimit,state.stock[i])
 if(state.staff?.delivery){
  const slots=state.staffSlots??={}
  state.layout.forEach((i,j)=>{if(i!=null&&!inCooler(i))slots[i]=j})
 }
 state.layout=state.layout.map(i=>i!=null&&!inCooler(i)&&state.displayed[i]>0?i:null)
}
// True when product i must stay in the fridge/cooler rather than on shelves.
const inCooler=i=>isCold(i)||!!state.chilled?.includes(i)
syncLayout()
migrateHooks()
// Stock stays in the inventory when its display slot is cleared.
// Product IDs that currently have drawer stock available to place (excludes cooler items).
const storedItems=()=>goods.map((_,i)=>i).filter(i=>!inCooler(i)&&inDrawer(i)>0)
let storageOpen=false,placing=null,drawerPage=0
state.bags??=10
state.plastic??=25
state.catFood??=0
state.payment??=0
// Paid total still on the tray, waiting to be handed to the customer. Zero when none.
state.handover??=0
if(state.handover&&(state.payment||state.feedback||!state.tray.length||!state.order.length))state.handover=0
state.look??=Math.floor(Math.random()*10000)
// Older saves recorded net receipts. A pending change error can still be separated.
const legacyChange=state.extraChange===undefined
if(legacyChange){
 const difference=state.feedback||0
 state.revenue+=difference
 state.extraChange=Math.max(0,difference)
 state.shortChange=Math.max(0,-difference)
}
// Older saves may still be showing a warning for money already kept.
if(state.feedback>0&&!state.pendingSale&&(!state.returner||legacyChange)){
 state.feedback=0
 state.arrivalWait=customerDelay()
}
if(!(state.feedback>0))delete state.returner
// Converts pesos to integer centavos for exact money arithmetic.
const cents=n=>Math.round(n*100)
// Rounds a peso amount to two decimals.
const rounded=n=>cents(n)/100
// Keep previously saved level progress separate from today's sales.
state.salesCredit??=Math.min(milestones[(state.level??1)-1]?.sales??0,
 state.pastRevenue??milestones[state.level-2]?.sales??0)
delete state.pastRevenue
const sweetItems=categories.find(c=>c.name==='Candies & Sweets').ids,plasticBatch=20,plasticPrice=5
const sweetCategory=new Set(sweetItems)
// Tingi plastic pouches needed: one per five sweets in the given item list.
const pouches=items=>Math.ceil(items.filter(i=>sweetCategory.has(i)).length/5)
const cannedGoods=new Set(categories.find(c=>c.name==='Canned Goods').ids)
// Counts table/bag packing units: sweets pack 5 per pouch, other items count individually.
function packingCount(items){
 const sweets=items.filter(i=>sweetCategory.has(i)).length
 return items.length-sweets+Math.ceil(sweets/5)
}
// True when the packed items require a cellophane bag (3+ packing units).
const needsBag=items=>packingCount(items)>=3
if(state.qrOffer&&!acashEnabled()){
 if(needsBag(state.tray))state.bags++
 delete state.qrOffer
}
// Formats an amount as Philippine pesos for UI text.
function pesos(amount){
 amount=rounded(amount)
 return '₱'+amount.toLocaleString('en-PH',{minimumFractionDigits:amount%1?2:0,maximumFractionDigits:2})
}
// Deducts cost from cash and adds it to spent; returns false (no side effects) when cash is short.
function purchase(cost){
 if(state.cash<cost)return false
 state.cash=rounded(state.cash-cost)
 state.spent=rounded(state.spent+cost)
 return true
}
