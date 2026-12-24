const shop=document.querySelector('#shop'),zoom=document.querySelector('#zoom'),panel=document.querySelector('section'),toast=document.querySelector('#toast')
const dock=document.querySelector('#counterTools')
const saveKey='sari-shop-1'
const starterProduct=i=>i<17||i===iceId
const fresh=()=>({
 open:false,meshUpgrades:0,day:1,sales:0,revenue:0,salesCredit:0,spent:0,extraChange:0,shortChange:0,
 cash:500,bags:0,plastic:0,payment:0,handover:0,markup:20,
 look:Math.floor(Math.random()*10000),returner:Math.random()<.5,
 stock:goods.map(()=>0),displayed:goods.map(()=>0),layout:shelfPlaces.map(()=>null),
 price:goods.map(a=>a[1]),marketPrices:goods.map(a=>a[1]),
 order:[],customer:0,tray:[],extra:[],served:0
})
let state=JSON.parse(localStorage.getItem(saveKey))||fresh()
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
if(state.extraChange===undefined){
 const difference=state.feedback||0
 state.revenue+=difference
 state.extraChange=Math.max(0,difference)
 state.shortChange=Math.max(0,-difference)
}
// A pending excess from an older save was already counted as kept.
if(state.feedback>0&&state.returner===undefined)state.returner=false
state.returner??=Math.random()<.5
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
const minutes=()=>480+state.sales*30
const isClosed=()=>minutes()>=20*60
const timeText=()=>`${Math.floor(minutes()/60)%12||12}:${minutes()%60?'30':'00'} ${minutes()<720?'AM':'PM'}`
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
const pick=n=>Math.floor(Math.random()*n)
let timer,keepTimer,expr='',coins=[],tool='',origin,arriving=false,drawerOpen=true
const keepWarningMs=3000
const changeTotal=()=>coins.reduce((sum,value)=>sum+cents(value),0)/100
// Offered cash stays in the customer's hands until it reaches the cabinet.
function beginPayment(bagged=false){
 if(state.cashOffer||state.payment||state.feedback||state.handover||!matches())return
 if(needsBag(state.tray)&&!bagged)return
 state.cashOffer=[5,10,20,50,100,200,500,1000].find(v=>v>=total())
 coins=[]
}
function collectCash(){
 if(!state.cashOffer||state.payment||!matches())return
 clearTimeout(timer)
 toast.className=''
 state.payment=state.cashOffer
 delete state.cashOffer
 // The existing sale path records the net cash and stock once, after change.
 if(!state.hasRegister&&state.payment===total())return action('sell')
 render()
 openTool('pay')
}
function message(text){
 toast.textContent=text;toast.className='show';clearTimeout(timer);timer=setTimeout(()=>toast.className='',2700)
}
function next(){
 expr=''
 arriving=true
 state.tray=[]
 state.customer=(state.customer+1+pick(4))%5
 state.look=Math.floor(Math.random()*10000)
 state.returner=pick(2)===0
 const available=state.displayed.flatMap((qty,i)=>qty>0?[i]:[])
 state.order=[]
 // Until the player buys cellophane bags, customers can take up to two items.
 const count=Math.min(available.length,1+pick(state.bags?3:2))
 for(let j=0;j<count;j++){
  // Customers are more likely to choose items near market value.
  let weighted=available.flatMap(i=>Array(Math.round(Math.max(1,Math.min(6,4+market(i)-state.price[i])))).fill(i))
  let i=weighted[pick(weighted.length)]
  const qty=!state.bags&&count===2&&!sweetCategory.has(i)?1:1+pick(2)
  state.order.push([i,Math.min(state.displayed[i],qty)])
  available.splice(available.indexOf(i),1)
 }
 // A mixed sweets order can include more varieties within the same packing slot.
 if(state.order.some(([i])=>sweetCategory.has(i))){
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
function resize(){
 if(!shop.clientWidth||!shop.clientHeight)return
 const ratio=shop.clientWidth/shop.clientHeight
 const tall=ratio<.96
 const width=tall?1020:1440,fullWidth=width+(!tall&&displayExpansions()?140:0)
 const height=tall?1800:1075
 const w=Math.max(fullWidth,height*ratio),h=Math.max(height,fullWidth/ratio)
 const x=(width-w)/2,y=tall?0:-70-(h-height)/2
 shop.setAttribute('viewBox',`${x} ${y} ${w} ${h}`)
 const frame=shop.querySelector('#shopFrame')
 const edge=(w-width)/2
 frame.innerHTML=edge>0?many(2,j=>g(j?width+edge:x,y,gardenEdge(edge,h),j?'scale(-1 1)':'')):''
 // Reposition the same live controls on rotation, including any sale in progress.
 const set=(selector,transform)=>shop.querySelectorAll(selector).forEach(el=>el.setAttribute('transform',transform))
 shop.classList.toggle('portrait',tall)
 for(const view of shop.querySelectorAll('.meshView')){
  view.setAttribute('href',tall?'#shelfSky':'#neighborhood')
 }
 if(!tall){
  set('#street,#leftShelf,#rightShelf,.meshSide,.meshHandle,#shopCounter,#deskTools,#deskTools [data-id="calc"],#deskTools [data-id="phone"],#tray,#correctionDrawer','')
  set('#statusBoard',`translate(14 ${Math.max(-170,y+8)})`)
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
 set('#statusBoard',`translate(33 ${(header-103)/2}) scale(1.59)`)
 const rack=`translate(0 ${header}) scale(1 ${shelf/540})`
 set('#portraitRack,#leftShelf,[data-side="Left"]',rack)
 set('#rightShelf,[data-side="Right"]',rack+' translate(-420 0)')
 // On phones the extra displays open from the gap between the two shelf banks.
 set('[data-side="Left"] .meshHandle','translate(510 0)')
 set('[data-side="Right"] .meshHandle','translate(-510 0)')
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
shop.addEventListener('animationend',event=>{
 if(event.animationName==='walkIn'||event.animationName==='walkOut')event.target.remove()
})
let atCounter=null,atCounterLook=0
function walker(id,direction,look=0){
 const figure=direction==='walkOut'?
  `<g class="turnFromCounter">${customer(id,true,false,'',look)}</g><g class="faceStreet">${customer(id,true,true,'',look)}</g>`:
  customer(id,true,false,'',look)
 return `<g class="${direction}"><g class="footsteps">${figure}</g></g>`
}
function customerBubble(kind,body){
 return `<g class="greeting" data-speech="${kind}">${body}</g>`
}
function handoverScene(){
 return `<g id="customerDrop" role="group" aria-label="Customer waiting for items">`+
  `<rect x="500" y="120" width="560" height="425" fill="none" stroke="none" pointer-events="none"/>`+
  customer(state.customer,false,false,'',state.look)+
  customerBubble('thanks',handoverSpeech())+'</g>'
}
function windowScene(){
 if(state.delivery)return deliveryScene()
 const previous=atCounter,previousLook=atCounterLook
 const waiting=state.feedback||state.handover||(state.open&&!isClosed()&&state.order.length)
 atCounter=waiting?state.customer:null
 atCounterLook=waiting?state.look:0
 const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches
 const leave=moving&&previous!==null&&(previous!==atCounter||arriving)
 const enter=moving&&waiting&&!state.feedback&&(previous===null||arriving||previous!==atCounter)
 const scene=state.feedback?changeFeedback():state.handover?handoverScene():isClosed()?closingSign():!state.open?'':state.order.length?
    customer(state.customer,false,false,'',state.look)+(state.cashOffer?customerBubble('payment',paymentSpeech()):state.payment?'':hit('tray','View customer order',customerBubble('order',speech()))):
  storedItems().length?hit('storage','Open stock drawer',g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Empty shelves',32,'pack')+txt(0,29,'Open the stock drawer ›',22))):
  g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Sold out!',32,'pack')+txt(0,29,'Use the phone to restock.',22))
 if(!leave&&!enter)return scene
 return `<clipPath id="opening"><rect x="489" y="160" width="518" height="351"/></clipPath>
 <g class="passers" clip-path="url(#opening)" pointer-events="none" style="--wait:${leave?'.55s':'0s'}">
 ${leave?walker(previous,'walkOut',previousLook):''}${enter?walker(state.customer,'walkIn',state.look):''}</g>
 <g class="settle" style="--start:${enter?(leave?'1.55s':'1s'):'.95s'}">${scene}</g>`
}
function closeAfterDeparture(){
 zoom.close()
 render()
 const exit=shop.querySelector('.walkOut')
 const summary=()=>{if(isClosed()&&!zoom.open)openTool('end')}
 if(exit)exit.addEventListener('animationend',event=>{
  if(event.target===exit)summary()
 })
 else summary()
}
function render(){
 hideDock()
 syncLayout()
 updateLevel()
 clearTimeout(keepTimer)
 const customerView=windowScene()
 const cat=shopCat()
 localStorage.setItem(saveKey,JSON.stringify(state))
 shop.innerHTML=defs+gardenDefs+
  `<g id="street">`+background()+cottageSign()+customerView+
  cat+
  hit('clock','Clock',g(428,275,clock()))+hit('calendar','Calendar',g(428,449,calendar()))+'</g>'+
   shelfWall()+`<g id="shopCounter">`+counter()+gardenTrim()+(storageOpen?openStockDrawer():'')+
  (state.delivery?.[0].kind==='product'&&state.delivery[0].i!==iceId?hit('storeParcel','Store delivery in stock drawer',`<rect class="stockTarget" x="538" y="721" width="277" height="144" rx="16"/>`):'')+
  (state.delivery&&state.delivery[0].kind!=='product'?hit('supplies','Store packaging',`<rect class="stockTarget" x="45" y="710" width="434" height="95" rx="16"/>`):'')+
  '</g><g id="shopFrame" pointer-events="none"></g>'+shelves()+statusBoard()+
  '<rect x="0" y="-150" width="1440" height="2700" filter="url(#noise)" opacity=".075" pointer-events="none" style="mix-blend-mode:multiply"/>'
 resize()
 customerVoice.sync(shop.querySelector('[data-speech]'))
 showMesh(state.cashOffer||state.payment||state.handover||state.feedback||!displayExpansions()?null:pinnedMesh,true)
 arriving=false
 if(state.feedback>0&&!state.returner)keepTimer=setTimeout(()=>{
  if(state.feedback>0&&!state.returner)action('continue')
 },keepWarningMs)
}
function changeFeedback(){
 const excess=state.feedback>0,amount=pesos(Math.abs(state.feedback))
 if(excess&&state.returner){
  const bubble=g(882,198,r(-118,0,236,146,'#fffbe9',22,4)+
   p('M-116 96Q-119 114 -143 126Q-120 127 -101 115','#fffbe9')+
   txt(0,38,'Too much change!',26,'pack','#a6331e')+
   txt(0,70,`Heto po ang ${amount}.`,20)+
   hit('continue','Take back '+amount,r(-96,86,192,42,'#377558',14)+txt(0,114,'Take back '+amount,20,'round',paper)))
  return customer(state.customer,false,false,'',state.look)+customerBubble('return',bubble)
 }
 if(excess){
  const bubble=g(882,198,r(-118,0,236,166,'#ffe6bf',22,4)+
   p('M-116 82Q-119 100 -143 112Q-120 113 -101 101','#ffe6bf')+
   txt(0,38,'Too much change!',26,'pack','#a6331e')+
   txt(0,69,`You gave ${amount} extra.`,20)+
   r(-112,84,224,34,'#bd412c',10)+txt(0,107,"Warning: they keep it!",17,'round','#fff8e5')+
   txt(0,144,'They are walking away…',18,'round','#7b432d'))
  return customer(state.customer,false,false,'sneaky',state.look)+customerBubble('extra',bubble)
 }
 const note=['Kulang po!',`My change is`,`${amount} short.`]
 const bubble=g(882,198,r(-118,0,236,176,'#fffbe9',22,4)+
  p('M-116 95Q-119 113 -143 125Q-120 126 -101 114','#fffbe9')+
  txt(0,39,note[0],26,'pack','#a6331e')+note.slice(1).map((line,j)=>txt(0,76+j*26,line,21)).join('')+
  hit('continue','Skip correction',r(-91,120,182,42,'#975c39',14)+txt(0,148,'Skip correction',20,'round',paper)))
 return customer(state.customer,false,false,'angry',state.look)+customerBubble('short',bubble)
}
function button(text,action,cls='',disabled=false){
 return `<button data-act="${action}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`
}
const row=(a,b)=>`<div class="row"><span>${a}</span>${b}</div>`
const primary=(v,k)=>button(v,k,'primary')
function show(id,heading,body){
 hideDock()
 if(tool!==id||!zoom.open)panel.scrollTop=0
 tool=id
 zoom.className=id
 panel.innerHTML=`<h2>${heading}</h2>`+body
 if(!zoom.open){
  zoom.style.setProperty('--origin',origin||'center')
  zoom.showModal();zoom.scrollTop=0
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
 return `<div class="calculator"><div class="display" aria-live="polite">${expr||0}</div><div class="keys">${'789÷456×123−C0.+='.split('').map(k=>button(k,'key'+k)).join('')}</div></div>`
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
 if(state.hasRegister&&(state.payment||dock.querySelector('.drawer')))return
 hideTimer=setTimeout(()=>{
  if(!cashDrag&&!dock.matches(':hover')&&!dock.querySelector(':focus-visible'))hideDock()
 },320)
}
const toolHandle='[data-id="calc"],[data-id="cabinet"]'
shop.addEventListener('pointermove',event=>{
 const handle=event.target.closest(toolHandle)
 if(storageOpen||state.delivery||state.cashOffer||!handle||handle===hoverHandle||event.pointerType!=='mouse'||event.buttons||drag||zoom.open||isClosed()&&!state.feedback)return
 hoverHandle=handle
 clearTimeout(hideTimer)
 clearTimeout(revealTimer)
 revealTimer=setTimeout(()=>{
  if(handle.matches(':hover')&&!drag&&!zoom.open)showDock(state.feedback?'solo':'calc')
 },240)
})
shop.addEventListener('pointerout',event=>{
 const handle=event.target.closest(toolHandle)
 if(!handle||handle.contains(event.relatedTarget))return
 hoverHandle=null
 clearTimeout(revealTimer)
 if(!dock.inert)tuckAway()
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
 if(storageOpen){
  if(event.key==='Escape'&&!drag)action('storage')
  return
 }
 if(state.delivery||state.cashOffer||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||zoom.open||drag||cashDrag||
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
 if(!key||isClosed()&&!state.feedback)return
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
 if(!dock.inert&&!dock.contains(event.target)&&!event.target.closest(toolHandle)&&!cashDrag)hideDock()
})
function openTool(id){
 const list=goods.map((_,i)=>i).filter(i=>starterProduct(i)||state.extra.includes(i))
 const summary=row('Orders served',state.sales)+row('Sales today',pesos(state.revenue))+
   row('Stock, packaging & upgrades','−'+pesos(state.spent))+row('Extra change given','−'+pesos(state.extraChange))+
  (state.shortChange?row('Change still owed','+'+pesos(state.shortChange)):'')+row('Cash on hand',pesos(state.cash))
 switch(id){
  case 'storage':drawerPage=0;storageOpen=true;render();break
 case 'book':
   show(id,'Inventory logbook',row('Cellophane bags',`${state.bags} left`)+row('Tingi plastic',`${state.plastic} left · Shared pouch for candy, gum & ${goods[6][0]}`)+row('Product','Stock · Retail price')+list.filter(i=>state.stock[i]>0).map(i=>row(`${goods[i][0]}<small>${state.displayed[i]}/${displayLimit} displayed · ${inDrawer(i)} stored</small>`,`${state.stock[i]} left · <b class="${overpriced(i)?'overpriced':''}">${pesos(state.price[i])}</b>`)).join('')+primary('Order stock','orders'));break
 case 'prices':{
  const change=marketChange()
  const trend=state.lastMarket?`Market change: ${change>0?'+':''}${change}% since last week.`:'Starting markup: 20%.'
  show(id,'Presyo',`<div class="markup">${row('Base markup',`<strong>${state.markup}%</strong>`)}
   <small>Week ${week()} · ${trend} Each Monday, the markup adjusts from 20% by the weekly market change.</small>
   <small>Tap Set to use the suggested price or enter your own. Higher prices turn <strong class="overpriced">red</strong>.</small></div>`+list.map(priceRow).join(''));break
 }
   case 'phone':phoneHome();break
   case 'orders':showWholesale();break
   case 'orderPackaging':showWholesale(goods.length);break
   case 'orderIce':showWholesale(iceId);break
   case 'upgrades':showUpgrades();break
   case 'musicSettings':openPreferences('Settings');break
   case 'restartGame':confirmRestart();break
 case 'clock':
  show(id,'Store hours',`<div class="center"><svg width="210" height="210" viewBox="-57 -57 114 114" stroke="${ink}" stroke-linecap="round">${defs}${clock().replaceAll('url(#tin)','silver')}</svg></div><div class="big">${timeText()}</div><p>8 AM – 8 PM · Each sale takes 30 minutes.</p>`+primary('View calendar','calendar'));break
 case 'calendar':{
 let first=state.day-((state.day-1)%28)
  show(id,'Day '+state.day+' · '+dayName(),`<p>Week ${week()} · Next market update: Day ${week()*7+1}</p><div class="days">${'MTWTFSS'.split('').map(a=>`<b>${a}</b>`).join('')}${many(28,i=>`<span class="${first+i===state.day?'today':''}">${first+i}</span>`)}</div>`+summary+primary('Close for today','end'));break}
  case 'end':
    show(id,`Day ${state.day} summary`,summary+
     (state.newCategory?`<p class="unlockNotice">Level ${state.level} · ${state.newCategory} unlocked!</p>`:'')+
    (isClosed()?'<p>8:00 PM · Store closed</p>':
     `<p>Start a new day or continue today?</p>`+
     (state.order.length?'<p><small>Starting a new day sends the current customer home.</small></p>':'')+
     primary('Continue today','back'))+
    button(`Start day ${state.day+1} at 8 AM`,'tomorrow',isClosed()?'primary':'newDay'))
   break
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
function wholesale(){
 const offers=[
  ...goods.map(([name],i)=>({kind:'product',i,name,left:state.stock[i],batch:5,price:cost(i)*5})),
  {kind:'bags',name:'Cellophane bags',left:state.bags,batch:10,price:5},
  {kind:'plastic',name:'Tingi plastic',left:state.plastic,batch:plasticBatch,price:plasticPrice}
 ]
 const lines=[...cart].map(([key,count])=>{
  const {kind,i,batch,price}=offers[key]
  return {kind,i,qty:batch*count,amount:rounded(price*count)}
 })
 return {offers,lines,sum:lines.reduce((n,line)=>n+cents(line.amount),0)/100}
}
function showWholesale(firstItem){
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
function placeOrder(){
 if(panel.querySelector('[data-order][aria-invalid="true"]'))return
 const {lines,sum}=wholesale()
 if(!lines.length||[...cart.keys()].some(i=>!canOrder(i))||!purchase(sum))return
 state.delivery=lines
 cart.clear()
 zoom.close()
 render()
 shop.querySelector('.delivery').classList.add('arriving')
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
 }else{
  if(a!=='supplies')return message('Place the packaging with the bags below the counter.')
  state[kind]+=qty
 }
 state.delivery.shift()
 if(state.delivery.length){render();return}
 delete state.delivery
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
 if(state.cashOffer)return message(state.hasRegister?'Drag the customer’s cash to the register.':'Drag the customer’s cash into the cash cabinet.')
  if(a==='meshLeft'||a==='meshRight'){
  if(!displayExpansions())return
  const side=a.slice(4)
  return showMesh(pinnedMesh===side?null:side,true)
 }
 if(a==='toggleShop'){
  if(state.delivery)return message('Finish unpacking the delivery first.')
  if(state.feedback||state.payment||state.handover)return message('Finish the current sale first.')
  if(isClosed())return openTool('end')
  storageOpen=false
  placing=null
  if(state.open){
   if(shop.querySelector('#openStock'))render()
   return openTool('end')
  }
  if(!state.displayed.some(qty=>qty>0)){
   if(storedItems().length)return openTool('storage')
   if(shop.querySelector('#openStock'))render()
   return openTool('orders')
  }
  state.open=true
  if(!state.order.length||state.order.some(([i,n])=>state.displayed[i]<n))next()
  render()
  return
 }
 if(state.delivery)return unpack(a)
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
   message('Salamat po! Change complete.')
  }else if(a!=='continue')return message(state.feedback<0?'Use the cash drawer to give the missing change.':state.returner?'Tap "Take back" to finish the sale.':'This customer is walking away with the extra change.')
  const extra=state.feedback>0?state.feedback:0,returned=extra>0&&state.returner
  if(returned)state.cash=rounded(state.cash+extra)
  const notice=returned?`Customer returned ${pesos(extra)}. Salamat po!`:extra?`Customer walked away with ${pesos(extra)} extra.`:''
  zoom.close()
  drawerOpen=false
  state.correction=[]
  delete state.receipt
  state.feedback=0
  if(isClosed()){
   closeAfterDeparture()
   if(notice)message(notice);else{clearTimeout(timer);toast.className=''}
   return
  }
  next();render()
  if(notice)message(notice);else{clearTimeout(timer);toast.className=''}
  return
 }
 if(isClosed()&&!state.feedback&&!state.handover&&!['tomorrow','reset','confirm','cash','clock','calendar','end'].includes(a))return openTool('end')
 if(!state.open&&(a.startsWith('buy')||['tray','bags','dropBag','skip'].includes(a)))return message('Tap Open above the store sign to welcome customers.')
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
   const paid=pesos(state.handover)
   zoom.close()
   state.handover=0
   state.tray=[];state.order=[];expr=''
   clearTimeout(timer);toast.className=''
   if(isClosed()){closeAfterDeparture();return}
   next();render()
   return message('Salamat po!  +'+paid)
  }
  if(a.startsWith('give'))return message('Drag the item to the customer.')
   if(a.startsWith('buy')||a.startsWith('remove')||['storage','phone','orders','orderPackaging','orderIce','upgrades','clear','skip','tomorrow','tray','bags','dropBag'].includes(a)){
   zoom.close()
   return message('Hand the items to the customer first.')
  }
 }
 const i=Number(a.match(/\d+$/)?.[0]||0)
 if(a==='expandDisplay')return showUpgrades('mesh')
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
  }else if(a.startsWith('base')||a.startsWith('less')||a.startsWith('more')){
   if(a.startsWith('base'))state.price[i]=basePrice(i)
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
  if(!state.hasRegister)document.querySelector('#readout').innerHTML=calcText()
  return
 }else if(a==='back')return zoom.close()
   else if(a==='tray'||a==='bags')return openTool('bags')
  else if(a==='dropBag'){
   if(!matches())return message('Complete the order before packing.')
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
   state.feedback=rounded(due-received)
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
   const extra=Math.max(0,state.feedback)
   if(extra&&!state.returner)state.extraChange=rounded(state.extraChange+extra)
   if(packed)state.plastic=Math.max(0,state.plastic-1)
   state.tray.forEach(i=>{state.stock[i]--;state.displayed[i]--})
   if(state.feedback){
    state.tray=[];state.order=[];expr=''
    clearTimeout(timer);toast.className=''
    zoom.close();render();return
   }
   // Exact payment: keep the paid items on the tray until they are handed over.
   state.handover=rounded(due)
   expr=''
   render()
   return message(`Paid ${pesos(due)}. Drag the items to the customer.`)
   }else if(a==='tomorrow'){
   state.day++
   state.open=false
   state.order=[]
   state.tray=[]
  state.salesCredit=Math.min(levelSales(),nextLevelGoal()?.sales??0)
  state.sales=state.revenue=state.spent=state.extraChange=state.shortChange=0
  if((state.day-1)%7===0)updateWeeklyMarket()
   expr=''
 }
 else if(a==='skip')next()
 else if(a==='clear')state.tray=[]
 else if(a==='confirm'){
  clearTimeout(timer)
  toast.className=''
  cart.clear()
  coins=[]
  expr=''
  atCounter=null
  arriving=false
  state=fresh()
 }
 else return openTool(a)
 beginPayment()
 zoom.close();render()
}
let drag=null,blockClick=false
document.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||event.button!==0)return
 blockClick=false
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
 if(state.payment||state.feedback)return
 if(state.handover){
  const unit=event.target.closest('#tray [data-id^="give"]')
  if(unit)drag={id:unit.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,give:unit}
  return
 }
 if(isClosed())return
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
function playDragSound({id,stored,parcel,give}){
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
 const tray=document.querySelector('#tray')
 if(!drag.ghost){
  if(Math.hypot(x-drag.x,y-drag.y)<6)return
  blockClick=true
  shop.setPointerCapture(event.pointerId)
  document.body.classList.add('dragging')
  if(drag.stored!=null&&!isSnack(drag.stored))shop.classList.add('lowerOnly')
  drag.ghost=document.createElementNS(shop.namespaceURI,'g')
  drag.ghost.id='carry'
  drag.ghost.innerHTML=drag.id==='customerCash'?tenderArt(state.cashOffer):drag.stored!=null?displayArt(drag.stored):drag.parcel?g(0,93,drag.parcel.innerHTML):drag.give?[...drag.give.children].filter(node=>node.localName!=='title').map(node=>node.outerHTML).join('')
   :drag.id.startsWith('repay')?changePiece(Number(drag.id.slice(5))):drag.id==='bags'?bagIcon():icon(Number(drag.id.slice(3)))
  shop.append(drag.ghost)
  playDragSound(drag)
  if(!drag.parcel&&!storageOpen&&drag.id!=='customerCash')tray.classList.add('ready')
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector('#stockDrawer').classList.add('ready')
 }
 const point=new DOMPoint(x,y).matrixTransform(shop.getScreenCTM().inverse())
 drag.ghost.setAttribute('transform',`translate(${point.x} ${point.y-15}) rotate(-7) scale(.8)`)
 if(drag.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.toggle('over',overCabinet(event))
 }else if(drag.parcel||drag.stored!=null){
  // Pointer capture sends moves to the shop even when the parcel crosses a tab.
  const edge=document.elementFromPoint(x,y)?.closest('.meshSide')
  const side=edge?.dataset.side||pinnedMesh
  if(shop.querySelector('.meshSide.expanded')?.dataset.side!==(side||undefined))showMesh(side)
  shop.querySelector('.stockTarget.over')?.classList.remove('over')
  deliveryTarget(event)?.querySelector('.stockTarget')?.classList.add('over')
 }else if(drag.give){
  tray.classList.remove('over')
  document.querySelector('#customerDrop')?.classList.toggle('over',overCustomer(event))
 }else{
  tray.classList.toggle('over',!storageOpen&&overTray(event))
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector(storageOpen?'#openStock':'#stockDrawer').classList.toggle('over',!!document.elementFromPoint(x,y)?.closest('#stockDrawer,#openStock'))
 }
})
function finishDrag(event){
 if(event.type==='lostpointercapture'&&event.target!==shop)return
 if(!drag||event.pointerId!==drag.pointer)return
 const current=drag
 drag=null
 if(!current.ghost)return
 current.ghost.remove()
 document.body.classList.remove('dragging')
 shop.classList.remove('lowerOnly')
 document.querySelector('#tray').classList.remove('ready','over')
 document.querySelector('#customerDrop')?.classList.remove('over')
 shop.querySelector('#stockDrawer').classList.remove('ready','over')
 shop.querySelector('#openStock')?.classList.remove('over')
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
 cashDrag.ghost.style.left=x+'px'
 cashDrag.ghost.style.top=y+'px'
 cashDrag.target.classList.toggle('cashOver',inCashTarget(event))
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
 if(event.target.dataset.act)return action(event.target.dataset.act)
 if(event.target.id==='close'||event.target===zoom)zoom.close()
}
function startShop(){
 document.querySelector('main').inert=false
 beginPayment()
 render()
 new ResizeObserver(resize).observe(shop)
 if(state.payment&&!state.feedback)openTool('pay')
}
