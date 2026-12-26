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
const dayName=(day=state.day)=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][(day-1)%7]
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
 if(state.stock.some(Boolean))message(`Week ${week()} · Base markup: ${state.markup}%. Check Presyo.`)
}
function startNextDay(minute){
 closePowerDay()
 if(!state.haunt&&!state.threat)resetHauntScene()
 delete state.hauntDoneDay
 // An overnight shift needs the closing figures before today's counters reset.
 if(minute===0){
  const {day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen}=state
  state.previousDay={day,sales,revenue,spent,extraChange,shortChange,cash,cashStolen,itemsStolen,powerPaid:state.powerPaid,acash:state.acash,acashFees:state.acashFees}
 }else delete state.previousDay
 state.day++
 rollWeather()
 state.minute=minute
 state.salesCredit=Math.min(levelSales(),nextLevelGoal()?.sales??0)
 state.sales=state.revenue=state.spent=state.extraChange=0
 state.cashStolen=state.itemsStolen=0
 state.powerPaid=0
 state.acashFees=0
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
 if(rolledOver&&!state.haunt&&!state.threat)updateLayer(shop.querySelector('#customerScene'),windowScene())
 refreshStreetTime()
 syncHaunts()
 neighborhoodLife.sync()
 syncClocks(shop)
 if(zoom.open)syncClocks(panel)
 const receipt=dock.querySelector('.registerTime')
 if(receipt)receipt.textContent=`Day ${state.day} · ${timeText()}`
 if(visitor!==(state.haunt||state.threat))return render()
 if(state.threat)return tickThreat(count)
 if(state.feedback<0)tickChangeCase(count)
 if(payingOut()&&payoutDue())tickChangeCase(count,state.acashVisit)
 if(acceptedAcashOrder())tickAcashOrder(count)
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
 if(document.hidden||gameView.inert||shopIntro.open||gameView.classList.contains('streetPreview')||zoom.open&&tool==='end')return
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
 if(!state.stock[i])return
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
