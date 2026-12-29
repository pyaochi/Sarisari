// Store management tools: daily summary, inventory logbook, prices, wholesale
// ordering, delivery unpacking, refill checklist and fridge mesh popover.
// Defines summaryRows, closingSummary, openTool, showWholesale, placeOrder and
// showMesh. Loaded late (after core, phone and shop helpers); called from
// actions, clock-market, drag and render. Save fields read or written include
// state.stock, displayed, layout, price, stockedIds, restockIds, delivery,
// deliveryDay, extra, weaponStock, bags and plastic.
function summaryRows(days,daily=true){
 const signed=(amount,sign)=>(amount?sign:'')+pesos(amount)
 const fields=[
  ['Orders served',day=>day.sales],
  [days.length>1?'Sales':'Sales today',day=>pesos(day.revenue)],
  ['Stock, packaging & upgrades',day=>signed(day.spent,'−')]
 ]
 if(days.some(day=>day.powerPaid))fields.push(['Electricity paid',day=>signed(day.powerPaid||0,'−')])
 if(days.some(day=>day.wages))fields.push(['Staff wages',day=>signed(day.wages||0,'−')])
 if(acashEnabled()&&days.some(day=>day.acashFees))fields.push(['Acash earnings in sales',day=>pesos(day.acashFees||0)])
 if(daily)fields.push(['Extra change given',day=>signed(day.extraChange,'−')])
 if(days.some(day=>day.shortChange))fields.push(['Change or refund owed',day=>signed(day.shortChange,'+')])
 if(days.some(day=>day.cashStolen))fields.push(['Cash taken',day=>signed(day.cashStolen||0,'−')])
 if(days.some(day=>day.itemsStolen))fields.push(['Items stolen',day=>day.itemsStolen||0])
 fields.push(['Cash Box',day=>pesos(day.cash)])
 if(acashEnabled())fields.push(['Cash on Acash',day=>pesos(day.acash||0)],['Total cash',day=>pesos(totalCash(day))])
 return fields.map(([label,value])=>[label,...days.map(value)])
}
// Opens the end-of-day summary screen and pauses the clock until dismissed;
// re-syncs the shop front when the summary closes.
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
  '<p>Time continues after this summary, even while the store is closed.</p>'+
  (state.order.length||state.acashVisit?'<small>Skipping ahead sends the current customer home.</small>':'')+
  primary(`Continue Day ${state.day} now`,'back')+
  (overnight?button(`Resume Day ${state.day} at 8 AM`,'morning','newDay morning'):'')+
  button(`Start Day ${state.day+1} at 8 AM`,'tomorrow','newDay'))
 syncShopFront()
 zoom.addEventListener('close',()=>{syncShopFront();resetClockTimer()},{once:true})
}
// Main dispatcher for management tool panels (book, prices, phone, orders,
// calendar, clock, end, cash, reset, etc.); click actions call this by id.
function openTool(id,preview=false){
 const list=stockedProducts()
 const summary=summaryRows([state],false).map(([label,value])=>row(label,value)).join('')
 switch(id){
  case 'storage':drawerPage=0;storageOpen=true;render();break
 case 'book':{
   const supplies=row('Cellophane bags',`${state.bags} left`)+row('Tingi plastic',`${state.plastic} left · Up to 5 sweets per pouch`)+
    row('Cat food',`${state.catFood}/${catFoodLimit} · Under the money drawer`)
   const inventory=state.restockIds?restockChecklist():row('Product','Stock · Retail price')+
     list.map(i=>row(inventoryName(i),`${remainingUnits(i,state.stock[i])} left · ${retailPrice(i)}`)).join('')
   show(id,'Inventory logbook',supplies+inventory,preview);break
 }
 case 'prices':{
  if(!list.length)return
  const change=marketChange()
  const trend=state.lastMarket?`Market change: ${change>0?'+':''}${change}% since last week.`:'Starting markup: 20%.'
   const editable=canEditPrices()
   const controls=editable?button('Set all','setAllPrices','basePrice')+button('Save','savePrices','savePrices'):''
   const hint=editable?'Set all fills in the suggested prices. Save to apply changes. Closing without saving discards them.':'Close the mesh gate or the store to edit prices.'
   show(id,'Presyo',`<div class="markup">${row(`Base markup · ${state.markup}%`,controls)}
    <small>Week ${week()} · ${trend} Each Monday’s markup is drawn from ${weeklyMarkups.join('%, ')}%.</small>
    <small>${hint}</small><small role="status" class="priceStatus"></small></div>`+list.map(priceRow).join(''),preview)
   if(editable)refreshPriceDraft()
   break
 }
   case 'phone':phoneHome(preview);break
   case 'orders':showWholesale();break
   case 'orderPackaging':showWholesale(goods.length);break
   case 'orderIce':showWholesale(iceId);break
   case 'upgrades':showUpgrades();break
   case 'musicSettings':openPreferences('Settings');break
   case 'restartGame':confirmRestart();break
  case 'clock':
   show(id,'Store clock',`<div class="center"><svg width="210" height="210" viewBox="-57 -57 114 114" stroke="${ink}" stroke-linecap="round">${clock()}</svg></div><div class="big liveTime">${timeText()}</div><p>One second is one game minute, even when closed. At 11:30 PM the clock turns red. Daily sales reset at midnight, and you can stay open all night.</p>`+primary('View calendar','calendar'))
   syncClocks(panel)
   break
 case 'calendar':{
  const {year,month,date,length}=shopDate()
  const tip=weather()==='Bagyo'?'Bagyo today. Expect fewer customers.':weather()==='Summer'?'Cold drinks, ice and ice candy are in demand.':''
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
   const note=pouches(items)?` Tingi plastic: ${pouches(items)} (5 sweets per pouch).`:''
   const summary=`<p>${count} ${count===1?'item':'items'} · ${needsBag(items)?'Cellophane bag needed':'No bag needed'}.${note}</p>`
   show(id,'Customer order',state.order.map(([i,n])=>row(saleName(i)+' · '+pesos(salePrice(i))+' each',state.tray.filter(k=>k===i).length+' / '+n)).join('')+summary+primary('Back to store','back')+(state.tray.length?primary('Clear table','clear'):'')+primary('Next customer','skip'));break
  }
 }
}
const cart=new Map()
// True when a product has fewer than 5 units left and should be restocked.
const needsRefill=i=>state.stock[i]<5
// Builds the refill basket from checked restockIds that can currently be ordered.
function refillBasket(){
 return new Map(state.restockIds.filter(i=>canOrder(i)&&needsRefill(i)).map(i=>[i,1]))
}
// Formats a product label with its live stock or display placement info.
const inventoryName=i=>`${goods[i][0]}<small>${inCooler(i)?`${remainingUnits(i,state.stock[i])} in ${isCold(i)?'freezer':'fridge · cold +₱2'}`:`${remainingUnits(i)}/${displayLimit} displayed · ${inDrawer(i)} stored`}</small>`
// Renders a product's retail price, flagging overpriced items.
const retailPrice=i=>`<strong class="${overpriced(i)?'overpriced':''}">${pesos(state.price[i])}</strong>`
// Builds the restock checklist HTML grouped into stocked and low-stock products.
function restockChecklist(){
 const ids=goods.map((_,i)=>i).filter(canOrder)
 const {offers}=wholesale()
 const entry=i=>`<label class="refillItem">
  <input type="checkbox" data-refill="${i}" ${state.restockIds.includes(i)?'checked':''}>
  <span>${inventoryName(i)}<small>${remainingUnits(i,state.stock[i])} left · ${offers[i].batch} for ${pesos(offers[i].price)}</small></span>
  <span class="refillPrice"><b>${!needsRefill(i)?'Stocked':state.stock[i]?'Low':state.stockedIds.includes(i)?'Sold out':'New'}</b><small>Retail ${state.stockedIds.includes(i)?retailPrice(i):pesos(cost(i))}</small></span></label>`
 const low=ids.filter(needsRefill),stocked=ids.filter(i=>!needsRefill(i))
 low.sort((a,b)=>Number(state.restockIds.includes(b))-Number(state.restockIds.includes(a)))
 return `<h3>Restock checklist</h3>
   <small>Order refills buys one pack of 5 for each checked product with fewer than 5 left, including stored stock.</small>
   <div class="refillTotal">${primary('Order refills','orderRefills')}<small role="status"></small></div>
   ${stocked.length?`<details open><summary>Stocked products (${stocked.length})</summary>${stocked.map(entry).join('')}</details>`:''}
   ${low.length?`<h3>Below 5 in stock (${low.length})</h3>${low.map(entry).join('')}`:'<p>All products stocked.</p>'}`
}
// Updates the refill order button's total, disabled state and wallet hint.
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
// Prices a wholesale basket (default cart) into line items and a total cost.
function wholesale(basket=cart){
 const offers=[
  ...goods.map(([name],i)=>({kind:'product',i,name,left:state.stock[i],batch:5,price:cost(i)*5})),
  {kind:'bags',name:'Cellophane bags',left:state.bags,batch:10,price:5},
  {kind:'plastic',name:'Tingi plastic',left:state.plastic,batch:plasticBatch,price:plasticPrice},
  ...weaponIds.map(i=>({kind:'weapon',i,name:weaponNames[i],left:state.weaponStock[i],batch:5,price:25})),
  {kind:'catFood',name:'Cat food',left:state.catFood,batch:1,price:10}
 ]
 const lines=[...basket].map(([key,count])=>{
  const {kind,i,batch,price}=offers[key]
  return {kind,i,qty:batch*count,amount:rounded(price*count)}
 })
 return {offers,lines,sum:lines.reduce((n,line)=>n+cents(line.amount),0)/100}
}
// Renders the wholesale ordering screen in the phone dock and optionally scrolls
// to a starting item; does nothing outside order hours.
function showWholesale(firstItem){
 if(!ordersOpen())return phoneHome()
 const scroll=panel.querySelector('.appContent')?.scrollTop||0
 const expanded=new Set(zoom.open?[...panel.querySelectorAll('details[open]')].map(el=>el.dataset.category):[])
 const category=categories.findIndex(c=>c.ids.includes(firstItem))
 if(category>=0)expanded.add(String(category))
 const {offers}=wholesale()
 const rows=offers.map(({name,left,batch,price,i},key)=>{
  const qty=(cart.get(key)||0)*batch
  const info=key===catFoodId?`${left}/${catFoodLimit} stored · Feed once a day to catch cockroaches`:isCold(i)?left+' in fridge':!state.stockedIds.includes(i)?'New product':left+' left'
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
  const target=group.querySelector(`[data-order="${firstItem}"]`)?.closest('.row')||group
  target.scrollIntoView({block:'start'})
 }
 else content.scrollTop=expanded.size?scroll:0
}
// Updates cart quantity inputs, per-category selection counts, total and order
// button state without replacing focused inputs.
function refreshCart(){
 const {offers,sum}=wholesale()
 const invalid=panel.querySelector('[data-order][aria-invalid="true"]')
 for(const input of panel.querySelectorAll('[data-order]')){
  const key=Number(input.dataset.order)
  input.previousElementSibling.disabled=!cart.has(key)
  input.nextElementSibling.disabled=rounded(sum+offers[key].price)>state.cash||
   key===catFoodId&&state.catFood+(cart.get(key)||0)>=catFoodLimit
 }
 for(const group of panel.querySelectorAll('.category:not(.locked)')){
  const ids=categories[group.dataset.category].ids
  const available=ids.filter(canOrder)
  const selected=available.filter(i=>cart.has(i)).length
   const count=selected?`${selected} selected`:`${available.length} ${available.length===1?'product':'products'}`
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
// Validates one basket quantity input (must be a batch multiple), updates the
// cart, and refreshes totals; invalid values set a validation message.
function editOrder(input){
 const key=Number(input.dataset.order)
 if(!canOrder(key))return
 const {offers}=wholesale()
 const {name,batch}=offers[key]
 const qty=Number(input.value)
 const overLimit=key===catFoodId&&qty+state.catFood>catFoodLimit
 const valid=!overLimit&&/^\d*$/.test(input.value)&&Number.isSafeInteger(qty)&&qty%batch===0
 input.setCustomValidity(valid?'':overLimit?`Cat food: space for ${catFoodLimit-state.catFood} more.`:`${name}: use multiples of ${batch}.`)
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
// Purchases a wholesale basket (default cart), stores it as state.delivery for
// the current day, closes the phone and animates the shop delivery.
function placeOrder(basket=cart){
 if(state.delivery)return
 if(!ordersOpen())return phoneHome()
 if(panel.querySelector('[data-order][aria-invalid="true"]'))return
 if(basket.has(catFoodId)){
  const qty=basket.get(catFoodId)
  if(!Number.isInteger(qty)||qty<1||state.catFood+qty>catFoodLimit)return message('Only 3 cans of cat food fit in the drawer.')
 }
 const {lines,sum}=wholesale(basket)
 if(!lines.length||[...basket.keys()].some(i=>!canOrder(i))||!purchase(sum))return
 state.delivery=lines
 state.deliveryDay=state.day
 basket.clear()
 zoom.close()
 render()
  shop.querySelector('.delivery').classList.add('arriving')
}
// Handles one delivery action: places the first parcel item in the fridge,
// shelf, drawer or supplies, then advances to the next parcel.
function unpack(a){
 const {kind,qty,i,amount}=state.delivery[0]
 if(a==='nextParcel'){
  state.delivery.push(state.delivery.shift())
  render();return
 }
 if(kind==='product'){
  if(inCooler(i)){
   if(a!=='fridge')return message(`Place ${goods[i][0]} in the refrigerator below the stock drawer.`)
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
  if(!state.stockedIds.includes(i)){
   // Use the paid invoice even if the weekly market changed during delivery.
   state.price[i]=amount==null?cost(i):rounded(amount/qty)
   state.stockedIds.push(i)
  }
  state.stock[i]+=qty
  if(!starterProduct(i)&&!state.extra.includes(i))state.extra.push(i)
 }else if(kind==='catFood'){
  if(a!=='supplies')return message('Place cat food under the money drawer on the right.')
  state.catFood+=qty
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
// Moves a stored product from storage back to a shelf slot, validates the slot,
// and refreshes the room and shop layers.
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
// Shows or hides the fridge mesh popover and updates side tab aria states.
function showMesh(side,pin=false){
 clearTimeout(meshTimer)
 if(side==='Fridge'&&(storageOpen||state.delivery||state.acashVisit||state.payment||state.cashOffer||state.qrOffer||state.handover||state.feedback||state.haunt||state.threat?.kind==='holdaper'))side=null
 if(pin)pinnedMesh=side
 for(const el of shop.querySelectorAll('.meshSide')){
  const open=el.dataset.side===side
  const panel=el.querySelector('.meshPanel')
  if(open)updateLayer(panel,fridgePanel())
  else if(panel.firstChild)updateLayer(panel,'')
  el.classList.toggle('expanded',open)
  const tab=el.querySelector('[data-id^="mesh"]')
  tab.setAttribute('aria-expanded',open)
  tab.setAttribute('aria-pressed',el.dataset.side===pinnedMesh)
 }
}
// Delays collapsing the fridge mesh popover on pointer-out so it can be entered.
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
