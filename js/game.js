const shop=document.querySelector('#shop'),zoom=document.querySelector('#zoom'),panel=document.querySelector('section'),toast=document.querySelector('#toast')
const dock=document.querySelector('#counterTools')
const gameView=shop.closest('main')
const practiceKind=new URLSearchParams(location.search).get('practice')
const saveKey=practiceKind?'sari-practice-1':'sari-shop-1'
const pick=n=>Math.floor(Math.random()*n)
const starterProduct=i=>i<17||i===iceId
const fresh=()=>({
 weaponStock:initialWeapons(),
  open:false,lightsOn:true,meshUpgrades:0,day:1,minute:480,sales:0,revenue:0,salesCredit:0,spent:0,extraChange:0,shortChange:0,
 cash:500,bags:0,plastic:0,payment:0,handover:0,markup:20,
 look:Math.floor(Math.random()*10000),
 stock:goods.map(()=>0),displayed:goods.map(()=>0),layout:shelfPlaces.map(()=>null),
 price:goods.map(a=>a[1]),marketPrices:goods.map(a=>a[1]),
 order:[],customer:0,tray:[],extra:[],served:0
})
let state=JSON.parse(localStorage.getItem(saveKey))||fresh()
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
// Preserve transactions already in progress when upgrading an older shop.
state.open??=!!(state.tray.length||state.cashOffer||state.payment||state.handover||state.feedback)
if(state.delivery&&!Array.isArray(state.delivery))state.delivery=[state.delivery]
const displayLimit=10
const inDrawer=i=>state.stock[i]-state.displayed[i]
function migrateHooks(){
 // Move old displays without changing total stock or interrupting an order.
 const needed=i=>state.tray.includes(i)||state.order.some(([id])=>id===i)
 for(let hook=0;hook<hookCount;hook++){
  const i=state.layout[hook]
  if(i==null||isSnack(i))continue
  state.layout[hook]=null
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
 // Ice stays cold in the fridge, including any reserve beyond the front row.
 state.displayed[iceId]=Math.min(displayLimit,state.stock[iceId])
 state.layout=state.layout.map(i=>i!=null&&state.displayed[i]>0?i:null)
}
syncLayout()
migrateHooks()
// Stock stays in the inventory when its display slot is cleared.
const storedItems=()=>goods.map((_,i)=>i).filter(i=>i!==iceId&&inDrawer(i)>0)
let storageOpen=false,placing=null,drawerPage=0
state.bags??=10
state.plastic??=25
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
const cents=n=>Math.round(n*100)
const rounded=n=>cents(n)/100
// Keep previously saved level progress separate from today's sales.
state.salesCredit??=Math.min(milestones[(state.level??1)-1]?.sales??0,
 state.pastRevenue??milestones[state.level-2]?.sales??0)
delete state.pastRevenue
const sweetItems=[4,5,6],plasticBatch=20,plasticPrice=5
// Count the whole sweets category once for packing. Only loose sweets use tingi plastic.
const sweetCategory=new Set(categories.find(c=>c.name==='Candies & Sweets').ids)
const cannedGoods=new Set(categories.find(c=>c.name==='Canned Goods').ids)
function packingCount(items){
 const sweets=items.filter(i=>sweetCategory.has(i)).length
 return items.length-Math.max(0,sweets-1)
}
const needsBag=items=>packingCount(items)>=3
function pesos(amount){
 amount=rounded(amount)
 return '₱'+amount.toLocaleString('en-PH',{minimumFractionDigits:amount%1?2:0,maximumFractionDigits:2})
}
function purchase(cost){
 if(state.cash<cost)return false
 state.cash=rounded(state.cash-cost)
 state.spent=rounded(state.spent+cost)
 return true
}
// Resume older saves at their last sale-based time.
const minutesPerDay=24*60,minuteMs=1000
state.minute??=Math.min(480+state.sales*30,minutesPerDay-1)
const minutes=()=>state.minute
const ordersOpen=()=>minutes()>=8*60&&minutes()<20*60
if(state.delivery)state.deliveryDay??=state.day
function syncOrderAccess(){
 const open=ordersOpen()
 if(panel.querySelector('[data-act="orderRefills"]'))refreshRefillTotal()
 if(!open&&panel.querySelector('.cartTotal'))return phoneHome()
 for(const button of panel.querySelectorAll('[data-act="orders"],[data-act^="shopLevel"]')){
  button.disabled=!open
  button.title=open?'':'Orders reopen at 8 AM'
 }
 const hours=panel.querySelector('.riderHours')
 if(hours)hours.textContent=open?'Rider hours: 8 AM – 8 PM':'Orders closed · Reopens at 8 AM'
}
const timeText=()=>`${Math.floor(minutes()/60)%12||12}:${String(minutes()%60).padStart(2,'0')} ${minutes()<720?'AM':'PM'}`
const dayName=()=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][(state.day-1)%7]
// Keep the current prices from older saves until the next Monday.
state.marketPrices??=goods.map(([,base],i)=>base+(state.day===1||base<3?0:(state.day*13+i*7)%5-2))
const week=()=>Math.ceil(state.day/7)
const market=i=>state.marketPrices[i]
// Compare the price of one of each product, independent of what the player stocks or charges.
function marketChange(){
 if(!state.lastMarket)return 0
 const basket=prices=>prices.reduce((sum,price)=>sum+cents(price),0)
 const previous=basket(state.lastMarket)
 return Math.round((basket(state.marketPrices)-previous)*1000/previous)/10
}
const marketMarkup=()=>Math.max(0,rounded(20+marketChange()))
// Replace any manually chosen rate in an old save. Keep its selling prices intact.
state.markup=marketMarkup()
function updateWeeklyMarket(){
 state.lastMarket=state.marketPrices
 state.marketPrices=goods.map(([,base],i)=>{
  const previous=state.lastMarket[i]
  const range=base<3 ? .5 : Math.max(1,Math.ceil(base*.15))
  const low=Math.max(.5,base-range),high=base+range
  const direction=previous<=low?1:previous>=high?-1:pick(2)?1:-1
  const step=base<3 ? .25*(1+pick(2)) : .5*(1+pick(Math.max(2,Math.round(base*.16))))
  return Math.max(low,Math.min(high,previous+direction*step))
 })
 state.markup=marketMarkup()
 message(`Week ${week()} · Base markup: ${state.markup}%. Check Presyo.`)
}
function startNextDay(minute){
 closePowerDay()
 if(!state.haunt&&!state.threat)resetHauntScene()
 delete state.hauntDoneDay
 // An overnight shift needs the closing figures before today's counters reset.
 if(minute===0){
  const {day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen}=state
  state.previousDay={day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen,powerPaid:state.powerPaid}
 }else delete state.previousDay
 state.day++
 rollWeather()
 state.minute=minute
 state.salesCredit=Math.min(levelSales(),nextLevelGoal()?.sales??0)
 state.sales=state.revenue=state.spent=state.extraChange=0
 state.cashStolen=state.itemsStolen=0
 state.powerPaid=0
 // Change still owed follows the customer across midnight.
 state.shortChange=Math.max(0,-(state.feedback||0))
 if((state.day-1)%7===0)updateWeeklyMarket()
}
function syncClocks(root){
 const label=timeText()
 for(const digits of root.querySelectorAll('.clockDigits text,.liveTime')){
  if(digits.textContent!==label)digits.textContent=label
 }
 for(const button of root.querySelectorAll('[data-id="clock"]')){
  if(button.getAttribute('aria-label')==='Time: '+label)continue
  button.setAttribute('aria-label','Time: '+label)
  button.querySelector('title').textContent='Time: '+label
 }
 for(const hand of root.querySelectorAll('.hourHand,.minuteHand')){
  const angle=hand.classList.contains('hourHand')?minutes()/2:minutes()*6
  const rotation=`rotate(${angle%360})`
  if(hand.getAttribute('transform')!==rotation)hand.setAttribute('transform',rotation)
 }
 if(root===shop)document.body.classList.toggle('nearMidnight',minutes()>=minutesPerDay-30)
}
function refreshDay(){
 updateLayer(shop.querySelector('#status'),statusBoard())
 const monday=(state.day-1)%7===0
 if(monday){
  // The new market can change the price highlighting on the shelves.
  updateLayer(shop.querySelector('#merchandise'),shelves())
  updateLayer(shop.querySelector('#fixtures'),counter())
  showMesh(pinnedMesh,true)
 }
 resize()
 if(!zoom.open)return
 if(['calendar','cash'].includes(tool)||monday&&['prices','book'].includes(tool))openTool(tool)
 if(tool==='phone'){
  if(panel.querySelector('.billList'))return showBills()
  const bills=panel.querySelector('.billButton')
  if(bills)bills.outerHTML=billButton()
  const date=panel.querySelector('.phoneDate')
  if(date)date.textContent=`${dayName()} · Day ${state.day}`
  const card=panel.querySelector('.levelCard')
  if(card)card.outerHTML=levelCard()
  if(monday&&panel.querySelector('.cartTotal'))showWholesale()
 }
}
// Keep the register, active drags and customer animations mounted as time passes.
function advanceClock(count){
 const wasOpen=ordersOpen()
 let time=minutes()+count
 const rolledOver=time>=minutesPerDay,visitor=state.haunt||state.threat
 while(time>=minutesPerDay){
  meterPower(minutesPerDay-minutes())
  time-=minutesPerDay
  startNextDay(0)
 }
 meterPower(time-minutes())
 state.minute=time
 if(wasOpen!==ordersOpen()||rolledOver){
  if(zoom.open)syncOrderAccess()
  if(state.delivery)updateLayer(shop.querySelector('#customerScene'),windowScene())
 }
 if(rolledOver)refreshDay()
 refreshStreetTime()
 syncHaunts()
 neighborhoodLife.sync()
 syncClocks(shop)
 if(zoom.open)syncClocks(panel)
 const receipt=dock.querySelector('.registerTime')
 if(receipt)receipt.textContent=`Day ${state.day} · ${timeText()}`
 if(visitor!==(state.haunt||state.threat))return render()
 if(state.threat)return tickThreat(count)
 if(state.billVisit&&(!ordersOpen()||minutes()>=1080))return finishBillVisit()
 updateCustomerWait(count)
 if(rolledOver||time%10===0)localStorage.setItem(saveKey,JSON.stringify(state))
}
let clockTimer,nextMinute
function tickClock(){
 if(document.hidden)return
 const count=1+Math.floor((performance.now()-nextMinute)/minuteMs)
 if(count>0){
  nextMinute+=count*minuteMs
  advanceClock(count)
 }
 clockTimer=setTimeout(tickClock,Math.max(0,nextMinute-performance.now()))
}
function resetClockTimer(){
 clearTimeout(clockTimer)
 if(document.hidden||gameView.inert||zoom.open&&tool==='end')return
 nextMinute=performance.now()+minuteMs
 clockTimer=setTimeout(tickClock,minuteMs)
}
function pauseClock(){
 clearTimeout(clockTimer)
 if(gameView.inert)return
 localStorage.setItem(saveKey,JSON.stringify(state))
}
// Preserve existing whole-peso wholesale quotes; interpolate between them.
const wholesaleQuote=price=>Math.max(.5,Math.floor(price*.65))
function cost(i){
 const price=market(i)
 if(price<1)return Math.max(.25,Math.floor(price*2)/4)
 const low=Math.floor(price)
 return wholesaleQuote(low)+(price-low)*(wholesaleQuote(low+1)-wholesaleQuote(low))
}
// Calculate in centavos and tenths of a percent, within the selling price limit.
const basePrice=i=>Math.min(9999,Math.floor(cents(market(i))*(1000+Math.round(state.markup*10))/1000))/100
const overpriced=i=>state.price[i]>basePrice(i)
const priceColor=(i,normal=ink)=>overpriced(i)?'#ce1f22':normal
function markupLabel(i){
 const percent=Math.round((state.price[i]-market(i))*1000/market(i))/10
 return `${percent>0?'+':''}${percent}%${overpriced(i)?' · Overpriced':''}`
}
function priceRow(i){
 const delta=state.lastMarket?market(i)-state.lastMarket[i]:0
 const trend=delta?` <span class="trend" title="Last week: ${pesos(state.lastMarket[i])}">${delta>0?'↑':'↓'}${pesos(Math.abs(delta))}</span>`:''
 const warning=overpriced(i)?'overpriced':''
 const info=`${goods[i][0]}<small>Market ${pesos(market(i))}${trend} · Cost ${pesos(cost(i))}</small>
 <small class="rate ${warning}">${markupLabel(i)}</small>`
 return row(info,button('Set '+pesos(basePrice(i)),'base'+i,'basePrice',state.price[i]===basePrice(i))+
  button('−','less'+i,'',state.price[i]<=cost(i))+
  `<label class="priceEntry ${warning}">₱<input data-price="${i}" aria-label="${goods[i][0]} selling price" inputmode="decimal" value="${state.price[i].toFixed(2)}"></label>`+
  button('+','more'+i,'',state.price[i]>=99.99))
}
function editPrice(input,finish=false){
 const i=Number(input.dataset.price),line=input.closest('.row')
 const text=input.value.trim().replace(',','.')
 const price=Number(text)
 const valid=/^(?:\d{1,2}(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)&&price>=cost(i)&&price<=99.99
 const nextPrice=valid?price:Number(input.defaultValue)
 if(nextPrice!==state.price[i]){
  state.price[i]=nextPrice
  render()
 }
 if(finish)input.defaultValue=input.value=state.price[i].toFixed(2)
 const error=!valid&&!finish
 const rate=line.querySelector('.rate')
 rate.textContent=error?`Enter ${pesos(cost(i))}–₱99.99`:markupLabel(i)
 rate.classList.toggle('overpriced',error||overpriced(i))
 input.parentElement.classList.toggle('overpriced',error||overpriced(i))
 input.setAttribute('aria-invalid',String(error))
 line.querySelector('.basePrice').disabled=state.price[i]===basePrice(i)
 panel.querySelector('[data-act="setAllPrices"]').disabled=allPricesAtBase()
 line.querySelector(`[data-act="less${i}"]`).disabled=state.price[i]<=cost(i)
 line.querySelector(`[data-act="more${i}"]`).disabled=state.price[i]>=99.99
}
panel.addEventListener('input',e=>{
 if(!e.target.matches('[data-price]'))return
 playKeySound()
 editPrice(e.target)
})
panel.addEventListener('focusout',e=>{if(e.target.matches('[data-price]'))editPrice(e.target,true)})
panel.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-price]'))e.target.blur()})
const total=()=>state.tray.reduce((a,i)=>a+cents(state.price[i]),0)/100
const matches=()=>state.order.length&&state.order.every(([i,n])=>state.tray.filter(v=>v===i).length===n)&&state.tray.length===state.order.reduce((a,b)=>a+b[1],0)
let timer,expr='',coins=state.pendingChange||[],tool='',origin,arriving=false,drawerOpen=true
const hauntKinds=Object.keys(omenBuilders)
// The visitor persists until defeated or 4 AM. The customer's escape plays once.
let hauntOmen=false,fleeingCustomer=false
const defense=weaponControls(shop,{
 onThrow:id=>{
  state.weaponStock[id]--
  refreshWeaponRack()
  localStorage.setItem(saveKey,JSON.stringify(state))
 },
 getHaunt:()=>state.haunt,
 onWin:()=>{finishHaunt();render()},
 onChange:()=>{
  layerContent.delete(shop.querySelector('#weaponRack'))
  refreshWeaponRack()
  localStorage.setItem(saveKey,JSON.stringify(state))
 }
})
function setOmen(on){
 if(hauntOmen===on)return
 hauntOmen=on
 shop.classList.toggle('approaching',on)
 const layer=shop.querySelector('#omenSky')
 if(layer)layer.innerHTML=on?omenScene(state.nightPlan.kind):''
 if(on)customerVoice.omen()
 else customerVoice.omenStop()
}
function resetHauntScene(){
 if(state.haunt||state.threat){
  defense.clear()
  customerVoice.stop()
  shop.querySelector('.panicRun')?.remove()
 }
 fleeingCustomer=false
 setOmen(false)
}
// Treat the hours after midnight as part of the preceding evening.
const nightStart=18*60,nightEnd=minutesPerDay+hauntWindow[1]
function planNight(night,now){
 // Six quiet outcomes and one of each encounter. Save quiet nights too.
 const roll=pick(9)
 if(roll>=3)return {night}
 if(roll===0){
  const first=Math.max(now,minutesPerDay+hauntWindow[0])
  if(first+hauntLead>=nightEnd)return {night}
  return {night,kind:hauntKinds[pick(hauntKinds.length)],at:first+pick(nightEnd-first-hauntLead)}
 }
 const kind=roll===1?'robber':'holdaper'
 const last=nightEnd-(kind==='holdaper'?demandSeconds+escapeSeconds:escapeSeconds+1)
 return now>last?{night}:{night,kind,at:now+pick(last-now+1)}
}
function syncHaunts(){
 const m=minutes(),[start,end]=hauntWindow
 if(state.threat)return
 if(state.haunt){
  if(m>=end||m<start||state.hauntDoneDay!==state.day)finishHaunt()
  return
 }
 if(!state.open||m>=end&&m<nightStart)return resetHauntScene()
 if(m<end&&state.hauntDoneDay===state.day)return
 const night=m<end?state.day-1:state.day,now=m<end?minutesPerDay+m:m
 if(state.nightPlan?.night!==night){
  state.nightPlan=planNight(night,now)
  localStorage.setItem(saveKey,JSON.stringify(state))
 }
 const plan=state.nightPlan
 if(!plan.kind||now<plan.at)return
 if(!hauntOmen){
  // Never take a customer away mid-sale or hide a demand behind another screen.
  if(zoom.open||drag||cashDrag||storageOpen||state.delivery||state.billVisit||state.walkout||state.feedback||
     state.handover||state.cashOffer||state.payment||state.pendingSale||state.tray.length)return
  if(plan.kind==='robber'||plan.kind==='holdaper'){
   if(shop.querySelector('#customerScene').classList.contains('walking'))return
   // The robber queues behind anyone still at the counter, like a normal arrival.
   if(plan.kind==='robber'&&(state.order.length||state.arrivalWait))return
   return startThreat(plan,now)
  }
  if(now+hauntLead>=nightEnd)return
  // A customer already on the way must reach the counter before the warning.
  if(shop.querySelector('#customerScene').classList.contains('walking')||
     state.order.length&&(arriving||atCounter===null))return
  plan.at=now
  hideDock()
  return setOmen(true)
 }
 if(now<plan.at+hauntLead)return
 const {kind}=plan
 delete plan.kind
 resetHauntScene()
 state.hauntDoneDay=state.day
 // A frightened customer leaves before any items or money change hands.
 state.lastWeakness??={}
 fleeingCustomer=!!state.order.length
 state.haunt={kind,...encounterDefense(kind,state.lastWeakness),quote:hauntQuotes[pick(hauntQuotes.length)]}
 state.order=[]
 state.patience=0
 expr=''
 customerVoice.scare()
}
function finishHaunt(){
 resetHauntScene()
 delete state.haunt
  if(state.open)state.arrivalWait=customerDelay()
}
function startThreat(plan,now){
 const {kind}=plan
 let threat
 if(kind==='robber'){
  if(!state.displayed.some(Boolean)||now+escapeSeconds>=nightEnd)return
  makeCustomerOrder(false)
  // A fresh face, different from any customer already at the counter.
  const look=pick(5)
  threat={kind,remaining:35+pick(41),
   customer:state.customer===look?(look+1+pick(4))%5:look,look:Math.floor(Math.random()*10000)}
 }else{
  // He only asks for what the cabinet can hand over, even in a shop with very little cash.
  const amounts=[20,50,100,200].filter(value=>value<=state.cash)
  const demand=amounts.length?amounts[pick(amounts.length)]:Math.floor(state.cash/2)
  const remaining=demandSeconds+(state.order.length?escapeSeconds:0)
  if(!demand||now+remaining>nightEnd)return
  threat={kind,demand,remaining,paid:0}
 }
 delete plan.kind
 hideDock()
 showMesh(null,true)
 clearMessage()
 // Only the holdaper frightens away a customer already at the counter.
 fleeingCustomer=kind==='holdaper'&&!!state.order.length
 state.threat=threat
 if(kind==='holdaper')state.order=[]
 delete state.patience
 delete state.arrivalWait
 expr=''
}
function tickThreat(elapsed){
 const t=state.threat
 if(t.kind==='robber'&&(zoom.open||drag||shop.querySelector('#customerScene.walking'))&&
    (minutes()<hauntWindow[1]||minutes()>=nightStart))return
 t.remaining-=elapsed
 if(t.remaining<=0||minutes()>=hauntWindow[1]&&minutes()<nightStart){
  // Running out the clock only costs what he still lacks, never double.
  return finishThreat(t.kind==='holdaper'?Math.max(t.demand-(t.paid||0),0):0)
 }
 if(t.kind==='holdaper')updateCountdown(shop,t.remaining)
 localStorage.setItem(saveKey,JSON.stringify(state))
}
// Every bill dragged from the cabinet pays down the demand right away. Overpay is
// kept; once the full demand is covered he leaves. Tapping a bill works too.
function payHoldaper(value){
 const threat=state.threat
 if(threat?.kind!=='holdaper'||threat.remaining>demandSeconds)return
 if(!(value>0))return
 if(value>state.cash)return message('Not enough cash in the cabinet.')
 state.cash=rounded(state.cash-value)
 state.cashStolen=rounded((state.cashStolen||0)+value)
 threat.paid=rounded((threat.paid||0)+value)
 playMoneySound(value)
 if(threat.paid>=threat.demand)return finishThreat(0,threat.paid)
 render()
}
// loss is what still has to be snatched (timeout or robber item); takenTotal is the
// full amount already handed over bill by bill.
function finishThreat(loss,takenTotal){
 const threat=state.threat,{kind}=threat
 let taken=takenTotal??loss
 if(kind==='holdaper'){
  if(takenTotal==null){
   taken=Math.min(Math.max(loss,0),state.cash)
   if(taken){
    state.cash=rounded(state.cash-taken)
    state.cashStolen=rounded((state.cashStolen||0)+taken)
    playMoneySound(taken)
   }
  }
 }else if(loss){
  threat.loot=state.tray.slice()
  for(const item of threat.loot){
   state.stock[item]--
   state.displayed[item]--
  }
  if(threat.loot.some(i=>sweetItems.includes(i)))state.plastic--
  state.itemsStolen=(state.itemsStolen||0)+threat.loot.length
 }
 const stolen=!!(loss||taken>0)
 if(drag?.note!=null){
  drag.ghost?.remove()
  document.body.classList.remove('dragging')
  drag=null
 }
 resetHauntScene()
 // A robber who took nothing leaves like any other customer. After a theft the
 // getaway plays in place instead of a calm walk-out.
 if(stolen&&kind==='robber'){
  atCounter=null
  atCounterLook=0
 }
 delete state.threat
 completeOrder()
 if(stolen){
  const result=kind==='holdaper'?`−${pesos(taken)} cash`:threat.loot.length===1?
   `−1 ${goods[threat.loot[0]][0]} · Unpaid`:`−${threat.loot.length} items · Unpaid`
  const scene=shop.querySelector('#customerScene')
   scene.insertAdjacentHTML('beforeend',theftResult(threat,taken,result))
   if(kind==='robber')robberRun(shop,threat)
  const notice=scene.lastElementChild
  setTimeout(()=>notice.remove(),2800)
 }
}
const changeTotal=()=>coins.reduce((sum,value)=>sum+cents(value),0)/100
// Patience is saved in game minutes (one second of active play each).
const randomPatience=()=>elderKind(state.customer)?20+pick(11):35+pick(41)
function updateCustomerWait(elapsed){
 if(state.haunt||hauntOmen||!state.open||state.delivery||state.feedback||zoom.open||drag||cashDrag||
    shop.querySelector('#customerScene').classList.contains('walking'))return
 if(state.billVisit){
  if(practiceKind==='bills')return
  state.billVisit-=elapsed
  if(state.billVisit<=0)finishBillVisit()
  return
 }
 if(!state.arrivalWait&&inviteBillWorker())return render()
 if(state.arrivalWait){
  state.arrivalWait-=elapsed
  if(state.arrivalWait>0)return
  delete state.arrivalWait
  if(!inviteBillWorker()&&state.displayed.some(Boolean))next()
  return render()
 }
 if(state.walkout){
  state.walkout.remaining-=elapsed
  if(state.walkout.remaining<=0){
    delete state.walkout
    if(weather()==='Bagyo')state.arrivalWait=customerDelay()
    next()
   render()
  }
  return
 }
 // Older paid orders have no record of the original shelf slots. Let them finish.
 if(!state.order.length||replyingTo===state.order||state.handover&&!state.pendingSale)return
 state.patience-=elapsed
 if(state.patience>0)return
 cancelWaitingOrder()
}
function cancelWaitingOrder(){
 const sale=state.pendingSale
 const refund=sale?.received??(state.handover||state.payment)
 const tender=sale?.tender||state.payment||state.cashOffer
 // Offered money and unconfirmed payments have not entered the balance yet.
 // Only a confirmed sale awaiting handover needs its cash and inventory reversed.
 if(sale){
  state.cash=rounded(state.cash-refund)
  const report=state.day===sale.day?state:state.previousDay
  if(report?.day===sale.day)report.extraChange=rounded(report.extraChange-(state.handover-refund))
  state.served--
  if(state.day===sale.day){
   state.revenue=rounded(state.revenue-state.handover)
   state.sales--
  }else{
   state.salesCredit=Math.min(sale.previousBest,nextLevelGoal()?.sales??0)
   const previous=state.previousDay
   if(previous?.day===sale.day){
    previous.sales--
    previous.revenue=rounded(previous.revenue-state.handover)
    previous.cash=rounded(previous.cash-refund)
   }
  }
  state.tray.forEach((i,j)=>{
   state.stock[i]++
   state.displayed[i]++
   if(sale.slots[j]>=0)state.layout[sale.slots[j]]=i
  })
  if(state.tray.some(i=>sweetItems.includes(i)))state.plastic++
 }
 if(tender&&needsBag(state.tray))state.bags++
 state.walkout={remaining:3,tender,refund}
 state.tray=[]
 state.order=[]
 state.payment=state.handover=0
 delete state.pendingSale
 delete state.cashOffer
 delete state.pendingChange
 delete state.rung
 coins=[]
 expr=''
 productCode=''
 clearMessage()
 render()
}
// Offered cash stays in the customer's hands until it reaches the cabinet.
function beginPayment(bagged=false){
 if(state.threat)return
 if(state.cashOffer||state.payment||state.feedback||state.handover||!matches())return
 if(needsBag(state.tray)&&!bagged)return
 state.cashOffer=[5,10,20,50,100,200,500,1000].find(v=>v>=total())
 coins=[]
}
function collectCash(){
 if(!state.cashOffer||state.payment||!matches())return
 clearMessage()
 state.payment=state.cashOffer
 state.patience=Math.max(state.patience,elderKind(state.customer)?8:20)
 delete state.cashOffer
 // The existing sale path records the net cash and stock once, after change.
 if(!state.hasRegister&&state.payment===total())return action('sell')
 render()
 openTool('pay')
}
function message(text){
 toast.textContent=text;toast.className='show';clearTimeout(timer);timer=setTimeout(clearMessage,2700)
}
function clearMessage(){
 clearTimeout(timer)
 toast.className=''
 toast.textContent=''
}
function completeOrder(){
 state.order=[]
 state.tray=[]
 delete state.patience
 expr=''
 clearMessage()
 // Count only active shop time, starting once the customer has walked out.
 state.arrivalWait=customerDelay()
 render()
}
// A robber or holdaper who is due takes the next opening at the counter.
function threatDue(){
 const plan=state.nightPlan,kind=plan?.kind
 if(!state.open||kind!=='robber'&&kind!=='holdaper')return false
 const m=minutes()
 if(m>=hauntWindow[1]&&m<nightStart)return false
 const now=m<hauntWindow[1]?minutesPerDay+m:m
 if(now<plan.at)return false
 if(kind==='robber')return state.displayed.some(Boolean)&&now+escapeSeconds<nightEnd
 // The holdaper needs a demand the cabinet can cover before 4 AM.
 return now+demandSeconds+(state.order.length?escapeSeconds:0)<=nightEnd&&(state.cash>=2||[20,50,100,200].some(v=>v<=state.cash))
}
function next(){
 if(hauntOmen||state.haunt||state.threat||state.arrivalWait)return
 if(inviteBillWorker())return
 // Leave the street clear if a scheduled apparition would overlap this walk-in.
 const plan=state.nightPlan,m=minutes()
 if(!state.order.length&&m<hauntWindow[1]&&plan?.night===state.day-1&&hauntKinds.includes(plan.kind)&&
    minutesPerDay+m+2>=plan.at&&minutesPerDay+m+hauntLead<nightEnd){
  state.arrivalWait=1
  return
 }
 // Let the night visitor walk in instead of inviting another suki.
 if(threatDue()){
  arriving=true
  state.order=[]
  delete state.patience
  return
 }
 expr=''
 arriving=true
 const elder=pick(6)===0
 if(elder)state.customer=pick(2)?lolaId:loloId
 else state.customer=elderKind(state.customer)?pick(5):(state.customer+1+pick(4))%5
 state.patience=randomPatience()
 state.tray=[]
 state.look=Math.floor(Math.random()*10000)
 makeCustomerOrder(elder)
 // Only ordinary customers ask for substitutions. Keep one fulfillable fallback.
 if(state.order.length&&pick(5)===0){
  const missing=missingRequest()
  if(missing!==undefined)state.order[pick(state.order.length)]=[missing,1]
 }
}
function makeCustomerOrder(elder){
 const available=state.displayed.flatMap((qty,i)=>qty>0?[i]:[])
 delete state.declined
 state.order=[]
 // Lola and Lolo buy at most two individual units, even for mixed sweets.
 const count=Math.min(available.length,1+pick(!elder&&state.bags?3:2))
 for(let j=0;j<count;j++){
  // Customers are more likely to choose items near market value.
   let weighted=available.flatMap(i=>Array(seasonalDemand(i)*Math.round(Math.max(1,Math.min(6,4+market(i)-state.price[i])))).fill(i))
  let i=weighted[pick(weighted.length)]
  const single=count===2&&(elder||!state.bags&&!sweetCategory.has(i))
  const qty=single?1:1+pick(2)
  state.order.push([i,Math.min(state.displayed[i],qty)])
  available.splice(available.indexOf(i),1)
 }
 // A mixed sweets order can include more varieties within the same packing slot.
 if(!elder&&state.order.some(([i])=>sweetCategory.has(i))){
  const more=available.filter(i=>sweetCategory.has(i))
  let remaining=6-state.order.reduce((sum,[,qty])=>sum+qty,0)
  while(remaining>0&&more.length&&state.order.length<4&&pick(2)){
   const [i]=more.splice(pick(more.length),1)
   const qty=Math.min(remaining,state.displayed[i],1+pick(2))
   state.order.push([i,qty])
   remaining-=qty
  }
 }
}
let replyingTo=null
function missingRequest(){
 const choices=state.stock.flatMap((qty,i)=>!qty&&canOrder(i)&&!state.declined?.includes(i)?[i]:[])
 return choices[pick(choices.length)]
}
function declineRequest(id){
 const order=state.order,index=order.findIndex(([i])=>i===id)
 if(replyingTo===order||index<0||state.stock[id]||!state.open||state.payment||state.handover||state.feedback)return
 replyingTo=order
 render()
 setTimeout(()=>{
  if(replyingTo!==order)return
  replyingTo=null
  if(state.order!==order||gameView.inert)return
  if(!state.stock[id]){
   ;(state.declined??=[]).push(id)
   const other=order.filter(([i])=>i!==id).flatMap(([i,n])=>Array(n).fill(i))
   const available=state.displayed.flatMap((qty,i)=>{
    if(!qty||!canOrder(i)||other.includes(i)||sweetItems.includes(i)&&!state.plastic)return []
    return state.bags||!needsBag([...other,i])?[i]:[]
   })
   const missing=available.length&&pick(3)===0?missingRequest():undefined
   if(available.length)order[index]=[missing??available[pick(available.length)],1]
   else order.splice(index,1)
   if(!order.length)state.arrivalWait=customerDelay()
   beginPayment()
  }
  render()
 },1800)
}
function resize(){
 if(gameView.inert||!shop.clientWidth||!shop.clientHeight)return
 const ratio=shop.clientWidth/shop.clientHeight
 const tall=ratio<.96
 const width=tall?1020:1440,fullWidth=width+(!tall&&displayExpansions()?140:0)
 const height=tall?1800:1075
 const w=Math.max(fullWidth,height*ratio),h=Math.max(height,fullWidth/ratio)
 const x=(width-w)/2,y=tall?0:-70-(h-height)/2
 shop.setAttribute('viewBox',`${x} ${y} ${w} ${h}`)
 const frame=shop.querySelector('#shopFrame')
 const edge=(w-width)/2
 updateLayer(frame,edge>0?many(2,j=>g(j?width+edge:x,y,gardenEdge(edge,h),j?'scale(-1 1)':'')):'')
 // Reposition the same live controls on rotation, including any sale in progress.
 const set=(selector,transform)=>shop.querySelectorAll(selector).forEach(el=>{
  if(el.getAttribute('transform')!==transform)el.setAttribute('transform',transform)
 })
 shop.classList.toggle('portrait',tall)
 // The switch lives inside the scaled street, which shrinks again in landscape.
 const streetScale=tall?1+Math.min(120,(h-1800)*.29)/600:1
 const tapSize=matchMedia('(any-pointer:coarse),(max-width:1024px)').matches?
  Math.max(44,44*w/shop.clientWidth/streetScale):44
 const target=shop.querySelector('#lightTarget')
 target.setAttribute('width',tapSize)
 target.setAttribute('height',Math.max(83,tapSize))
 // Leave the first bottle on the right shelf reachable in landscape.
 target.setAttribute('x',Math.min(1029.5-tapSize/2,tall?Infinity:1054-tapSize))
 target.setAttribute('y',391.5-Math.max(83,tapSize)/2)
 const shade=shop.querySelector('#shopShade')
 shade.setAttribute('y',tall?120+Math.min(36,(h-1800)*.08):0)
 shade.setAttribute('width',width)
 shade.setAttribute('height',height)
 for(const view of shop.querySelectorAll('.meshView')){
  const href=tall?'#shelfSky':'#backdrop'
  if(view.getAttribute('href')!==href)view.setAttribute('href',href)
 }
 if(!tall){
  set('#street,#leftShelf,#rightShelf,.meshSide,.meshHandle,#shopCounter,#deskTools,#deskTools [data-id="calc"],#deskTools [data-id="phone"],#tray,#correctionDrawer','')
  set('#statusBoard',`translate(14 ${Math.max(-170,y+8)}) scale(.9)`)
  return
 }
 portraitLayout(h,set)
}
function portraitLayout(height,set){
 // Stack the shop from the status board down. Give taller screens more usable
 // counter space while keeping the customer, tools and products in proportion.
 const extra=height-1800
 const header=120+Math.min(36,extra*.08)
 const shelf=540+Math.min(65,extra*.14)
 const windowHeight=600+Math.min(120,extra*.29)
 const table=138+Math.min(130,extra*.28)
 const tools=192+Math.min(50,extra*.1)
 const drawers=210+Math.min(30,extra*.06)
 const tableY=header+shelf+windowHeight,drawerY=tableY+table+tools
 const streetScale=windowHeight/600
 set('#portraitHeader',`scale(1 ${header/120})`)
 set('#statusBoard',`translate(14 ${(header-96)/2}) scale(1.48)`)
 const rack=`translate(0 ${header}) scale(1 ${shelf/540})`
 set('#portraitRack,#leftShelf,[data-side^="Left"]',rack)
 set('#rightShelf,[data-side^="Right"]',rack+' translate(-420 0)')
 // On phones the extra displays open from the gap between the two shelf banks.
 set('[data-side^="Left"] .meshHandle','translate(510 0)')
 set('[data-side^="Right"] .meshHandle','translate(-510 0)')
 set('#street',`translate(510 ${tableY}) scale(${streetScale}) translate(-720 -535)`)
 // Keep the plants within the side windows as the centre opening grows.
 const leftSpace=510-353*streetScale,rightSpace=510-331*streetScale
 set('#portraitPlants',`translate(0 ${tableY}) scale(1 ${streetScale}) translate(0 -535)`)
 set('#portraitPlants > g:first-child',`translate(${leftSpace/2} 0) scale(${Math.min(1,leftSpace/118)} 1)`)
 set('#portraitPlants > g:last-child',`translate(${1020-rightSpace/2} 0) scale(-1 1)`)
 set('#portraitTable',`translate(0 ${tableY}) scale(1 ${table/148})`)
 set('#portraitTools',`translate(0 ${tableY+table}) scale(1 ${tools/182})`)
 set('#portraitBase',`translate(0 ${drawerY}) scale(1 ${(height-drawerY)/210})`)
 // The drawer art uses the desktop's 1440-unit coordinate system.
 const sx=1020/1440,sy=sx*drawers/210
 set('#shopCounter',`translate(0 ${drawerY}) scale(${sx} ${sy}) translate(0 -710)`)
 const atCounter=(x,dy,scale)=>`translate(${x/sx} ${710+dy/sy}) scale(${scale/sx} ${scale/sy})`
 set('#deskTools',atCounter(22,-tools/2-5,1)+' translate(0 -611)')
 set('#deskTools [data-id="calc"]','translate(-478 0)')
 set('#deskTools [data-id="phone"]','translate(-438 0)')
 const correcting=state.feedback<0&&drawerOpen
 set('#tray',atCounter(correcting?270:510,-tools-table/2,correcting?1:Math.min(1.35,table/150))+' translate(-725 -610)')
 set('#correctionDrawer',atCounter(786,-tools-table/2,.92)+' translate(-1180 -672)')
}
function shelfWall(){
 return `<g id="shelfWall" pointer-events="none">`+
  `<g id="portraitHeader">${board(-10,0,1040,120,'url(#cabinet)')}</g>`+
  `<g id="portraitRack">`+board(-10,0,1040,90,'#9d562e')+
  '<svg y="90" width="1020" height="445" viewBox="210 90 1020 445" overflow="hidden"><use href="#shelfSky"/></svg>'+
  r(0,90,1020,445,'url(#bars)')+
  board(-10,344,1040,20)+board(-10,510,1040,30)+
  sprig('vine',483,215,1.35,-12)+sprig('vine',538,197,1.6,7)+
  sprig('blooms',510,222,1.38,-6)+sprig('rose',518,239,1.12)+'</g>'+
  `<g id="portraitPlants">${portraitGarden()}</g>`+
  `<g id="portraitTable">${board(0,0,1020,148)+sprig('blooms',0,149,.74)+sprig('blooms',1020,149,.74)}</g>`+
  `<g id="portraitTools">${board(-10,0,1040,166)+board(-10,166,1040,16,'#b66335')}</g>`+
  `<g id="portraitBase">${board(-10,0,1040,210,'#874427')}</g></g>`
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
reducedMotion.addEventListener('change',()=>{
 if(!reducedMotion.matches)return
 // Motion can be disabled before the first animation frame even starts.
 const walkers=shop.querySelector('#passers')
 if(!walkers?.firstChild)return
 walkers.replaceChildren()
 shop.querySelector('#customerScene').classList.remove('walking')
})
function finishWalk(event){
 if(event.animationName!=='walkIn'&&event.animationName!=='walkOut')return
 const passers=event.target.parentNode
 event.target.remove()
 if(!passers.firstChild)shop.querySelector('#customerScene').classList.remove('walking')
}
shop.addEventListener('animationend',finishWalk)
shop.addEventListener('animationcancel',finishWalk)
let atCounter=null,atCounterLook=0
function walker(id,direction,look=0){
 const cap=look===workerLook?workerCap():''
 return `<g class="${direction}"><g class="footsteps">${walkingCustomer(id,look)}${cap}</g></g>`
}
function customerBubble(kind,body){
 return `<g class="greeting" data-speech="${kind}">${body}</g>`
}
function handoverScene(){
 return `<g id="customerDrop" role="group" aria-label="Customer waiting for items">`+
  `<rect x="500" y="120" width="560" height="425" fill="none" stroke="none" pointer-events="none"/>`+
  customer()+
  customerBubble('thanks',handoverSpeech())+'</g>'
}
function windowScene(){
 updateLayer(shop.querySelector('#riderScene'),riderPresent()?deliveryRider():'')
 const passers=shop.querySelector('#passers')
 const counterView=shop.querySelector('#customerScene')
 const moving=!reducedMotion.matches
 if(state.delivery||!moving||!state.open&&atCounter===null){
  passers.replaceChildren()
  counterView.classList.remove('walking')
  if(state.delivery)return deliveryScene()
 }
 if(state.haunt||state.threat){
  if(state.threat?.kind==='robber'){
   // The robber arrives like any other suki: he walks in from the left, turns to
   // face the counter and asks for his item. Nobody shouts or flees.
   const previous=atCounter,previousLook=atCounterLook
   atCounter=state.threat.customer
   atCounterLook=state.threat.look
   const enter=moving&&(previous===null||arriving||previous!==atCounter||previousLook!==atCounterLook)
   const scene=threatScene(state.threat,false,state.order)
   if(enter){
    counterView.classList.add('walking')
    passers.innerHTML=(previous!==null&&(previous!==atCounter||previousLook!==atCounterLook||arriving)?walker(previous,'walkOut',previousLook):'')+
     walker(state.threat.customer,'walkIn',state.threat.look)
   }
   // Keep the same SVG after walk-in so tray updates don't replay the greeting.
   return moving?`<g class="settle">${scene}</g>`:scene
  }
  atCounter=null
  atCounterLook=0
  counterView.classList.remove('walking')
  if(state.threat)return threatScene(state.threat,fleeingCustomer)
  return hauntScene(state.haunt.quote,fleeingCustomer)
 }
 const previous=atCounter,previousLook=atCounterLook
 const waiting=state.billVisit||state.walkout||state.feedback||state.handover||(state.open&&state.order.length)
 atCounter=waiting?state.customer:null
 atCounterLook=waiting?state.look:0
 const leave=moving&&previous!==null&&(previous!==atCounter||arriving)
 const enter=moving&&waiting&&!state.feedback&&!state.walkout&&(previous===null||arriving||previous!==atCounter)
 const scene=state.billVisit?billWorkerScene():state.walkout?customer('angry')+customerBubble('walkout',walkoutSpeech()):
    state.feedback?changeFeedback():state.handover?handoverScene():!state.open?'':state.order.length?
    customer()+(state.cashOffer?customerBubble('payment',paymentSpeech()):state.payment?'':orderConversation()):
   state.arrivalWait&&state.displayed.some(Boolean)?'':
   storedItems().length?hit('storage','Open stock drawer',g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Empty shelves',32,'pack')+txt(0,29,'Open the stock drawer ›',22))):
  g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Sold out!',32,'pack')+txt(0,29,'Use the phone to restock.',22))
 // Stock and tray updates can redraw the order while the customer is still walking.
 if(leave||enter){
  counterView.classList.add('walking')
  passers.innerHTML=(leave?walker(previous,'walkOut',previousLook):'')+
   (enter?walker(state.customer,'walkIn',state.look):'')
 }
 return passers.firstChild?`<g class="settle">${scene}</g>`:scene
}
// Keep the scenery and unchanged SVG nodes mounted across sales and drags.
const layerContent=new WeakMap()
function updateLayer(layer,content){
 if(layerContent.get(layer)===content)return false
 layer.innerHTML=content
 layerContent.set(layer,content)
 return true
}
function buildShop(){
 // Walkers share the street view behind the mesh. Only the stopped customer
 // reaches over the sill, in front of the wooden frame.
 shop.innerHTML=defs+gardenDefs+
  '<g id="street"><g id="neighborhood"><g id="backdrop"></g>'+
   '<clipPath id="opening"><rect x="0" y="90" width="1440" height="420"/></clipPath>'+
   '<g id="streetLife" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<use href="#streetPlanters" pointer-events="none"/>'+
   '<g id="streetWeather" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<g id="omenSky" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<g id="hauntOutside" clip-path="url(#opening)" pointer-events="none"></g>'+
   '<g id="passers" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g></g>'+
   '<g id="riderScene" clip-path="url(#opening)" pointer-events="none"></g>'+
   '<g id="catScene"></g>'+storefront()+'<g id="customerScene"></g>'+
    lightSwitch()+frontDoors()+'<g pointer-events="none">'+cottageRoof()+'</g><g id="sign"></g>'+
    '<g id="wallClock"></g></g>'+shelfWall()+
  '<g id="shopCounter"><g id="fixtures"></g><g id="tray"></g><g id="correctionDrawer"></g>'+
   gardenTrim()+'<g id="defenseShelf">'+weaponCabinet()+'</g><g id="stockOverlay"></g></g>'+
  '<g id="shopFrame" pointer-events="none"></g><g id="merchandise"></g>'+
  '<rect id="shopShade" fill="#10152e" pointer-events="none" aria-hidden="true"/><g id="status"></g>'
}
function refreshStreetTime(){
 const hour=minutes()/60
 const daylight=Math.max(0,Math.min(1,(hour-5)/1.5,(19-hour)/1.5))
 const morningShade=Math.max(0,Math.min(1,(12-hour)/4))
 shop.style.setProperty('--ambient-light',.45+(.48-.18*morningShade)*daylight)
 shop.style.setProperty('--outside-light',.45+(.55-.15*morningShade)*daylight)
 shop.style.setProperty('--ambient-color',.65+.35*daylight)
 // A single translucent layer avoids filtering multiple animated SVG groups on mobile.
 shop.querySelector('#shopShade').setAttribute('opacity',.55-(.37-.1*morningShade)*daylight)
 const backdrop=shop.querySelector('#backdrop')
 // Update the daylight in quarter-hour steps, leaving the night sky in place.
 const forecast=weather()
 if(shop.dataset.weather!==forecast||!backdrop.dataset.time){
  shop.dataset.weather=forecast
  shop.querySelector('#streetWeather').innerHTML=streetWeather()
 }
 const light=forecast+':'+(minutes()<300||minutes()>=nightHour*60?'night':String(Math.floor(minutes()/15)))
 if(backdrop.dataset.time!==light){
  backdrop.innerHTML=background()
  backdrop.dataset.time=light
 }
  syncCat()
 const wall=shop.querySelector('#wallClock')
 if(wall.dataset.day!==String(state.day)){
  wall.innerHTML=hit('clock','Clock',g(428,275,clock()))+hit('calendar','Calendar',g(428,449,calendar()))
  wall.dataset.day=state.day
 }
}
function doorPosition(){
 return zoom.open&&tool==='end'?1:state.doorPosition??(state.open?0:1)
}
function syncCat(){
 const layer=shop.querySelector('#catScene')
 if(!layer)return
 const wanted=catIsHere()&&doorPosition()<.95&&!state.delivery
 const present=layer.dataset.present==='true'
 if(wanted===present)return
 layer.dataset.present=String(wanted)
 if(wanted){
  catArrivalStart=document.timeline.currentTime??0
  layer.innerHTML=shopCat()
  const pose=layer.querySelector('.catPose')
  if(!pose)return
  pose.classList.toggle('catArrival',!reducedMotion.matches)
  pose.addEventListener('animationend',event=>{
   if(event.animationName==='catApproach')pose.classList.remove('catArrival')
  })
 }else{
  if(reducedMotion.matches)return layer.replaceChildren()
  const pose=layer.querySelector('.catPose')
  if(!pose)return
  pose.classList.remove('catArrival')
  pose.classList.add('catDeparture')
  pose.addEventListener('animationend',event=>{
   if(event.animationName==='catDepart'&&layer.dataset.present==='false')layer.replaceChildren()
  })
 }
}
function syncShopFront(){
 shop.classList.toggle('frontClosed',!state.open||zoom.open&&tool==='end')
 const position=doorPosition()
 shop.querySelector('#frontDoors')?.style.setProperty('--door-position',position)
 shop.querySelectorAll('[data-door]').forEach(grip=>grip.setAttribute('aria-valuenow',Math.round(position*100)))
 shop.classList.toggle('lightsOff',state.lightsOn===false)
 const light=shop.querySelector('[data-id="toggleLights"]')
 light?.setAttribute('aria-pressed',String(state.lightsOn!==false))
 light?.setAttribute('aria-label',state.lightsOn===false?'Turn shop lights on':'Turn shop lights off')
 syncCat()
}
let doorDrag=null
shop.addEventListener('pointerdown',event=>{
 const grip=event.target.closest('[data-door]')
 if(!grip||!event.isPrimary||event.button!==0)return
 event.preventDefault()
 event.stopPropagation()
 const inverse=shop.querySelector('#street').getScreenCTM().inverse()
 const x=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse).x
 doorDrag={pointer:event.pointerId,x,inverse,position:doorPosition(),grip}
 shop.querySelector('#frontDoors').classList.add('dragDoor')
 grip.setPointerCapture(event.pointerId)
})
shop.addEventListener('pointermove',event=>{
 if(!doorDrag||doorDrag.pointer!==event.pointerId)return
 const x=new DOMPoint(event.clientX,event.clientY).matrixTransform(doorDrag.inverse).x
 state.doorPosition=Math.max(0,Math.min(1,doorDrag.position+(x-doorDrag.x)/494))
 syncShopFront()
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])shop.addEventListener(type,event=>{
 if(!doorDrag||doorDrag.pointer!==event.pointerId)return
 doorDrag=null
 shop.querySelector('#frontDoors').classList.remove('dragDoor')
 localStorage.setItem(saveKey,JSON.stringify(state))
})
shop.addEventListener('keydown',event=>{
 const grip=event.target.closest('[data-door]')
 if(!grip||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
 event.preventDefault()
 const current=doorPosition()
 const step=(event.key==='ArrowRight'?1:-1)*(grip.dataset.door==='left'?1:-1)*.1
 state.doorPosition=event.key==='Home'?0:event.key==='End'?1:Math.max(0,Math.min(1,current+step))
 syncShopFront()
 localStorage.setItem(saveKey,JSON.stringify(state))
})
function refreshWeaponRack(){
 const rack=shop.querySelector('#weaponRack')
 if(updateLayer(rack,weaponRack(!!state.haunt))&&state.haunt){
  for(const weapon of rack.querySelectorAll('[data-weapon]')){
   if(state.haunt.resisted.includes(weapon.dataset.weapon))markResisted(weapon)
  }
 }
}
function render(){
 hideDock()
 syncLayout()
 if(state.order.length&&!state.threat)state.patience??=randomPatience()
 updateLevel()
 refreshStreetTime()
 syncHaunts()
 syncShopFront()
 neighborhoodLife.sync()
  updateLayer(shop.querySelector('#hauntOutside'),state.haunt?outsideVisitor(state.haunt.kind):'')
 const sign=shop.querySelector('#sign')
 const signKey=`${state.open}:${state.storeName}`
 if(sign.dataset.key!==signKey){
  sign.dataset.key=signKey
  updateLayer(sign,cottageSign())
  const name=sign.querySelector('text[font-family="script"]')
  if(state.storeName&&name&&name.getComputedTextLength()>330){
   name.setAttribute('textLength',330)
   name.setAttribute('lengthAdjust','spacingAndGlyphs')
  }
 }
 // The robber walks in like a normal customer; he never scatters the passers.
  if(updateLayer(shop.querySelector('#customerScene'),windowScene())&&(state.haunt||state.threat&&state.threat.kind!=='robber'))fleeFromCounter(shop)
 if(state.threat?.kind==='holdaper')updateCountdown(shop,state.threat.remaining)
 localStorage.setItem(saveKey,JSON.stringify(state))
 const fixturesChanged=updateLayer(shop.querySelector('#fixtures'),counter())
 refreshWeaponRack()
 const tray=shop.querySelector('#tray')
 tray.classList.toggle('handover',!!state.handover)
 updateLayer(tray,tabletop(state.tray))
 const drawerChanged=updateLayer(shop.querySelector('#correctionDrawer'),state.feedback<0&&drawerOpen?smallDrawer():'')
 updateLayer(shop.querySelector('#stockOverlay'),(storageOpen?openStockDrawer():'')+
  (state.delivery?.[0].kind==='product'&&state.delivery[0].i!==iceId?hit('storeParcel','Store delivery in stock drawer',`<rect class="stockTarget" x="538" y="721" width="277" height="144" rx="16"/>`):'')+
  (state.delivery?.[0].kind==='weapon'?hit('supplies','Store in weapon drawer',`<rect class="stockTarget" x="31" y="867" width="467" height="132" rx="16"/>`):
   state.delivery&&state.delivery[0].kind!=='product'?hit('supplies','Store packaging',`<rect class="stockTarget" x="45" y="710" width="434" height="95" rx="16"/>`):''))
 const shelvesChanged=updateLayer(shop.querySelector('#merchandise'),shelves())
 const statusChanged=updateLayer(shop.querySelector('#status'),statusBoard())
 syncClocks(shop)
 // These layers contain positioned controls. A tray-only change needs no layout pass.
 if(fixturesChanged||drawerChanged||shelvesChanged||statusChanged)resize()
 customerVoice.sync(shop.querySelector('[data-speech]'))
 showMesh(state.cashOffer||state.payment||state.handover||state.feedback||!displayExpansions()?null:pinnedMesh,true)
 arriving=false
}
function changeFeedback(){
 if(state.feedback>0){
  const amount=pesos(state.feedback)
  const bubble=g(882,198,r(-118,0,236,146,'#fffbe9',22,4)+
   p('M-116 96Q-119 114 -143 126Q-120 127 -101 115','#fffbe9')+
   txt(0,38,'Sobra po ang sukli!',24,'pack','#a6331e')+
   txt(0,70,`Heto po ang ${amount}.`,20)+
   hit('takeBack','Take back '+amount,r(-98,86,196,44,'#377558',14)+txt(0,115,'Take back '+amount,20,'round',paper)))
  return customer()+customerBubble('return',bubble)
 }
 const amount=pesos(-state.feedback)
 const note=['Kulang po!',`My change is`,`${amount} short.`]
 const bubble=g(882,198,r(-118,0,236,176,'#fffbe9',22,4)+
  p('M-116 95Q-119 113 -143 125Q-120 126 -101 114','#fffbe9')+
  txt(0,39,note[0],26,'pack','#a6331e')+note.slice(1).map((line,j)=>txt(0,76+j*26,line,21)).join('')+
  hit('continue','Skip correction',r(-91,120,182,42,'#975c39',14)+txt(0,148,'Skip correction',20,'round',paper)))
 return customer('angry')+customerBubble('short',bubble)
}
function button(text,action,cls='',disabled=false){
 return `<button data-act="${action}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`
}
const allPricesAtBase=()=>goods.every((_,i)=>state.price[i]===basePrice(i))
const row=(a,b)=>`<div class="row"><span>${a}</span>${b}</div>`
const primary=(v,k)=>button(v,k,'primary')
function show(id,heading,body,preview=false){
 hideDock()
 if(tool!==id||!zoom.open)panel.scrollTop=0
 tool=id
 zoom.className=id
 panel.innerHTML=`<h2>${heading}</h2>`+body
 if(id==='phone'||id==='book')syncOrderAccess()
 if(!zoom.open){
  zoom.style.setProperty('--origin',origin||'center')
  if(preview)zoom.show()
  else zoom.showModal()
  zoom.scrollTop=0
 }
}
const values=[100,50,20,10,5,1,.50,.25,.10,.05,.01]
const registerValues=[1000,500,200,...values]
const denomination=v=>v<1?cents(v)+'¢':pesos(v)
function money(value,count=0){
 const label=count?`Return ${pesos(value)} to drawer`:`Drag ${pesos(value)} to tray`
 const depth=Math.min(4,(count||5)-1)
 const layers=many(depth,j=>`0 ${4*j+2}px var(--edge),0 ${4*j+4}px #4c291b,`)
 return `<button class="money ${value>=20?'bill':value<1?'coin centavo':'coin'}" style="--pile:${layers}0 ${4*depth+3}px 2px #34190c99;--depth:${4*depth}px" data-value="${value}" aria-label="${label}" title="${label}">${denomination(value)}${count>1?`<sup>×${count}</sup>`:''}</button>`
}
function changeTray(){
 const pieces=(state.hasRegister?registerValues:values).map(v=>moneyStack(v)).join('')
 return `<div class="trayAmount">Change tray · ${pesos(changeTotal())}</div><div class="pieces">${pieces||'<small>Drag money here</small>'}</div>`
}
function moneyStack(v){
 const count=coins.filter(c=>c===v).length
 return count?money(v,count):''
}
function calculatorPad(){
 return `<div class="calculator"><div class="display" aria-live="polite">${expr||0}</div>
  <div class="keys">${'789÷456×123−C0.+'.split('').map(k=>button(k,'key'+k)).join('')}
   <button type="button" data-act="keyerase" aria-label="Backspace" title="Backspace">
    <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
     <path d="M9 2H24Q26 2 26 4V18Q26 20 24 20H9L2 11Z M13 7L21 15M21 7L13 15"/>
    </svg>
   </button>${button('=','key=')}
  </div></div>`
}
function orderSlip(){
 const lines=[...new Set(state.tray)].map(i=>`<div><span>${state.tray.filter(v=>v===i).length}× ${goods[i][0]}</span><b>${pesos(state.price[i])}</b></div>`).join('')
 return `<aside class="slip"><strong>Listahan</strong><div><small>Qty · Item</small><small>Each</small></div>${lines||'<small>No items on the table</small>'}<div class="blank">Total <span>₱ ______</span></div></aside>`
}
function cashDrawer(checkout,automatic=false){
 const heading=checkout?row('Payment received',pesos(state.payment)):row('Cash on hand',pesos(state.cash))
 const slots=automatic?registerValues:values
 return `<div class="drawer">${automatic?'':heading}
  <div class="keys" role="group" aria-label="Cash drawer">${slots.map(v=>`<div class="cashSlot ${v>=20?'noteSlot':v<1?'smallSlot':'coinSlot'}">${money(v)}</div>`).join('')}</div>
  <div class="changeTray" role="group" aria-label="Change tray" aria-live="polite">${changeTray()}</div>
  <small class="cashHint">Drag money back to return it.</small>
  ${checkout?primary('Confirm payment','sell'):automatic?primary('Close drawer','closeRegisterDrawer'):primary('Cash summary','cash')}</div>`
}
function register(checkout){
 return `<div class="register">${calculatorPad()}${cashDrawer(checkout)}</div>`
}
let revealTimer,hideTimer,hoverHandle
function hideDock(){
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 hoverHandle=null
 if(!dock.inert&&dock.classList.contains('till')&&dock.querySelector('.drawer'))playDrawerSound(true)
 dock.inert=true
 dock.classList.remove('shown')
}
function showDock(id){
 if(state.walkout||state.haunt||state.threat||hauntOmen)return
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 if(state.payment)id='pay'
 if(!dock.inert&&tool===id)return
 if(!dock.inert)hideDock()
 zoom.close()
 tool=id
 const solo=id==='solo'
 if(state.hasRegister&&!solo){
  productCode=''
  dock.className='till shown'
  dock.innerHTML=`<div class="toolBody">${registerPanel()}</div>`
  dock.inert=false
  return
 }
 const toggle=state.feedback? (state.receipt?button('Receipt','receipt'):''):
  state.payment?'':button(solo?'Show drawer':'Calculator only',solo?'calc':'solo')
 dock.className=id
 dock.innerHTML=(solo?'':orderSlip())+
  `<div class="toolBody">${toggle?`<div class="dockBar">${toggle}</div>`:''}
   ${solo?calculatorPad():register(id==='pay')}</div>`
 dock.inert=false
 dock.classList.add('shown')
}
function tuckAway(){
 clearTimeout(hideTimer)
 if(!dock.inert&&state.hasRegister&&(state.payment||dock.querySelector('.drawer')))return
 hideTimer=setTimeout(()=>{
  if(previewOpen()){
   if(!zoom.matches(':hover')&&!zoom.querySelector('input:focus,section :focus-visible'))zoom.close()
  }else if(!cashDrag&&!dock.matches(':hover')&&!dock.querySelector(':focus-visible'))hideDock()
 },320)
}
const dockHandle='[data-id="calc"],[data-id="cabinet"]'
const toolHandle=dockHandle+',[data-id="phone"],[data-id="book"],[data-id="prices"]'
const previewOpen=()=>zoom.open&&!zoom.matches(':modal')
function canPreview(handle){
 if(storageOpen||state.delivery||state.billVisit||state.cashOffer||state.walkout||state.haunt||state.threat||hauntOmen||drag||cashDrag||zoom.matches(':modal'))return false
 if(handle.matches(dockHandle))return true
 return !state.payment&&!state.feedback&&!state.handover&&
  (dock.inert||!state.hasRegister||!dock.querySelector('.drawer'))
}
shop.addEventListener('pointermove',event=>{
 if(event.pointerType!=='mouse'||event.buttons)return
 const handle=event.target.closest(toolHandle)
 if(!handle||handle===hoverHandle||!canPreview(handle))return
 hoverHandle=handle
 clearTimeout(hideTimer)
 clearTimeout(revealTimer)
 if(previewOpen()&&tool===handle.dataset.id)return
 revealTimer=setTimeout(()=>{
  if(!handle.matches(':hover')||!canPreview(handle))return
  if(previewOpen())zoom.close()
  if(handle.matches(dockHandle))showDock(state.feedback?'solo':'calc')
  else openTool(handle.dataset.id,true)
 },240)
})
shop.addEventListener('pointerout',event=>{
 const handle=event.target.closest(toolHandle)
 if(!handle||handle.contains(event.relatedTarget))return
 hoverHandle=null
 clearTimeout(revealTimer)
 if(!dock.inert||previewOpen())tuckAway()
})
zoom.addEventListener('pointerenter',()=>clearTimeout(hideTimer))
zoom.addEventListener('pointerleave',event=>{
 if(event.pointerType==='mouse'&&previewOpen())tuckAway()
})
dock.addEventListener('pointerenter',()=>clearTimeout(hideTimer))
dock.addEventListener('pointerleave',event=>{
 if(event.pointerType==='mouse'&&!cashDrag)tuckAway()
})
const calculatorKeys={
 Enter:'=',Backspace:'erase',Delete:'C',Clear:'C',c:'C',C:'C',
 '=':'=','+':'+','-':'−','*':'×','/':'÷','.':'.',',':'.'
}
document.addEventListener('keydown',event=>{
 if(shop.closest('[inert]')||document.querySelector('#preferences').open)return
 if(event.key==='Escape'&&previewOpen())return zoom.close()
 if(event.target.closest('[data-id="backToMenu"]')&&event.key==='Enter')return
 if(storageOpen){
  if(event.key==='Escape'&&!drag)action('storage')
  return
 }
 if(state.haunt||state.threat||hauntOmen||state.delivery||state.cashOffer||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||zoom.open||drag||cashDrag||
    event.target.isContentEditable||event.target.closest('input,textarea,select'))return
 if(event.key==='Escape'&&!dock.inert){hideDock();return}
 if(!dock.inert&&dock.classList.contains('till')&&!registerReady()){
  const key=/^[\d-]$/.test(event.key)||event.key==='Backspace'?event.key:
   event.key==='Enter'&&productCode?'OK':['Delete','c','C'].includes(event.key)?'C':null
  if(key){
   event.preventDefault()
   event.stopPropagation()
   enterProductCode(key)
   return
  }
 }
 if(state.hasRegister&&state.payment)return
 if(event.key==='Enter'&&event.target.closest('button'))return
 const digit=/^\d$/.test(event.key)
 const key=digit?event.key:calculatorKeys[event.key]
 if(!key)return
 if(dock.inert||dock.classList.contains('till')){
  if(!digit&&key!=='.')return
  showDock('solo')
 }
 event.preventDefault()
 event.stopPropagation()
 clearTimeout(hideTimer)
 playKeySound()
 action('key'+key)
 const pressed=dock.querySelector(`[data-act="key${key}"]`)
 if(pressed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  pressed.animate([{transform:'translateY(2px)',filter:'brightness(.85)'},{transform:'none',filter:'none'}],120)
 }
},true)
document.addEventListener('pointerdown',event=>{
 clearTimeout(revealTimer)
 if(previewOpen()&&!zoom.contains(event.target))zoom.close()
 if(!dock.inert&&!dock.contains(event.target)&&!event.target.closest(dockHandle)&&!cashDrag)hideDock()
})
function summaryRows(days,daily=true){
 const signed=(amount,sign)=>(amount?sign:'')+pesos(amount)
 const fields=[
  ['Orders served',day=>day.sales],
  [days.length>1?'Sales':'Sales today',day=>pesos(day.revenue)],
  ['Stock, packaging & upgrades',day=>signed(day.spent,'−')]
 ]
 if(days.some(day=>day.powerPaid))fields.push(['Electricity paid',day=>signed(day.powerPaid||0,'−')])
 if(daily)fields.push(['Extra change given',day=>signed(day.extraChange,'−')])
 if(days.some(day=>day.shortChange))fields.push(['Change still owed',day=>signed(day.shortChange,'+')])
 if(days.some(day=>day.cashStolen))fields.push(['Cash taken',day=>signed(day.cashStolen||0,'−')])
 if(days.some(day=>day.itemsStolen))fields.push(['Items stolen',day=>day.itemsStolen||0])
 fields.push(['Cash on hand',day=>pesos(day.cash)])
 return fields.map(([label,value])=>[label,...days.map(value)])
}
function closingSummary(){
 // Keep the report and its choices fixed at the moment Close was pressed.
 pauseClock()
 clearMessage()
 const overnight=minutes()<480
 const previous=overnight&&state.previousDay?.day===state.day-1?state.previousDay:null
 const days=previous?[previous,state]:[state]
 const report=`<table class="dailyReport"><thead><tr><th>${timeText()}</th>`+
  days.map(day=>`<th scope="col">Day ${day.day}</th>`).join('')+'</tr></thead><tbody>'+
  summaryRows(days).map(([label,...values])=>`<tr><th scope="row">${label}</th>`+
   values.map(value=>`<td>${value}</td>`).join('')+'</tr>').join('')+'</tbody></table>'
  show('end',previous?'Daily summary':`Day ${state.day} summary`,report+
  (overnight&&!previous&&state.day>1?`<p><small>Day ${state.day-1} totals aren’t available in this save.</small></p>`:'')+
  (state.newCategory?`<p class="unlockNotice">Level ${state.level} · ${state.newCategory} unlocked!</p>`:'')+
  '<p>When would you like to continue?</p>'+
  (state.order.length?'<small>Skipping ahead sends the current customer home.</small>':'')+
  primary(`Continue Day ${state.day} now`,'back')+
  (overnight?button(`Resume Day ${state.day} at 8 AM`,'morning','newDay morning'):'')+
  button(`Start Day ${state.day+1} at 8 AM`,'tomorrow','newDay'))
 syncShopFront()
 zoom.addEventListener('close',()=>{syncShopFront();resetClockTimer()},{once:true})
}
function openTool(id,preview=false){
 const list=goods.map((_,i)=>i).filter(i=>starterProduct(i)||state.extra.includes(i))
 const summary=summaryRows([state],false).map(([label,value])=>row(label,value)).join('')
 switch(id){
  case 'storage':drawerPage=0;storageOpen=true;render();break
 case 'book':{
   const supplies=row('Cellophane bags',`${state.bags} left`)+row('Tingi plastic',`${state.plastic} left · Shared pouch for candy, gum & ${goods[6][0]}`)
   const inventory=state.restockIds?restockChecklist():row('Product','Stock · Retail price')+
    list.filter(i=>state.stock[i]>0).map(i=>row(inventoryName(i),`${state.stock[i]} left · ${retailPrice(i)}`)).join('')
   show(id,'Inventory logbook',supplies+inventory,preview);break
 }
 case 'prices':{
  const change=marketChange()
  const trend=state.lastMarket?`Market change: ${change>0?'+':''}${change}% since last week.`:'Starting markup: 20%.'
   show(id,'Presyo',`<div class="markup">${row('Base markup',`<strong>${state.markup}%</strong>`+button('Set all','setAllPrices','basePrice',allPricesAtBase()))}
   <small>Week ${week()} · ${trend} Each Monday, the markup adjusts from 20% by the weekly market change.</small>
   <small>Set all replaces every price, including custom prices. You can still edit each item. Higher prices turn <strong class="overpriced">red</strong>.</small></div>`+list.map(priceRow).join(''),preview);break
 }
   case 'phone':phoneHome(preview);break
   case 'orders':showWholesale();break
   case 'orderPackaging':showWholesale(goods.length);break
   case 'orderIce':showWholesale(iceId);break
   case 'upgrades':showUpgrades();break
   case 'musicSettings':openPreferences('Settings');break
   case 'restartGame':confirmRestart();break
  case 'clock':
   show(id,'Store clock',`<div class="center"><svg width="210" height="210" viewBox="-57 -57 114 114" stroke="${ink}" stroke-linecap="round">${clock()}</svg></div><div class="big liveTime">${timeText()}</div><p>One second is one game minute. At 11:30 PM the clock turns red. Daily sales reset at midnight, and you can stay open all night.</p>`+primary('View calendar','calendar'))
   syncClocks(panel)
   break
 case 'calendar':{
  const {year,month,date,length,season}=shopDate()
  const tip=weather()==='Bagyo'?'Bagyo today. Expect fewer customers.':season==='Summer'?'Cold drinks, ice and ice candy are in demand.':season==='Rainy'?'Watch for occasional bagyo.':''
  show(id,`${dayName()} · ${weather()}`,`<p>Year ${year} · Month ${month} · Day ${date} of ${length}</p>${tip?`<p>${tip}</p>`:''}<div class="days">${'MTWTFSS'.split('').map(a=>`<b>${a}</b>`).join('')}${many((state.day-date)%7,()=>'<i></i>')}${many(length,i=>`<span class="${i+1===date?'today':''}">${i+1}</span>`)}</div><p>Day ${state.day} overall · Week ${week()} · Next market update: Day ${week()*7+1}</p>`+summary);break}
  case 'end':return closingSummary()
  case 'cash':show(id,state.hasRegister?'Cash register':'Money cabinet',`<div class="big">${pesos(state.cash)}</div>`+summary+`<p>Total customers served: ${state.served}</p>`+primary('View inventory','book')+button('Start over','reset'));break
 case 'reset':show(id,'Start over?','<p>This will erase your store progress.</p>'+primary('Reset store','confirm'));break
 case 'cabinet':
  showDock('calc');break
 case 'solo':
 case 'calc':
 case 'pay':
  showDock(id);break
  case 'bags':{
   const items=state.order.flatMap(([i,n])=>Array(n).fill(i))
   const count=packingCount(items)
   const note=count<items.length?' Candies &amp; Sweets count as one item.':''
   const summary=`<p>${count} ${count===1?'item':'items'} · ${needsBag(items)?'Cellophane bag needed':'No bag needed'}.${note}</p>`
   show(id,'Customer order',state.order.map(([i,n])=>row(goods[i][0]+' · '+pesos(state.price[i])+' each',state.tray.filter(k=>k===i).length+' / '+n)).join('')+summary+primary('Back to store','back')+(state.tray.length?primary('Clear table','clear'):'')+primary('Next customer','skip'));break
  }
 }
}
const cart=new Map()
const needsRefill=i=>state.stock[i]<5
function refillBasket(){
 return new Map(state.restockIds.filter(i=>canOrder(i)&&needsRefill(i)).map(i=>[i,1]))
}
const inventoryName=i=>`${goods[i][0]}<small>${state.displayed[i]}/${displayLimit} displayed · ${inDrawer(i)} stored</small>`
const retailPrice=i=>`<strong class="${overpriced(i)?'overpriced':''}">${pesos(state.price[i])}</strong>`
function restockChecklist(){
 const ids=goods.map((_,i)=>i).filter(canOrder)
 const {offers}=wholesale()
 const entry=i=>`<label class="refillItem">
  <input type="checkbox" data-refill="${i}" ${state.restockIds.includes(i)?'checked':''}>
  <span>${inventoryName(i)}<small>${state.stock[i]} left · ${offers[i].batch} for ${pesos(offers[i].price)}</small></span>
  <span class="refillPrice"><b>${!needsRefill(i)?'Stocked':state.stock[i]?'Low':starterProduct(i)||state.extra.includes(i)?'Sold out':'New'}</b><small>Retail ${retailPrice(i)}</small></span></label>`
 const low=ids.filter(needsRefill),stocked=ids.filter(i=>!needsRefill(i))
 low.sort((a,b)=>Number(state.restockIds.includes(b))-Number(state.restockIds.includes(a)))
 return `<h3>Restock checklist</h3>
   <small>Order refills buys one pack of 5 for each checked product with fewer than 5 left, including stored stock.</small>
   <div class="refillTotal">${primary('Order refills','orderRefills')}<small role="status"></small></div>
   ${stocked.length?`<details open><summary>Stocked products (${stocked.length})</summary>${stocked.map(entry).join('')}</details>`:''}
   ${low.length?`<h3>Below 5 in stock (${low.length})</h3>${low.map(entry).join('')}`:'<p>All products stocked.</p>'}`
}
function refreshRefillTotal(){
 const basket=refillBasket(),{sum}=wholesale(basket)
 const order=panel.querySelector('[data-act="orderRefills"]')
 order.disabled=!ordersOpen()||!basket.size||sum>state.cash
 order.textContent=`Order refills · ${pesos(sum)}`
 panel.querySelector('.refillTotal small').textContent=!ordersOpen()?'Orders reopen at 8 AM':
  sum>state.cash?`Short by ${pesos(rounded(sum-state.cash))}`:`${basket.size} ${basket.size===1?'pack':'packs'} · Wallet ${pesos(state.cash)}`
}
panel.addEventListener('change',event=>{
 const input=event.target
 if(!input.matches('[data-refill]')||!state.restockIds)return
 const i=Number(input.dataset.refill)
 state.restockIds=state.restockIds.filter(id=>id!==i)
 if(input.checked)state.restockIds.push(i)
 localStorage.setItem(saveKey,JSON.stringify(state))
 refreshRefillTotal()
})
function wholesale(basket=cart){
 const offers=[
  ...goods.map(([name],i)=>({kind:'product',i,name,left:state.stock[i],batch:5,price:cost(i)*5})),
  {kind:'bags',name:'Cellophane bags',left:state.bags,batch:10,price:5},
  {kind:'plastic',name:'Tingi plastic',left:state.plastic,batch:plasticBatch,price:plasticPrice},
  ...weaponIds.map(i=>({kind:'weapon',i,name:weaponNames[i],left:state.weaponStock[i],batch:5,price:25}))
 ]
 const lines=[...basket].map(([key,count])=>{
  const {kind,i,batch,price}=offers[key]
  return {kind,i,qty:batch*count,amount:rounded(price*count)}
 })
 return {offers,lines,sum:lines.reduce((n,line)=>n+cents(line.amount),0)/100}
}
function showWholesale(firstItem){
 if(!ordersOpen())return phoneHome()
 const scroll=panel.querySelector('.appContent')?.scrollTop||0
 const expanded=new Set(zoom.open?[...panel.querySelectorAll('details[open]')].map(el=>el.dataset.category):[])
 const category=categories.findIndex(c=>c.ids.includes(firstItem))
 if(category>=0)expanded.add(String(category))
 const {offers}=wholesale()
 const rows=offers.map(({name,left,batch,price,i},key)=>{
  const qty=(cart.get(key)||0)*batch
  const info=i===iceId?left+' in fridge':i>=17&&!state.extra.includes(i)?'New product':left+' left'
  const step=add=>`<button data-act="${add?'plus':'minus'}${key}" aria-label="${add?'Add':'Remove'} ${batch} ${name}">${add?'+':'−'}</button>`
  const needsPouch=sweetItems.includes(i)&&!state.plastic
  return row(`${name}<small>${info} · ${batch} for ${pesos(price)}</small>${needsPouch?'<small>Needs tingi plastic</small>':''}`,
   step(false)+`<input class="qty" data-order="${key}" inputmode="numeric" autocomplete="off" value="${qty}"
    aria-label="${name} quantity" title="Order in multiples of ${batch}">`+step(true))
 })
 const footer=`<footer class="cartTotal"><div aria-live="polite"></div>`+
  button('Clear','emptyCart')+button('Order','placeOrder','primary')+'</footer>'
 phoneScreen('Orders',categoryMenu(rows,expanded),footer)
 refreshCart()
 const content=panel.querySelector('.appContent')
 if(category>=0){
  const group=content.querySelector(`[data-category="${category}"]`)
  const target=firstItem===categories[category].ids[0]?group:group.querySelector(`[data-order="${firstItem}"]`).closest('.row')
  target.scrollIntoView({block:'start'})
 }
 else content.scrollTop=expanded.size?scroll:0
}
// Update the existing controls so typing never replaces the focused input.
function refreshCart(){
 const {offers,sum}=wholesale()
 const invalid=panel.querySelector('[data-order][aria-invalid="true"]')
 for(const input of panel.querySelectorAll('[data-order]')){
  const key=Number(input.dataset.order)
  input.previousElementSibling.disabled=!cart.has(key)
  input.nextElementSibling.disabled=rounded(sum+offers[key].price)>state.cash
 }
 for(const group of panel.querySelectorAll('.category:not(.locked)')){
  const ids=categories[group.dataset.category].ids
  const available=ids.filter(canOrder)
  const selected=available.filter(i=>cart.has(i)).length
  const count=selected?`${selected} selected`:`${available.length} products`
  const locked=ids.length-available.length
  group.querySelector('summary small').textContent=count+(locked?` · ${locked} locked`:'')
 }
 const footer=panel.querySelector('.cartTotal')
 const status=footer.querySelector('div')
 status.textContent=invalid?invalid.validationMessage:sum>state.cash?`Short by ${pesos(sum-state.cash)}`:`${cart.size} selected · Wallet ${pesos(state.cash)}`
 status.classList.toggle('overpriced',!!invalid||sum>state.cash)
 footer.querySelector('[data-act=emptyCart]').disabled=!cart.size&&!invalid
 const order=footer.querySelector('[data-act=placeOrder]')
 order.textContent='Order · '+pesos(sum)
 order.disabled=!!invalid||!cart.size||sum>state.cash
}
function editOrder(input){
 const key=Number(input.dataset.order)
 if(!canOrder(key))return
 const {offers}=wholesale()
 const {name,batch}=offers[key]
 const qty=Number(input.value)
 const valid=/^\d*$/.test(input.value)&&Number.isSafeInteger(qty)&&qty%batch===0
 input.setCustomValidity(valid?'':`${name}: use multiples of ${batch}.`)
 input.setAttribute('aria-invalid',String(!valid))
 if(valid){
  if(qty)cart.set(key,qty/batch)
  else cart.delete(key)
 }
 refreshCart()
}
panel.addEventListener('focusin',event=>{
 if(event.target.matches('[data-order]'))event.target.select()
})
panel.addEventListener('input',event=>{
 if(!event.target.matches('[data-order]'))return
 playKeySound()
 editOrder(event.target)
})
panel.addEventListener('focusout',event=>{
 const input=event.target
 if(input.matches('[data-order]')&&input.validity.valid)input.value=String(Number(input.value))
})
panel.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||!event.target.matches('[data-order]'))return
 event.preventDefault()
 if(event.target.reportValidity())event.target.blur()
})
function placeOrder(basket=cart){
 if(!ordersOpen())return phoneHome()
 if(panel.querySelector('[data-order][aria-invalid="true"]'))return
 const {lines,sum}=wholesale(basket)
 if(!lines.length||[...basket.keys()].some(i=>!canOrder(i))||!purchase(sum))return
 state.delivery=lines
 state.deliveryDay=state.day
 basket.clear()
 zoom.close()
 render()
 const box=shop.querySelector('.delivery')
 box.classList.add('arriving')
 if(shop.querySelector('#catScene .catDeparture')&&!reducedMotion.matches){
  box.style.animationDelay='.6s'
  box.style.animationFillMode='backwards'
 }
}
function unpack(a){
 const {kind,qty,i}=state.delivery[0]
 if(a==='nextParcel'){
  state.delivery.push(state.delivery.shift())
  render();return
 }
 if(kind==='product'){
  if(i===iceId){
   if(a!=='fridge')return message('Place the ice in the refrigerator below the stock drawer.')
   state.displayed[i]=Math.min(displayLimit,state.stock[i]+qty)
  }else if(a!=='storeParcel'){
   if(!/^slot\d+$/.test(a))return message('Choose a highlighted shelf or the stock drawer.')
   const slot=Number(a.slice(4))
   if(!fitsShelf(i,slot))return message('Only snack packets go on the top hooks.')
   if(slot>=state.layout.length||state.layout[slot]!==null&&state.layout[slot]!==i)return message('That spot is occupied.')
   const old=state.layout.indexOf(i)
   if(old>=0)state.layout[old]=null
   state.layout[slot]=i
   state.displayed[i]=Math.min(displayLimit,state.displayed[i]+qty)
  }
  state.stock[i]+=qty
  if(!starterProduct(i)&&!state.extra.includes(i))state.extra.push(i)
 }else if(kind==='weapon'){
  if(a!=='supplies')return message('Place the supplies in the bottom-left paw drawer.')
  state.weaponStock[i]+=qty
 }else{
  if(a!=='supplies')return message('Place the packaging with the bags below the counter.')
  state[kind]+=qty
 }
 state.delivery.shift()
 if(state.delivery.length){render();return}
 delete state.delivery
 delete state.deliveryDay
 if(state.open&&!state.order.length&&state.displayed.some(qty=>qty>0))next()
 render()
 message('Delivery complete. All items stocked!')
}
function restoreStock(i,target){
 if(!storageOpen||!storedItems().includes(i))return
 const old=state.layout.indexOf(i)
 if(target==='buy'+i&&old>=0)target='slot'+old
 if(!/^slot\d+$/.test(target))return
 const slot=Number(target.slice(4))
 if(!fitsShelf(i,slot))return message('Only snack packets go on the top hooks.')
 if(state.layout[slot]!==null&&state.layout[slot]!==i)return
 if(state.displayed[i]>=displayLimit)return message(`${goods[i][0]} is full (${displayLimit}/${displayLimit}).`)
 if(old>=0)state.layout[old]=null
 state.layout[slot]=i
 state.displayed[i]=Math.min(displayLimit,state.stock[i])
 placing=null
 storageOpen=storedItems().length>0
 if(state.open&&!state.order.length)next()
 render()
}
let pinnedMesh=null,meshTimer
function showMesh(side,pin=false){
 clearTimeout(meshTimer)
 if(pin)pinnedMesh=side
 for(const el of shop.querySelectorAll('.meshSide')){
  const open=el.dataset.side===side
  const panel=el.querySelector('.meshPanel')
  if(open)updateLayer(panel,meshPanels.get(side)())
  else if(panel.firstChild)updateLayer(panel,'')
  el.classList.toggle('expanded',open)
  const tab=el.querySelector('[data-id^="mesh"]')
  tab.setAttribute('aria-expanded',open)
  tab.setAttribute('aria-pressed',el.dataset.side===pinnedMesh)
 }
}
function hideMeshSoon(){
 clearTimeout(meshTimer)
 meshTimer=setTimeout(()=>showMesh(pinnedMesh),250)
}
shop.addEventListener('pointerover',event=>{
 const edge=event.target.closest('.meshSide')
 if(edge&&!edge.contains(event.relatedTarget)&&event.pointerType==='mouse'&&!event.buttons&&!drag)showMesh(edge.dataset.side)
})
shop.addEventListener('pointerout',event=>{
 const edge=event.target.closest('.meshSide')
 if(edge&&!edge.contains(event.relatedTarget)&&event.pointerType==='mouse')hideMeshSoon()
})
document.addEventListener('pointerdown',event=>{
 if(pinnedMesh&&!event.target.closest('.meshSide,[data-id="parcel"],[data-id^="stored"]'))showMesh(null,true)
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!zoom.open&&shop.querySelector('.meshSide.expanded')){
  event.stopImmediatePropagation()
  showMesh(null,true)
 }
},true)
function action(a){
 if(a==='toggleLights'){
  state.lightsOn=state.lightsOn===false
  syncShopFront()
  localStorage.setItem(saveKey,JSON.stringify(state))
  return
 }
 if(a==='backToMenu')return backToMenu()
 if(state.billVisit){
  if(!['viewBill','phone','toggleShop'].includes(a))return
  finishBillVisit()
  if(a==='viewBill')return showBills()
 }
 if(state.walkout)return
 if(state.cashOffer)return
 if(state.haunt){
  if(a==='toggleShop')message('Use the bottom-left paw drawer or wait until 4 AM.')
  return
 }
 if(hauntOmen&&a!=='toggleShop')return
 const meshTab=/^mesh(?:Left|Right)\d*$/.test(a)
 if(state.threat){
  const {kind}=state.threat
  if(kind==='holdaper'){
   if(/^holdap\d+$/.test(a))payHoldaper(Number(a.slice(6)))
   return
  }
  if(a==='skip'){zoom.close();return finishThreat(0)}
  if(!meshTab&&!/^(buy|remove)\d+$/.test(a)&&!['tray','bags','dropBag','clear','back'].includes(a))return
 }
 if(meshTab){
  if(!displayExpansions())return
  const side=a.slice(4)
  return showMesh(pinnedMesh===side?null:side,true)
 }
 if(a==='toggleShop'){
  if(state.delivery)return message('Finish unpacking the delivery first.')
  if(state.feedback||state.payment||state.handover)return message('Finish the current sale first.')
  storageOpen=false
  placing=null
  if(state.open){
   if(shop.querySelector('#openStock'))render()
    if(hauntOmen){
     state.hauntDoneDay=state.day
     delete state.nightPlan.kind
     resetHauntScene()
   }
   return openTool('end')
  }
  if(!state.displayed.some(qty=>qty>0)){
   if(storedItems().length)return openTool('storage')
   if(shop.querySelector('#openStock'))render()
   return openTool('orders')
  }
   state.open=true
   state.doorPosition=0
  if(!state.order.length||state.order.some(([i,n])=>state.displayed[i]<n))next()
  render()
  return
 }
 if(state.delivery)return unpack(a)
 if(/^unavailable\d+$/.test(a))return declineRequest(Number(a.slice(11)))
 if(storageOpen&&!a.startsWith('storeItem')){
  if(a==='drawerNext'||a==='drawerPrev'){
   drawerPage+=a==='drawerNext'?1:-1
   placing=null;render();return
  }
  if(a.startsWith('slot')||a.startsWith('buy'))return restoreStock(placing,a)
  if(a.startsWith('stored')){
   const i=Number(a.slice(6))
   placing=placing===i?null:i
  }else{
   storageOpen=false
   placing=null
  }
  return render()
 }
 if(state.feedback&&a==='calc')return openTool('solo')
 if(state.feedback&&!(tool==='solo'&&!dock.inert&&a.startsWith('key'))){
  if(a==='solo')return openTool('solo')
  if(state.feedback<0&&state.receipt&&a==='receipt'){
   const {lines,total,paid}=state.receipt
   const due=paid-total
   show('receipt','Resibo',lines.map(({name,qty,price})=>
    row(`${name}<small>${qty} × ${pesos(price)}</small>`,pesos(qty*price))).join('')+
    row('Order total',pesos(total))+row('Customer paid',pesos(paid))+
    row('Change due',pesos(due))+row('Change given',pesos(due+state.feedback))+
     row('<b>Still owed</b>',`<b>${pesos(-state.feedback)}</b>`)+primary('Calculator only','solo')+primary('Back to table','back'))
   return
  }
  if(a==='back')return zoom.close()
  if(state.feedback>0){
   if(a!=='takeBack')return
   state.cash=rounded(state.cash+state.feedback)
   state.feedback=0
   delete state.returner
   zoom.close()
   if(!state.pendingSale)return completeOrder()
   state.handover=state.pendingSale.received=total()
   return render()
  }
  if(state.feedback<0&&a==='cash'){
   drawerOpen=!drawerOpen
   render();return
  }
  if(state.feedback<0&&drawerOpen&&a.startsWith('repay')){
   const value=Number(a.slice(5))
   if(!values.includes(value)||value>state.cash||value>-state.feedback)return message(`Please give only ${pesos(-state.feedback)} more.`)
   state.feedback=rounded(state.feedback+value)
   state.cash=rounded(state.cash-value)
   state.shortChange=rounded(state.shortChange-value)
   state.correction??=[]
   state.correction.push(value)
   if(state.feedback){render();return}
  }else if(a!=='continue')return message('Use the cash drawer to give the missing change.')
  zoom.close()
  drawerOpen=false
  state.correction=[]
  delete state.receipt
  state.feedback=0
  return completeOrder()
 }
 if(a.startsWith('buy')||['tray','bags','dropBag','skip'].includes(a)){
  if(!state.open)return message('Tap Open above the store sign to welcome customers.')
  if(state.arrivalWait)return
 }
 if(a==='hideRegister')return hideDock()
 if(a==='closeRegisterDrawer'&&state.hasRegister&&!state.payment){
  coins=[]
  hideDock()
  return showDock('calc')
 }
 if(a==='openRegister'&&state.hasRegister&&!state.payment){
  coins=[]
  dock.querySelector('.closedTill').outerHTML=cashDrawer(false,true)
  dock.querySelector('[data-act="openRegister"]').disabled=true
  openRegisterDrawer()
  return
 }
 if(state.payment&&state.hasRegister){
  if(/^ring\d+$/.test(a))return ringProduct(Number(a.slice(4)))
  if(a!=='sell'||!registerReady())return openTool('pay')
 }else if(state.payment&&a!=='sell'&&!a.startsWith('key'))return openTool('pay')
 if(state.handover){
  if(a==='handover'){
   zoom.close()
    state.handover=0
    delete state.pendingSale
    return completeOrder()
  }
  if(a.startsWith('give'))return
  if(a.startsWith('buy')||a.startsWith('remove')||['storage','phone','orders','orderPackaging','orderIce','upgrades','clear','skip','end','morning','tomorrow','tray','bags','dropBag'].includes(a)){
   zoom.close()
   return
  }
 }
 const i=Number(a.match(/\d+$/)?.[0]||0)
 if(a==='bills')return showBills()
 if(/^payPower\d+$/.test(a))return payPower(i)
 if(a==='expandDisplay')return showUpgrades('mesh')
 if(a==='upgradeRestock')return showUpgrades('restock')
 if(a==='installRestock'){
  if(state.restockIds||state.level<restockLevel||!purchase(restockCost))return showUpgrades()
  state.restockIds=goods.map((_,i)=>i).filter(i=>canOrder(i)&&state.stock[i]>0)
  render()
  return openTool('book')
 }
 if(a==='orderRefills'&&state.restockIds)return placeOrder(refillBasket())
 if(a==='upgradeRegister')return showUpgrades('register')
 if(a==='installRegister'){
  if(state.hasRegister||state.level<registerLevel||!purchase(registerCost))return showUpgrades()
  state.hasRegister=true
  coins=[]
  expr=''
  zoom.close()
  render()
  return message('Cash register installed!')
 }
 if(/^installShelf\d+$/.test(a)){
  if(i!==displayExpansions()||i>=shelfCosts.length||!purchase(shelfCosts[i]))return showUpgrades()
  state.meshUpgrades++
  zoom.close()
  render()
  return message(`Mesh display expanded! ${slotsPerExpansion} more spaces.`)
 }
 if(a.startsWith('shopLevel')&&i<=state.level)return showWholesale(milestones[i-2]?.ids[0])
 if(a.startsWith('storeItem')){
  if(i===iceId)return message('Keep the ice in the refrigerator.')
  const slot=state.layout.indexOf(i)
  if(slot<0)return
  if(state.tray.includes(i))return message('Remove this product from the table first.')
  state.layout[slot]=null
  state.displayed[i]=0
  render()
  if(storageOpen)return
  return message(`${goods[i][0]} × ${state.stock[i]} stored in the center drawer.`)
 }
 if(a.startsWith('buy')){
  zoom.close()
  if(state.tray.filter(k=>k===i).length>=state.displayed[i])return message('No more '+goods[i][0]+' on display.')
  if(packingCount([...state.tray,i])>6)return message('Table full. Tap an item to remove it.')
   if(sweetItems.includes(i)&&!state.plastic&&!state.tray.some(k=>sweetItems.includes(k)))return message('Out of tingi plastic. Restock with the phone.')
  state.tray.push(i)
 }else if(a.startsWith('remove'))state.tray.splice(i,1)
 else if(a==='placeOrder')return placeOrder()
 else if(a==='emptyCart'){cart.clear();return showWholesale()}
 else if(/^(plus|minus)\d+$/.test(a)){
  if(!canOrder(i))return
  const {offers,sum}=wholesale()
  const add=a.startsWith('plus')
  if(add&&rounded(sum+offers[i].price)>state.cash)return
  const input=panel.querySelector(`[data-order="${i}"]`)
  if(!input)return
  input.value=Math.max(0,(cart.get(i)||0)+(add?1:-1))*offers[i].batch
  editOrder(input)
  return
  }else if(a==='setAllPrices'||a.startsWith('base')||a.startsWith('less')||a.startsWith('more')){
   if(a==='setAllPrices')state.price=goods.map((_,i)=>basePrice(i))
   else if(a.startsWith('base'))state.price[i]=basePrice(i)
  else state.price[i]=Math.min(99.99,Math.max(cost(i),rounded(state.price[i]+(a.startsWith('less')?-.5:.5))))
  render();openTool('prices');return
 }else if(a.startsWith('key')){
  const k=a.slice(3)
  if(k==='C')expr=''
  else if(k==='erase')expr=expr.slice(0,-1)
  else if(k==='='){
   const m=expr.match(/^(-?\d+\.?\d*)([+×÷−])(\d+\.?\d*)$/)
   if(m){
    let x=+m[1],y=+m[3],v={'+':x+y,'−':x-y,'×':x*y,'÷':x/y}[m[2]]
    expr=Number.isFinite(v)?String(+v.toFixed(5)):''
   }
  }else if(k==='.'){
   const operand=expr.split(/[+×÷−]/).pop()
   if(!operand.includes('.')&&expr.length<13)expr+=operand?'.':'0.'
  }else if(/\d/.test(k)){if(expr.length<13)expr+=k}
  else if(expr){
   if(/[+×÷−]$/.test(expr))expr=expr.slice(0,-1)
   if(/[+×÷−]/.test(expr))action('key=')
   expr+=k
  }
  const screen=dock.querySelector('.display')
  screen.textContent=expr||'0'
  screen.scrollLeft=screen.scrollWidth
  if(!state.hasRegister){
   document.querySelector('#readout').innerHTML=calcText()
   layerContent.delete(shop.querySelector('#fixtures'))
  }
  return
 }else if(a==='back')return zoom.close()
   else if(a==='tray'||a==='bags')return openTool('bags')
  else if(a==='dropBag'){
   if(!matches())return message('Complete the order before packing.')
   if(state.threat?.kind==='robber')return finishThreat(state.tray.length)
   if(!needsBag(state.tray))return message('No bag needed for 1–2 items.')
   if(!state.bags)return openTool('orderPackaging')
   state.bags--
   beginPayment(true)
   zoom.close()
   return render()
  }else if(a==='sell'){
   if(!state.payment||!matches())return
   const packed=state.tray.some(i=>sweetItems.includes(i))
   const due=total()
   const received=rounded(state.payment-changeTotal())
   coins=[]
   delete state.pendingChange
   const difference=rounded(due-received)
   // Save the offer itself so reloading never rerolls the customer's decision.
   state.feedback=difference>0&&pick(2)===0?0:difference
   if(difference>0&&!state.feedback)state.extraChange=rounded(state.extraChange+difference)
   if(state.feedback>=0){
    // syncLayout clears sold-out slots; remember where to put a canceled order.
    state.pendingSale={day:state.day,tender:state.payment,received,previousBest:levelSales(),
     slots:state.tray.map(i=>state.layout.indexOf(i))}
    state.patience=Math.max(state.patience,elderKind(state.customer)?5:10)
   }
   drawerOpen=state.feedback<0
   if(state.feedback<0){
    state.receipt={
     lines:state.order.map(([i,qty])=>({name:goods[i][0],qty,price:state.price[i]})),
     total:due,paid:state.payment
    }
   }
   state.payment=0
   delete state.rung
   state.revenue=rounded(state.revenue+due)
   state.shortChange=rounded(state.shortChange+Math.max(0,-state.feedback))
   state.cash=rounded(state.cash+received)
   state.served++;state.sales++
   if(packed)state.plastic=Math.max(0,state.plastic-1)
   state.tray.forEach(i=>{state.stock[i]--;state.displayed[i]--})
   if(state.feedback){
    if(state.feedback<0){state.tray=[];state.order=[]}
    expr=''
    clearMessage()
    zoom.close();render();return
   }
   // Keep the paid items on the tray until they are handed over.
   state.handover=rounded(due)
   expr=''
   clearMessage()
   return render()
  }else if(a==='morning'||a==='tomorrow'){
   if(a==='morning'){
    if(minutes()>=480)return
    state.minute=480
    delete state.previousDay
   }else{
    startNextDay(480)
    state.open=false
   }
    resetHauntScene()
    delete state.arrivalWait
    state.order=[]
   state.tray=[]
   expr=''
   if(state.open)next()
 }
 else if(a==='skip')next()
 else if(a==='clear')state.tray=[]
 else if(a==='confirm'){
  clearMessage()
  cart.clear()
  coins=[]
  expr=''
  atCounter=null
  arriving=false
  zoom.close()
  return backToMenu(true)
 }
 else return openTool(a)
 if(state.threat?.kind==='robber'&&matches()){
  zoom.close()
  return finishThreat(state.tray.length)
 }
 beginPayment()
 zoom.close();render()
}
let drag=null,blockClick=false
document.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||event.button!==0)return
 blockClick=false
 if(state.walkout||state.haunt||hauntOmen)return
 if(state.threat){
  // Money for the holdaper is dragged straight out of the cabinet. A robber still
  // gets his requested item dragged to the table like any other order.
  if(state.threat.kind==='holdaper'){
   if(state.threat.remaining<=demandSeconds){
    const bill=event.target.closest('[data-id^="holdap"]')
    if(bill)drag={id:bill.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,note:Number(bill.dataset.id.slice(6))}
   }
   return
  }
 }
 if(state.cashOffer){
  if(event.target.closest('[data-id="customerCash"]')){
   drag={id:'customerCash',pointer:event.pointerId,x:event.clientX,y:event.clientY}
  }
  return
 }
 if(state.feedback<0&&drawerOpen){
  const piece=event.target.closest('[data-id^="repay"]')
  if(piece)drag={id:piece.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY}
  return
 }
 if(state.payment||state.feedback||state.billVisit)return
 if(state.handover){
  const unit=event.target.closest('#tray [data-id^="give"]')
  if(unit)drag={id:unit.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,give:unit}
  return
 }
 const source=event.target.closest(state.delivery?'[data-id="parcel"]':storageOpen?'[data-id^="stored"],[data-id^="buy"]':'[data-id^="buy"],[data-id="bags"]')
 if(!source)return
 const id=source.dataset.id
 drag={id,pointer:event.pointerId,x:event.clientX,y:event.clientY,parcel:id==='parcel'?source:null,stored:id.startsWith('stored')?Number(id.slice(6)):null}
})
function deliveryTarget(event){
 return document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id^="slot"],[data-id="supplies"],[data-id="storeParcel"],[data-id="fridge"],[data-id^="buy"]')
}
function overTray(event){
 const fullTable=shop.classList.contains('portrait')&&!(state.feedback<0)
 const box=shop.querySelector(fullTable?'#portraitTable > rect':'#tray').getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
function overCabinet(event){
 const id=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id]')?.dataset.id
 return id==='cabinet'||(state.hasRegister&&id==='calc')
}
function overCustomer(event){
 const target=document.querySelector('#customerDrop')
 if(!target)return false
 const box=target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
function overHoldaper(event){
 return !!document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id="dropHoldap"]')
}
function playDragSound({id,stored,parcel,give,note}){
 if(note!=null)return playMoneySound(note)
 if(id==='customerCash')return playMoneySound(state.cashOffer)
 if(id.startsWith('repay'))return playMoneySound(Number(id.slice(5)))
 if(id==='bags')return playPickupSound(bagSound)
 if(give){
  if(needsBag(state.tray))return playPickupSound(plasticSound)
  const unit=trayUnits(state.tray)[Number(id.slice(4))]
  return unit.sweets?playPickupSound(sweetsSound):playProductSound(unit.v)
 }
 if(parcel){
  const batch=state.delivery[0]
  return batch.kind==='product'?playProductSound(batch.i):playPickupSound(plasticSound)
 }
 playProductSound(stored??Number(id.slice(3)))
}
document.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.pointer)return
 const {clientX:x,clientY:y}=event
 if(!drag.ghost){
  if(Math.hypot(x-drag.x,y-drag.y)<6)return
  blockClick=true
  shop.setPointerCapture(event.pointerId)
  document.body.classList.add('dragging')
  if(drag.stored!=null&&!isSnack(drag.stored))shop.classList.add('lowerOnly')
  drag.ghost=document.createElementNS(shop.namespaceURI,'g')
  drag.ghost.id='carry'
  drag.ghost.innerHTML=drag.id==='customerCash'?tenderArt(state.cashOffer):drag.note!=null?tenderArt(drag.note):drag.stored!=null?displayArt(drag.stored):drag.parcel?g(0,93,drag.parcel.innerHTML):drag.give?[...drag.give.children].filter(node=>node.localName!=='title').map(node=>node.outerHTML).join('')
   :drag.id.startsWith('repay')?changePiece(Number(drag.id.slice(5))):drag.id==='bags'?bagIcon():icon(Number(drag.id.slice(3)))
  shop.append(drag.ghost)
  playDragSound(drag)
  if(!drag.parcel&&!storageOpen&&drag.id!=='customerCash'&&drag.note==null)shop.querySelector('#tray').classList.add('ready')
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector('#stockDrawer').classList.add('ready')
 }
 // A touch device can report several moves between frames. Keep the latest
 // position for drawing; finishDrag still checks the actual release point.
 drag.move=event
 if(drag.frame==null)drag.frame=requestAnimationFrame(drawDrag)
})
function drawDrag(){
 drag.frame=null
 const event=drag.move
 const {clientX:x,clientY:y}=event
 const point=new DOMPoint(x,y).matrixTransform(shop.getScreenCTM().inverse())
 const tray=shop.querySelector('#tray')
 if(drag.note!=null){
  shop.querySelector('[data-id="dropHoldap"]')?.classList.toggle('over',overHoldaper(event))
 }else if(drag.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.toggle('over',overCabinet(event))
 }else if(drag.parcel||drag.stored!=null){
  // Pointer capture sends moves to the shop even when the parcel crosses a tab.
  const edge=document.elementFromPoint(x,y)?.closest('.meshSide')
  const side=edge?.dataset.side||pinnedMesh
  if(shop.querySelector('.meshSide.expanded')?.dataset.side!==(side||undefined))showMesh(side)
  const target=deliveryTarget(event)?.querySelector('.stockTarget')
  if(target!==drag.target){
   drag.target?.classList.remove('over')
   target?.classList.add('over')
   drag.target=target
  }
 }else if(drag.give){
  tray.classList.remove('over')
  document.querySelector('#customerDrop')?.classList.toggle('over',overCustomer(event))
 }else{
  tray.classList.toggle('over',!storageOpen&&overTray(event))
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector(storageOpen?'#openStock':'#stockDrawer').classList.toggle('over',!!document.elementFromPoint(x,y)?.closest('#stockDrawer,#openStock'))
 }
 drag.ghost.setAttribute('transform',`translate(${point.x} ${point.y-15}) rotate(-7) scale(.8)`)
}
function finishDrag(event){
 if(event.type==='lostpointercapture'&&event.target!==shop)return
 if(!drag||event.pointerId!==drag.pointer)return
 const current=drag
 drag=null
 if(!current.ghost)return
 if(current.frame!=null)cancelAnimationFrame(current.frame)
 current.ghost.remove()
 document.body.classList.remove('dragging')
 shop.classList.remove('lowerOnly')
 document.querySelector('#tray').classList.remove('ready','over')
 document.querySelector('#customerDrop')?.classList.remove('over')
 shop.querySelector('#stockDrawer').classList.remove('ready','over')
 shop.querySelector('#openStock')?.classList.remove('over')
 document.querySelector('[data-id="dropHoldap"]')?.classList.remove('over')
 if(current.note!=null){
  if(event.type==='pointerup'&&overHoldaper(event))payHoldaper(current.note)
  return
 }
 if(current.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.remove('over')
  if(event.type==='pointerup'&&overCabinet(event))collectCash()
  return
 }
 if(event.type==='pointerup'&&current.id.startsWith('buy')&&document.elementFromPoint(event.clientX,event.clientY)?.closest('#stockDrawer,#openStock')){
  return action('storeItem'+current.id.slice(3))
 }
 if(current.parcel||current.stored!=null){
  hideMeshSoon()
  shop.querySelector('.stockTarget.over')?.classList.remove('over')
  if(event.type!=='pointerup')return
  const target=deliveryTarget(event)?.dataset.id||''
  if(current.stored!=null)return restoreStock(current.stored,target)
  if(state.delivery)action(target)
  return
 }
 if(storageOpen)return
 if(event.type==='pointerup'&&current.give){
  if(overCustomer(event))action('handover')
  return
 }
 if(event.type==='pointerup'&&overTray(event)){
  origin=`${event.clientX-innerWidth/2}px ${event.clientY-innerHeight/2}px`
  action(current.id==='bags'?'dropBag':current.id)
 }
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,finishDrag)
document.addEventListener('click',event=>{
 if(blockClick&&event.detail){
  event.preventDefault();event.stopImmediatePropagation();blockClick=false
 }
},true)
// Some touch browsers suppress the next click immediately after a drag.
shop.addEventListener('touchend',event=>{
 const control=event.target.closest('[data-id="backToMenu"],[data-id="toggleLights"]')
 if(!control||event.touches.length||!event.cancelable)return
 const {clientX,clientY}=event.changedTouches[0]
 if(!control.contains(document.elementFromPoint(clientX,clientY)))return
 event.preventDefault()
 action(control.dataset.id)
},{passive:false})
shop.addEventListener('click',event=>{
 const el=event.target.closest('[data-id]')
 if(!el)return
 if(el.dataset.id.startsWith('repay'))return
 origin=`${event.clientX-innerWidth/2}px ${event.clientY-innerHeight/2}px`
 action(el.dataset.id)
})
shop.addEventListener('keydown',event=>{
 if(['Enter',' '].includes(event.key)&&event.target.dataset.id){
  event.preventDefault()
  const id=event.target.dataset.id
  if(id==='customerCash')return collectCash()
  if(id==='bags'){
   const before=state.bags
   action('dropBag')
   if(state.bags<before)playPickupSound(bagSound)
   return
  }
  action(id.startsWith('give')?'handover':id)
 }
})
let cashDrag=null
function moveMoney(source){
 const value=Number(source.dataset.value)
 const returning=source.closest('.changeTray')
 const hint=dock.querySelector('.cashHint')
 if(returning){
  const index=coins.indexOf(value)
  if(index<0)return
  coins.splice(index,1)
 }else{
  if(rounded(changeTotal()+value)>rounded(state.cash+state.payment)){
   hint.textContent='Not enough cash in the drawer.'
   return
  }
  coins.push(value)
 }
 if(state.payment)state.pendingChange=coins
 hint.textContent='Drag money back to return it.'
 dock.querySelector('.changeTray').innerHTML=changeTray()
}
dock.addEventListener('pointerdown',event=>{
 const source=event.target.closest('.money')
 if(!source||!event.isPrimary||event.button!==0)return
 const target=dock.querySelector(source.closest('.changeTray')?'.drawer .keys':'.changeTray')
 source.setPointerCapture(event.pointerId)
 cashDrag={source,target,id:event.pointerId,x:event.clientX,y:event.clientY}
})
function inCashTarget(event){
 const box=cashDrag.target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
dock.addEventListener('pointermove',event=>{
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {clientX:x,clientY:y}=event
 if(!cashDrag.ghost){
  if(Math.hypot(x-cashDrag.x,y-cashDrag.y)<5)return
  const ghost=cashDrag.source.cloneNode(true)
  ghost.querySelector('sup')?.remove()
  ghost.removeAttribute('style')
  ghost.classList.add('movingCash')
  ghost.setAttribute('aria-hidden','true')
  ghost.tabIndex=-1
  document.body.append(ghost)
  cashDrag.ghost=ghost
  playMoneySound(Number(cashDrag.source.dataset.value))
  cashDrag.target.classList.add('cashReady')
  blockClick=true
 }
 cashDrag.target.classList.toggle('cashOver',inCashTarget(event))
 cashDrag.ghost.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(-8deg)`
})
function finishCash(event){
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {source,ghost,target}=cashDrag
 const valid=ghost&&event.type==='pointerup'&&inCashTarget(event)
 cashDrag=null
 ghost?.remove()
 target.classList.remove('cashReady','cashOver')
 if(valid)moveMoney(source)
 if(event.pointerType==='mouse'&&!dock.matches(':hover'))tuckAway()
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])dock.addEventListener(type,finishCash)
dock.onclick=event=>{
 const moneyButton=event.target.closest('.money')
 if(moneyButton&&event.detail===0)return moveMoney(moneyButton)
 const control=event.target.closest('[data-act]')
 if(!control||control.disabled)return
 if(control.dataset.act.startsWith('plu'))return enterProductCode(control.dataset.act.slice(3))
 if(control.matches('.calculator button,.productKey'))playKeySound()
 action(control.dataset.act)
}
zoom.onclick=event=>{
 // Open a selected app in the regular dialog so it stays put while in use.
 if(previewOpen()&&event.target.matches('.appIcon,.billButton,.book [data-act]'))zoom.close()
 if(event.target.dataset.act)return action(event.target.dataset.act)
 if(event.target.id==='close'||event.target===zoom)zoom.close()
}
const shopSize=new ResizeObserver(resize)
document.addEventListener('visibilitychange',()=>document.hidden?pauseClock():resetClockTimer())
window.addEventListener('pagehide',pauseClock)
window.addEventListener('pageshow',resetClockTimer)
function backToMenu(restart=false){
 if(drag||cashDrag)return
 replyingTo=null
 pauseClock()
 clearMessage()
 clearTimeout(meshTimer)
 resetHauntScene()
 hideDock()
 stopRegisterSounds()
 shopSize.disconnect()
 gameView.inert=true
 if(restart){
  state=fresh()
  localStorage.removeItem(saveKey)
  shopName.value=''
  shopName.setCustomValidity('')
 }
 // Both scenes use the same SVG definitions. Mount only the visible one.
 shop.replaceChildren()
 showTitle()
 const menuButton=restart?playButton:continueButton
 menuButton.focus({preventScroll:true})
}
function startShop(){
 gameView.inert=false
 resetHauntScene()
 // A shop saved at the former curfew can have stock but no waiting order.
 if(state.open&&!state.order.length&&!state.delivery&&!state.feedback&&!state.walkout&&!state.tray.length&&state.displayed.some(Boolean))next()
 beginPayment()
 buildShop()
 render()
 shopSize.observe(shop)
 if(state.payment&&!state.feedback)openTool('pay')
 resetClockTimer()
}
