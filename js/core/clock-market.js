// Clock and market rules: game time (1 real second = 1 game minute, 1440 minutes/day),
// weekday-based wholesale market prices, markup limits, the price editor and sale-price helpers.
// Defines minutes(), ordersOpen(), timeText(), cost(), basePrice(), total(), matches(), etc.
// Runs after state.js and uses its state plus DOM refs (panel/shop/dock); UI and render functions are
// resolved at call time from later scripts. Top-level code seeds missing state.minute/marketPrices/markup
// for older saves, so keep those defaults save-compatible.
// Resume older saves at their last sale-based time.
const minutesPerDay=24*60,minuteMs=1000
state.minute??=Math.min(480+state.sales*30,minutesPerDay-1)
// Current game minute of the day (0-1439).
const minutes=()=>state.minute
// Wholesale orders and rider hours are open from 8:00 AM to 8:00 PM.
const ordersOpen=()=>minutes()>=8*60&&minutes()<20*60
if(state.delivery)state.deliveryDay??=state.day
// Refreshes order/refill buttons, rider hours and phone state when 8 AM/8 PM passes or the phone opens.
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
// Formats the current game minute as 12-hour clock text, e.g. "8:05 AM".
const timeText=()=>`${Math.floor(minutes()/60)%12||12}:${String(minutes()%60).padStart(2,'0')} ${minutes()<720?'AM':'PM'}`
// Weekday name for a day number (day 1 = Monday).
const dayName=(day=state.day)=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][(day-1)%7]
// Keep the current prices from older saves until the next Monday.
state.marketPrices??=goods.map(([,base],i)=>base+(state.day===1||base<3?0:(state.day*13+i*7)%5-2))
// Current in-game week number (days 1-7 = week 1).
const week=()=>Math.ceil(state.day/7)
// Current wholesale market price for product i.
const market=i=>state.marketPrices[i]
// Percentage change of the whole market basket vs last week; used by the Presyo report.
function marketChange(){
 if(!state.lastMarket)return 0
 // Sums a price list in centavos to avoid floating-point drift.
 const basket=prices=>prices.reduce((sum,price)=>sum+cents(price),0)
 const previous=basket(state.lastMarket)
 return Math.round((basket(state.marketPrices)-previous)*1000/previous)/10
}
const weeklyMarkups=[15,20,25,30,35,40,50]
state.markup??=20
// Monday rollover: shifts each market price within its band, rerolls base markup and notifies the player.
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
 state.markup=weeklyMarkups[pick(weeklyMarkups.length)]
 if(state.stock.some(Boolean))message(`Week ${week()} · Base markup: ${state.markup}%. Check Presyo.`)
}
// Advances to the next day: closes power billing, snapshots previousDay on midnight shifts, rolls weather, resets counters and runs Monday market updates.
function startNextDay(minute){
 closePowerDay()
 if(!state.haunt&&!state.threat)resetHauntScene()
 delete state.hauntDoneDay
 // An overnight shift needs the closing figures before today's counters reset.
 if(minute===0){
  const {day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen}=state
   state.previousDay={day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen,powerPaid:state.powerPaid,acash:state.acash,acashFees:state.acashFees,wages:state.wages}
 }else delete state.previousDay
 state.day++
 rollWeather()
 state.minute=minute
 state.salesCredit=Math.min(levelSales(),nextLevelGoal()?.sales??0)
 state.sales=state.revenue=state.spent=state.extraChange=0
 state.cashStolen=state.itemsStolen=0
 state.powerPaid=0
 state.wages=0
 if(state.staff&&staffDue())message('Sweldo due. Open Staff on your phone to renew.')
 state.acashFees=0
 // Change still owed follows the customer across midnight.
 state.shortChange=Math.max(0,-(state.feedback||0))
 if((state.day-1)%7===0)updateWeeklyMarket()
}
// Updates clock text, clock button labels and analog hands inside root (the shop scene or phone panel).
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
// Re-renders day-dependent UI after midnight/Monday rollover, preserving the open tool and unsaved price drafts.
function refreshDay(){
 updateLayer(shop.querySelector('#status'),statusBoard())
 const monday=(state.day-1)%7===0
 if(monday||state.catFedDay===state.day-1)updateLayer(shop.querySelector('#fixtures'),counter())
 if(monday){
  // The new market can change the price highlighting on the shelves.
  updateLayer(shop.querySelector('#merchandise'),shelves())
  showMesh(pinnedMesh,true)
 }
 resize()
 if(!zoom.open)return
  if(monday&&tool==='prices'&&canEditPrices()){
  // Keep draft text across the weekly refresh and check it against the new limits.
  const entries=new Map(Array.from(panel.querySelectorAll('[data-price]'),input=>[input.dataset.price,input.value]))
  openTool('prices')
  for(const input of panel.querySelectorAll('[data-price]')){
   input.value=entries.get(input.dataset.price)??input.value
  }
  refreshPriceDraft()
 }else if(['calendar','cash'].includes(tool)||monday&&['prices','book'].includes(tool))openTool(tool)
 if(tool==='phone'){
  if(panel.querySelector('.staffApp'))return showStaff()
  if(panel.querySelector('.weatherReport'))return showWeather()
  const weatherButton=panel.querySelector('.phoneWeather')
  if(weatherButton)weatherButton.outerHTML=phoneWeather()
  if(panel.querySelector('.billList'))return showBills()
  const bills=panel.querySelector('.appIcon[data-act=bills]')
  if(bills)bills.outerHTML=billButton()
  const date=panel.querySelector('.phoneDate')
  if(date)date.textContent=`${dayName()} · Day ${state.day}`
  const card=panel.querySelector('.levelCard')
  if(card)card.outerHTML=levelCard()
  if(monday&&panel.querySelector('.cartTotal'))showWholesale()
 }
}
// Main per-tick simulation step: advances time by count minutes, handles day rollover, then ticks threats, change, Acash, bills, tables, queue, customers and staff; autosaves every 10 minutes and on rollover.
// Keep the register, active drags and customer animations mounted as time passes.
function advanceClock(count){
 const wasOpen=ordersOpen(),wasPatrolling=patrolHours(),wasQuiet=quietShift()
 let time=minutes()+count
 const rolledOver=time>=minutesPerDay,visitor=state.haunt||state.threat
 while(time>=minutesPerDay){
  meterPower(minutesPerDay-minutes())
  time-=minutesPerDay
  startNextDay(0)
 }
 meterPower(time-minutes())
 state.minute=time
 if(wasQuiet!==quietShift())changeShift()
 // Refresh even at Level 8 and during a payment, before early returns.
 if(state.staff&&(rolledOver||wasOpen!==ordersOpen()||wasPatrolling!==patrolHours())){
  if(!ordersOpen())for(const hire of Object.values(state.staff))staffWork.delete(hire)
  syncStaff()
  if(zoom.open&&panel.querySelector('.staffApp'))showStaff()
 }
 if(wasOpen!==ordersOpen()||rolledOver){
  if(zoom.open)syncOrderAccess()
  if(state.delivery)updateLayer(shop.querySelector('#customerScene'),windowScene())
 }
 if(rolledOver)refreshDay()
 if(rolledOver&&!state.haunt&&!state.threat)updateLayer(shop.querySelector('#customerScene'),windowScene())
 refreshStreetTime()
 syncHaunts()
 tickRoach(count)
 neighborhoodLife.sync()
 syncClocks(shop)
 if(zoom.open)syncClocks(panel)
 const receipt=dock.querySelector('.registerTime')
 if(receipt)receipt.textContent=`Day ${state.day} · ${timeText()}`
 if(visitor!==(state.haunt||state.threat))return render()
 if(state.riderPayment||shop.querySelector('#riderShoppers.returning:not(:empty)')){
  if(rolledOver||time%10===0)localStorage.setItem(saveKey,JSON.stringify(state))
  return
 }
 if(state.threat)return tickThreat(count)
 if(state.feedback<0)tickChangeCase(count)
 if(payingOut()&&payoutDue())tickChangeCase(count,state.acashVisit)
 if(acceptedAcashOrder())tickAcashOrder(count)
 if(state.billVisit&&(!ordersOpen()||minutes()>=1080))return finishBillVisit()
 tickTables(count)
 tickQueue(count)
 updateCustomerWait(count)
 if(state.staff)tickStaff(count)
 if(rolledOver||time%10===0)localStorage.setItem(saveKey,JSON.stringify(state))
}
let clockTimer,nextMinute
// True when game time should advance: tab visible, shop view active, intro closed and not at the end-of-day screen.
function clockRunning(){
 return !document.hidden&&!gameView.inert&&!shopIntro.open&&
  !gameView.classList.contains('streetPreview')&&!(zoom.open&&tool==='end')
}
// setTimeout loop that catches up whole game minutes from the wall clock and calls advanceClock.
function tickClock(){
 if(!clockRunning())return
 const count=1+Math.floor((performance.now()-nextMinute)/minuteMs)
 if(count>0){
  nextMinute+=count*minuteMs
  advanceClock(count)
 }
 clockTimer=setTimeout(tickClock,Math.max(0,nextMinute-performance.now()))
}
// Stops and reschedules the clock loop from now; called when returning to the shop, closing dialogs or the tab becoming visible.
function resetClockTimer(){
 clearTimeout(clockTimer)
 if(!clockRunning())return
 nextMinute=performance.now()+minuteMs
 clockTimer=setTimeout(tickClock,minuteMs)
}
// Stops the clock loop and saves immediately; called on page hide, hidden tab, menu/restart and dialog pauses.
function pauseClock(){
 clearTimeout(clockTimer)
 customerVoice.stopEncounter()
 if(gameView.inert)return
 localStorage.setItem(saveKey,JSON.stringify(state))
}
// Legacy whole-peso wholesale quote formula; kept so existing order prices stay stable.
// Preserve existing whole-peso wholesale quotes; interpolate between them.
const wholesaleQuote=price=>Math.max(.5,Math.floor(price*.65))
// Wholesale cost of product i, interpolated between whole-peso quotes and floored at 0.25 for cheap goods.
function cost(i){
 const price=market(i)
 if(price<1)return Math.max(.25,Math.floor(price*2)/4)
 const low=Math.floor(price)
 return wholesaleQuote(low)+(price-low)*(wholesaleQuote(low+1)-wholesaleQuote(low))
}
// Calculate in centavos and tenths of a percent, within the selling price limit.
// Highest allowed selling price for product i at the current base markup.
const basePrice=i=>Math.floor(cents(market(i))*(1000+Math.round(state.markup*10))/1000)/100
// True when the selling price exceeds basePrice(i).
const overpriced=i=>state.price[i]>basePrice(i)
// Red when overpriced, otherwise the supplied default colour (ink).
const priceColor=(i,normal=ink)=>overpriced(i)?'#ce1f22':normal
// Human-readable markup percent (vs market price) plus an Overpriced note.
function markupLabel(i,price=state.price[i]){
 const percent=Math.round((price-market(i))*1000/market(i))/10
 return `${percent>0?'+':''}${percent}%${price>basePrice(i)?' · Overpriced':''}`
}
// Prices can be edited only while the shop is closed or the mesh is closed.
const canEditPrices=()=>!state.open||meshClosed()
// Builds one price-editor row (info, weekly trend, selling-price field and +/- buttons) for the panel.
function priceRow(i){
 const delta=state.lastMarket?market(i)-state.lastMarket[i]:0
 const trend=delta?` <span class="trend" title="Last week: ${pesos(state.lastMarket[i])}">${delta>0?'↑':'↓'}${pesos(Math.abs(delta))}</span>`:''
 const warning=overpriced(i)?'overpriced':''
 const info=`${goods[i][0]}<small>Market ${pesos(market(i))}${trend} · Cost ${pesos(cost(i))}</small>
 <small class="rate ${warning}">${markupLabel(i)}</small>`
  const editable=canEditPrices()
  const field=`<label class="priceEntry ${warning}">₱<input data-price="${i}" aria-label="${goods[i][0]} selling price" inputmode="decimal" value="${state.price[i].toFixed(2)}" ${editable?'':'readonly'}></label>`
  if(!editable)return row(info,field)
 return row(info,button('Set '+pesos(basePrice(i)),'base'+i,'basePrice')+
  button('−','less'+i)+field+button('+','more'+i))
}
// Parses a price input draft to a number (up to 2 decimals) or NaN when invalid.
// The dialog owns unsaved values. Clock ticks and autosaves only see state.price.
function draftPrice(input){
 const text=input.value.trim().replace(',','.')
 return /^(?:\d{1,3}(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)?Number(text):NaN
}
// Validates visible price inputs against cost and basePrice limits, updates rows/buttons/status and returns the draft map or null when invalid.
function refreshPriceDraft(){
 const draft=new Map()
 let changed=false,allAtBase=true,firstError=''
 for(const input of panel.querySelectorAll('[data-price]')){
  const i=Number(input.dataset.price),price=draftPrice(input)
  const line=input.closest('.row'),limit=basePrice(i)
  const tooHigh=price>limit
  // A market increase must not force a change to a previously saved low price.
  const invalid=!Number.isFinite(price)||tooHigh||(price!==state.price[i]&&price<cost(i))
  if(invalid&&!firstError)firstError=`${goods[i][0]}: ${tooHigh?'overpriced. ':''}Enter ${pesos(cost(i))}–${pesos(limit)}.`
  const rate=line.querySelector('.rate')
  rate.textContent=invalid&&!tooHigh?`Enter ${pesos(cost(i))}–${pesos(limit)}`:markupLabel(i,price)
  rate.classList.toggle('overpriced',invalid)
  input.parentElement.classList.toggle('overpriced',invalid)
  input.setAttribute('aria-invalid',String(invalid))
  line.querySelector('.basePrice').disabled=price===limit
  line.querySelector(`[data-act="less${i}"]`).disabled=price<=cost(i)
  line.querySelector(`[data-act="more${i}"]`).disabled=price>=limit
  if(price!==state.price[i])changed=true
  if(price!==limit)allAtBase=false
  draft.set(i,price)
 }
 panel.querySelector('[data-act="setAllPrices"]').disabled=allAtBase
 panel.querySelector('.savePrices').disabled=!changed||!!firstError
 const status=panel.querySelector('.priceStatus')
 status.classList.toggle('overpriced',!!firstError)
 status.textContent=firstError?`Cannot save. ${firstError}`:changed?'Unsaved changes':''
 return firstError?null:draft
}
// Handles savePrices/setAllPrices/baseN/lessN/moreN from the price editor; only savePrices writes to state.price.
function priceAction(action,id){
  if(!canEditPrices()||!zoom.open||tool!=='prices'||!panel.querySelector('.savePrices'))return
 if(action==='savePrices'){
  const draft=refreshPriceDraft()
  const ids=stockedProducts()
  if(!draft||!ids.length||!ids.every(i=>draft.has(i)))return
  for(const i of ids)state.price[i]=draft.get(i)
  render()
  openTool('prices')
  panel.querySelector('.priceStatus').textContent='Prices saved.'
  return
 }
 for(const input of panel.querySelectorAll('[data-price]')){
  const i=Number(input.dataset.price)
  if(!state.stock[i]||(action!=='setAllPrices'&&id!==i))continue
  let price=basePrice(i)
  if(action.startsWith('less')||action.startsWith('more')){
   const value=draftPrice(input)
   const current=Number.isFinite(value)?value:state.price[i]
   price=Math.min(basePrice(i),Math.max(cost(i),rounded(current+(action.startsWith('less')?-.5:.5))))
  }
  input.value=price.toFixed(2)
 }
 refreshPriceDraft()
}
panel.addEventListener('input',e=>{
  if(!canEditPrices()||!e.target.matches('[data-price]'))return
 playKeySound()
 refreshPriceDraft()
})
panel.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-price]'))e.target.blur()})
// Display name of product i, prefixed with "Cold " for the current cold order.
const saleName=i=>(state.coldOrder===i?'Cold ':'')+goods[i][0]
// Selling price per unit for product i, adding a 2 peso cold surcharge for the cold order.
const salePrice=i=>rounded(state.price[i]+(state.coldOrder===i?2:0))
// Total due for the current tray in pesos.
const total=()=>state.tray.reduce((a,i)=>a+cents(salePrice(i)),0)/100
// True when the tray exactly matches the customer's order quantities.
const matches=()=>state.order.length&&state.order.every(([i,n])=>state.tray.filter(v=>v===i).length===n)&&state.tray.length===state.order.reduce((a,b)=>a+b[1],0)
let timer,expr='',coins=state.pendingChange||[],tool='',origin,arriving=false,drawerOpen=true
