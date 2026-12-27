// Cash register (till) UI, keypad entry, receipt art and register sound effects.
// Defines registerLevel/registerCost, rungTotal, registerReady, registerChange,
// registerReadout, registerArt, registerPanel, enterProductCode, ringProduct and
// play* sound helpers. Loaded before counter.js and phone scripts; relies on
// globals from state, goods, icon/jar art, dock/shop elements and customerVoice.
// Register sounds are toggled via #registerSound and the localStorage key
// 'sari-register-sound'; pending key presses live in state.rung alongside
// state.payment and state.tray, saved through saveKey.
const registerLevel=6,registerCost=2500

// Keep each key press with the pending sale. Only the normal sale handler settles it.
const rungTotal=()=> (state.rung||[]).reduce((sum,i)=>sum+cents(salePrice(i)),0)/100
// True when every item on the tray has been entered at the register.
const registerReady=()=>!!state.payment&&state.rung?.length===state.tray.length
// Change due for the current payment, rounded to centavos.
const registerChange=()=>rounded(state.payment-total())
// Text shown on the till screen: payment prompt, change due, or running entry.
function registerReadout(){
 if(state.cashOffer)return 'BAYAD'
 if(registerReady())return pesos(registerChange())
 return pesos(state.payment?rungTotal():state.handover||0)
}

// Builds the SVG cash register illustration with its live digit display.
function registerArt(readout){
 const glow=state.cashOffer?'#ffe783':'#c4f6c6'
 return e(0,64,109,11,'#88412244',0)+
  r(-101,20,202,48,'#407267',12,4)+r(-95,36,190,26,'#8acbb0',7)+
  r(-33,43,66,10,'#ffcf71',5,2)+e(72,49,6,6,'#ffde95',2)+
  r(-86,-60,172,83,'#85c6a8',16,4)+
  r(-76,-40,50,10,'#3f594e',4,2)+
  p('M-70 -35V-74L-64 -70L-57 -74L-50 -70L-44 -74L-35 -70V-35Z',paper,2)+
  p('M-63 -60H-42M-63 -52H-49','none',2,'#b5976e')+
  r(-17,-50,93,43,'#224c45',8,3)+`<g class="tillDigits">${registerDigits(readout,glow)}</g>`+
  p('M-87 -16H87L103 23Q105 33 92 33H-92Q-105 33 -103 23Z','#b7e4bf',4)+
  r(-77,-11,80,39,'#436859',5,2)+
  many(3,j=>r(-72,-8+j*12,70,9,paper,3,1.5))+
  r(10,-11,67,39,'#436859',5,2)+
  many(12,j=>r(14+j%3*20,-9+Math.floor(j/3)*9,18,8,j===9?'#fa9375':j===11?'#ffcf64':paper,2,1.4))+
  flower(-70,48,.69)
}
// Formats a display string as SVG till digits fitted to the screen width.
function registerDigits(value,color='#c4f6c6'){
 return txt(30,-21,value,Math.min(24,134/value.length),'round',color)
}
// Draws the static register base under the till, adding the cash-drag target
// while a cash offer is active.
function registerBase(){
 return drawerFront(865,867,535,132)+r(865,721,535,145,'#376f60',15,4)+
  r(876,730,513,122,'#abe1c0',10,4)+r(886,743,493,98,'#79b899',8,2)+
  r(1009,775,241,43,'#326054',13)+r(1019,781,221,21,'#ffdd89',8)+
  many(2,j=>g(j?1315:951,792,flower(0,0,1.35)))+
  (state.cashOffer?`<g class="cashTarget"><rect x="867" y="721" width="531" height="141" rx="13" fill="#ffe36d22" stroke="#ffdf73" stroke-width="7" stroke-dasharray="15 9"/>`+
    g(1130,794,r(-130,-26,260,52,'#286252',13)+txt(0,9,'Cash register',26,'round',paper))+'</g>':'')
}
let productCode=''
// Formats a product's price-lookup (PLU) code as a three-digit string.
const plu=i=>String(i+1).padStart(3,'0')
// Number of units of product i still waiting to be rung up.
function registerRemaining(i){
 return state.tray.filter(v=>v===i).length-(state.rung||[]).filter(v=>v===i).length
}
// Prompt for the register code screen describing the next entry step.
function codeHint(){
 if(registerReady())return 'Sale ready'
 if(!state.payment)return 'Price lookup · Qty-code'
 const i=state.tray.find(v=>registerRemaining(v)>1)??state.tray.find(v=>registerRemaining(v)>0)
 return `Tap item or type ${registerRemaining(i)}-${plu(i)}`
}
// Renders the on-screen receipt listing entered items and the running total.
function registerReceipt(){
 const entered=state.payment?state.rung||[]:state.tray
 const lines=[...new Set(entered)].map(i=>{
  const n=entered.filter(v=>v===i).length
  return row(`${n}× ${saleName(i)}`,pesos(n*salePrice(i)))
 }).join('')
  return `<div class="printer"><div class="paperFeed"><div class="paperRoll"><strong style="overflow-wrap:anywhere">${storeNameText()}</strong>
  ${lines||'<small class="registerTime">Day '+state.day+' · '+timeText()+'</small>'}
  <div class="paperTotal">${row('Total',pesos(state.payment?rungTotal():total()))}</div></div></div></div>`
}
// Builds the product key buttons for the current tray, or the phone menu keys
// before payment starts.
function registerKeys(){
 if(!state.payment)return button('Calculator','solo')+button('Cash summary','cash')+button('Open drawer','openRegister')
 const entered=state.rung||[]
 return [...new Set(state.tray)].map(i=>{
  const count=entered.filter(v=>v===i).length,left=registerRemaining(i)
  const art=sweetItems.includes(i)?jar(i):icon(i)
  return button(`<svg aria-hidden="true" viewBox="-72 -88 144 176" stroke="${ink}" stroke-width="3" stroke-linejoin="round">${art}</svg>
   <span>${saleName(i)}<small>#${plu(i)} · ${pesos(salePrice(i))} each</small></span>
   <b>${left?left+'×':'✓ '+count}</b>`,'ring'+i,'productKey',!left)
 }).join('')
}
// Renders the full till panel markup: receipt, monitor, code screen, keypad and
// cash drawer when the sale is ready.
function registerPanel(){
 const ready=registerReady()
 const metrics=state.payment?
  row('Cash received',pesos(state.payment))+row('Total',pesos(rungTotal()))+
  `<div class="changeDue">${row('Change due',ready?pesos(registerChange()):'—')}</div>`:
  row('Cash Box',pesos(state.cash))+row('On the table',pesos(total()))
 const pad=['7','8','9','4','5','6','1','2','3','C','0','OK'].map(k=>button(k,'plu'+k,'',ready)).join('')
 return `<div class="tillHead">${registerReceipt()}
   <div class="monitor"><div class="tillScreen" aria-live="polite">${metrics}</div></div>
   <button data-act="hideRegister" aria-label="Close register">×</button></div>
  <div class="tillHousing">
   <div class="tillLabel"><span>✿ Sari-Sari</span><output id="codeScreen">${codeHint()}</output>
    <button data-act="plu-" aria-label="Quantity separator (-)" title="Quantity-code, e.g. 2-006" ${ready?'disabled':''}>−</button></div>
   <div class="tillKeys"><div class="productBank">${registerKeys()}</div>
    <div class="numberBank" role="group" aria-label="Product code keypad">${pad}</div></div>
  </div>${ready?cashDrawer(true,true):'<div class="closedTill" aria-hidden="true"></div>'}`
}
// Handles one keypad press for quantity-code entry (for example 2-006) and
// rings the product on OK; updates the code screen feedback in place.
function enterProductCode(key){
 const output=dock.querySelector('#codeScreen')
 if(!output||dock.inert||registerReady())return
 playKeySound()
 if(key==='OK'){
  const entry=/^(?:(\d{1,3})-)?(\d{1,3})$/.exec(productCode)
  productCode=''
  if(!entry)return output.textContent='Use code or qty-code'
  const qty=Number(entry[1]||1),i=Number(entry[2])-1
  if(!qty)return output.textContent='Quantity must be at least 1'
  if(!goods[i])output.textContent='Unknown code'
  else if(!state.payment)output.textContent=`${qty}× ${saleName(i)} · ${pesos(qty*salePrice(i))}`
  else if(!state.tray.includes(i))output.textContent='Not in this order'
  else if(!registerRemaining(i))output.textContent='Already entered'
  else if(qty>registerRemaining(i))output.textContent=`Only ${registerRemaining(i)} left for #${plu(i)}`
  else ringProduct(i,qty)
  return
 }
 if(key==='C')productCode=''
 else if(key==='Backspace')productCode=productCode.slice(0,-1)
 else if(key==='-'){
  if(!productCode||productCode.includes('-'))return output.textContent='Use quantity first · 2-006'
  productCode+='-'
 }else if(/^\d$/.test(key)&&!/\d{3}$/.test(productCode))productCode+=key
 if(!productCode)return output.textContent=codeHint()
 const [first,second]=productCode.split('-')
 const code=second??first,qty=second==null?1:Number(first)
 const item=code.length===3&&goods[Number(code)-1]
 output.textContent=item?`${productCode} · ${qty}× ${item[0]}`:productCode+'_'.repeat(3-code.length)
}
// Product buttons ring all remaining units. Keypad entries specify their own quantity.
function ringProduct(i,qty=registerRemaining(i)){
 if(!Number.isInteger(qty)||qty<1||qty>registerRemaining(i))return
 const entered=state.rung ??= []
 entered.push(...Array(qty).fill(i))
 productCode=''
 localStorage.setItem(saveKey,JSON.stringify(state))
 shop.querySelector('.tillDigits').innerHTML=registerDigits(registerReadout())
 layerContent.delete(shop.querySelector('#fixtures'))
 const body=dock.querySelector('.toolBody')
 body.innerHTML=registerPanel()
 const ready=registerReady()
 const slip=body.querySelector('.paperRoll')
 const feedTime=ready?960:380
 slip.style.animationDuration=feedTime+'ms'
 slip.classList.add(ready?'printingTotal':'printingLine')
 playPrinter(feedTime/1000)
 if(ready)openRegisterDrawer()
 else{
  const key=body.querySelector(`[data-act="ring${i}"]:enabled`)||body.querySelector('.productKey:enabled')
  key.focus({preventScroll:true})
 }
}
// Animates the register drawer; plays the drawer sound after the receipt prints
// when a payment is active.
function openRegisterDrawer(){
 const body=dock.querySelector('.toolBody')
 body.scrollTop=0
 const drawer=body.querySelector('.drawer')
 drawer.classList.add('opening')
 // The last receipt line feeds out just before the drawer slides forward.
 if(state.payment){
  const delay=540
  drawer.style.animationDelay=delay+'ms'
  clearTimeout(drawerTimer)
  drawerTimer=setTimeout(()=>{
   if(drawer.isConnected&&!dock.inert)playDrawerSound()
  },delay)
 }else playDrawerSound()
}

// Reuse the recordings so rapid inputs don't stack copies of a sound.
const effect=name=>new Audio(`assets/audio/shop/${name}.mp3`)
const printerSound=effect('receipt-printer')
const drawerSound=effect('cash-register-open')
const drawerCloseSound=effect('cash-register-close')
const billSound=effect('paper-flutter')
const coinSound=effect('single-coin')
const bagSound=effect('bag-rustle')
const plasticSound=effect('plastic-pickup')
const bottleSound=effect('bottle-clink')
const sweetsSound=effect('sweets-shake')
const canSound=effect('can-pickup')
// Let successive key releases finish during fast typing.
const keySounds=Array.from({length:3},()=>effect('key-press'))
let nextKeySound=0
drawerSound.volume=.46
drawerCloseSound.volume=.62
billSound.volume=.72
coinSound.volume=.42
bagSound.volume=.56
plasticSound.volume=.68
bottleSound.volume=.32
sweetsSound.volume=.43
canSound.volume=.4
let printerFrame,drawerTimer
const soundToggle=document.querySelector('#registerSound')
// Stops every register audio clip and customer voice; used when sound is
// toggled off or the tab becomes hidden.
function stopRegisterSounds(){
 customerVoice.stop()
 cancelAnimationFrame(printerFrame)
 clearTimeout(drawerTimer)
 printerSound.pause()
 drawerSound.pause()
 drawerCloseSound.pause()
 billSound.pause()
 coinSound.pause()
 bagSound.pause()
 plasticSound.pause()
 bottleSound.pause()
 sweetsSound.pause()
 canSound.pause()
 for(const sound of keySounds)sound.pause()
}
// Updates the sound toggle button and silences register audio when disabled.
function setRegisterSound(enabled){
 soundToggle.setAttribute('aria-pressed',String(enabled))
 soundToggle.textContent=enabled?'On':'Off'
 if(!enabled)stopRegisterSounds()
}
setRegisterSound(localStorage.getItem('sari-register-sound')!=='off')
soundToggle.onclick=()=>{
 const enabled=soundToggle.getAttribute('aria-pressed')!=='true'
 setRegisterSound(enabled)
 localStorage.setItem('sari-register-sound',enabled?'on':'off')
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopRegisterSounds()
})
// Plays the receipt printer sound for a given duration, fading it out at the
// end; does nothing when the tab is hidden or sound is off.
function playPrinter(duration){
 if(document.hidden||soundToggle.getAttribute('aria-pressed')!=='true')return
 cancelAnimationFrame(printerFrame)
 printerSound.currentTime=0
 printerSound.volume=.68
 printerSound.play().catch(()=>{})
 function fade(){
  if(printerSound.paused)return
  const remaining=duration-printerSound.currentTime
  if(remaining<=0)return printerSound.pause()
  printerSound.volume=.68*Math.min(1,remaining/.08)
  printerFrame=requestAnimationFrame(fade)
 }
 printerFrame=requestAnimationFrame(fade)
}
// Plays the cash drawer open or close sound, silencing the opposite clip first.
function playDrawerSound(closing=false){
 clearTimeout(drawerTimer)
 if(document.hidden||soundToggle.getAttribute('aria-pressed')!=='true')return
 const sound=closing?drawerCloseSound:drawerSound
 const previous=closing?drawerSound:drawerCloseSound
 previous.pause()
 sound.currentTime=0
 sound.play().catch(()=>{})
}

// Plays the bill or coin sound depending on the money value handled.
function playMoneySound(value){
 playPickupSound(value>=20?billSound:coinSound)
}
// Plays the pickup sound matching a product's category or shape.
function playProductSound(i){
 const shape=goods[i]?.[4]
 if(sweetCategory.has(i))return playPickupSound(sweetsSound)
 if(cannedGoods.has(i)||shape==='tin')return playPickupSound(canSound)
 const glass=isBottledDrink(i)||shape==='sauce'||shape==='spread'
 playPickupSound(glass?bottleSound:plasticSound)
}
// Plays one preloaded sound clip if the tab is visible and register sound is on.
function playPickupSound(sound){
 if(document.hidden||soundToggle.getAttribute('aria-pressed')!=='true')return
 sound.currentTime=0
 sound.play().catch(()=>{})
}
// Plays the next clip from a small rotating pool of key-press sounds.
function playKeySound(){
 if(document.hidden||soundToggle.getAttribute('aria-pressed')!=='true')return
 const sound=keySounds[nextKeySound]
 nextKeySound=(nextKeySound+1)%keySounds.length
 sound.volume=.42
 sound.currentTime=0
 sound.play().catch(()=>{})
}
