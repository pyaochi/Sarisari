function phoneScreen(title,body,footer='',preview=false){
 const home=title==='Home'
 const status=`<div class="phoneStatus"><span class="liveTime">${timeText()}</span><i></i>
  <svg width="55" height="15" viewBox="0 0 55 15" fill="currentColor" aria-hidden="true">
   ${many(4,j=>r(j*5,10-j*3,3,4+j*3,'currentColor',1,0))}
   <rect x="27" y="1" width="24" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/>
   ${r(30,4,17,7,'currentColor',1,0)+r(52,5,2,5,'currentColor',1,0)}
  </svg></div>`
 const header=home?'':`<div class="phoneHeader"><button data-act="phone" aria-label="Back to home">‹</button>${title}</div>`
 show('phone',title,`${status}${header}<div class="appContent">${body}</div>${footer}
  <button class="homeBar" data-act="${home?'back':'phone'}" aria-label="${home?'Put phone away':'Home'}"></button>`,preview)
 zoom.classList.toggle('phoneHome',home)
}
function appIcon(id){
 const art=id==='acash'?
  p('M-34 -16L20 -37Q28 -39 28 -29V-9Z','#ffe290',4)+
  r(-37,-20,72,52,'#fff3d3',10,4)+r(8,-6,33,24,'#78d6ee',7,4)+e(19,6,4,4,ink,0)+
  txt(-15,18,'₱',35,'round','#185c92'):id==='bills'?
  p('M-29 -37H29V37L19 30L10 37L0 30L-10 37L-19 30L-29 37Z','#fff8dc',4)+
  p('M-18 -24H17M-18 -13H-3','none',4)+
  p('M2 -14H19L10 1H23L-6 27L0 10H-14Z','#ffca49',3):id==='restartGame'?
  p('M-26 -15A31 31 0 1 1 -28 13','none',15)+
  p('M-26 -15A31 31 0 1 1 -28 13','none',8,paper)+
  p('M-40 -35L-38 -4L-7 -10Z',paper,4)+heart(2,1,.52,'#ed8070'):id==='musicSettings'?
  p('M-15 20V-22L28 -32V11M-14 -11L27 -21','none',7)+
  e(-25,21,13,10,'#ffe49c')+e(18,12,13,10,'#ffe49c'):id==='upgrades'?
  p('M-28 25V-3H-39L0 -39L39 -3H28V25Q0 36 -28 25Z','#fff2c2',3)+
  p('M0 -21L7 -8L22 -6L11 5L14 21L0 14L-14 21L-11 5L-22 -6L-7 -8Z','#ffb945',3):
  p('M-16 -12V-20Q-16 -43 0 -43Q16 -43 16 -20V-12','none',6)+
  p('M-30 -17H30L35 32Q0 40 -35 32Z','#ffe1a3',3)+flower(0,9,1.24)
 return `<svg viewBox="-54 -54 108 108" stroke="${ink}" stroke-linejoin="round" aria-hidden="true">${art}</svg>`
}
function phoneApp(id,label,badge){
 return `<button class="appIcon" data-act="${id}">${appIcon(id)}${badge?`<sup>${badge}</sup>`:''}${label}</button>`
}
function phoneHome(preview=false){
 const garden=`<svg class="phoneGarden" viewBox="0 0 360 148" preserveAspectRatio="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
  ${p('M0 69Q81 7 206 69Q293 14 360 45V148H0Z','#a4ca83',0)}
  ${g(180,73,p('M-57 8L-55 -49L-26 -31Q0 -39 26 -31L55 -49L57 8C67 58 -67 58 -57 8Z','#fff1cf')+
   p('M-52 -42L-52 -9L-25 -26ZM52 -42L52 -9L25 -26Z','#efaa67',0)+
   [-1,1].map(s=>e(21*s,3,5,7,ink,0)+e(21*s-1,1,2,2,'white',0)+e(35*s,14,9,5,'#ffac9d',0)).join('')+
   p('M-9 11Q-7 19 0 11Q7 19 9 11'))}
  ${p('M0 76Q90 55 173 105Q270 52 360 85V155H0Z','#77b38a',0)}
  ${many(8,j=>flower(11+j*48,91+j*23%37,.53+j%3*.2))}
 </svg>`
 phoneScreen('Home',`<div class="phoneWallpaper">
   <div class="phoneClock liveTime">${timeText()}</div>
   <div class="phoneToday"><span class="phoneDate">${dayName()} · Day ${state.day}</span>${phoneWeather()}</div>
  ${acashEnabled()?`<div class="phoneWallet acashWallet"><span>Cash on hand<b>${pesos(state.cash)}</b></span><span>Cash on Acash<b>${pesos(state.acash)}</b></span></div>`:
   `<div class="phoneWallet"><span>Level ${state.level}</span><span>${pesos(state.cash)} cash</span></div>`}
  <div class="appGrid">
   ${phoneApp('orders','Orders',cart.size)}${phoneApp('upgrades','Upgrades',state.newCategory?'!':'')}
   ${phoneApp('musicSettings','Settings')}${phoneApp('restartGame','Restart')}
   ${acashUnlocked()?phoneApp('acash','Acash',acashNotify()?1:0):''}${billButton()}
  </div>
  <small class="riderHours">Rider hours: 8 AM – 8 PM</small>
  ${garden}</div>`,'',preview)
}
function confirmRestart(){
 phoneScreen('Restart',`<div class="restartPrompt">
  ${appIcon('restartGame')}
  <h3>Restart game?</h3>
  <small>Day ${state.day} · Level ${state.level} · ${pesos(totalCash())} cash</small>
  <p>This permanently erases your saved progress, inventory and upgrades.</p>
   <p>You’ll return to the menu. Choose Play to name a new store and start Day 1 with ₱500 and empty shelves. Your music settings will stay the same.</p>
  ${button('Cancel','phone','primary')}${button('Erase progress and restart','confirm','eraseStore')}
 </div>`)
 panel.querySelector('.restartPrompt .primary').focus({preventScroll:true})
}
function displayUpgrade(confirming){
 const count=displayExpansions(),price=shelfCosts[count],spaces=state.layout.length-hookCount
 const rack=`<svg viewBox="0 0 86 76" aria-hidden="true" stroke="${ink}" stroke-linejoin="round">
  ${r(4,6,78,65,'#bc7547',6,3)+r(10,11,66,52,'#bcdfd8',3,2)}
  ${many(5,j=>p(`M${17+j*13} 11V63M10 ${13+j*12}H76`,'none',1.8,'#667874'))}
  ${many(2,j=>g(0,j*28,
   many(3,k=>r(15+k*20,15,15,17,['#e6775b','#88cbb7','#ffce68'][(k+j)%3],3,2)+r(17+k*20,21,11,6,paper,2,1))+
   r(2,32,82,7,'#ffda95',3,2)))}
  ${flower(74,12,.82)}
 </svg>`
 const header=`<div class="shelfInfo">${rack}<div><b>Mesh display</b>
  <small>${spaces} shelf spaces · ${hookCount} snack hooks</small>
  <small>${count} of ${shelfCosts.length} expansions installed</small></div></div>
  <small>${shelfProducts} of ${goods.length} products need display space. Ice goes in the freezer. ${count<shelfCosts.length?`${shelfCosts.length-count} more ${count===shelfCosts.length-1?'upgrade':'upgrades'} to fit them all.`:'Room for every product.'}</small>
  ${count?'<small>Hover over or tap a side arrow to see the extra shelves.</small>':''}`
 let body
 if(price==null)body='<strong>Fully expanded</strong>'
 else if(confirming&&state.cash>=price){
  body=`<b>Add ${slotsPerExpansion} mesh display spaces for ${pesos(price)}?</b>
   <small>Cash after purchase: ${pesos(rounded(state.cash-price))}</small>
   <div class="shelfActions">${button('Cancel','upgrades')}${button('Pay '+pesos(price),'installShelf'+count,'primary')}</div>`
 }else{
  body=`<small>${state.cash>=price?'Cash on hand: '+pesos(state.cash):'You need '+pesos(price-state.cash)+' more cash.'}</small>
   ${button(`Add ${slotsPerExpansion} spaces · ${pesos(price)}`,'expandDisplay','primary',state.cash<price)}`
 }
 return `<div class="shelfUpgrade">${header}${body}</div>`
}
function registerUpgrade(confirming){
 const price=pesos(registerCost)
 const header=`<div class="shelfInfo"><svg viewBox="-114 -86 228 170" aria-hidden="true" stroke="${ink}" stroke-linejoin="round">${registerArt('₱0')}</svg>
  <div><b>Cash register</b><small>Ring up products to see the change and open the drawer.</small></div></div>`
 let body
 if(state.hasRegister)body='<strong>Installed</strong>'
 else if(state.level<registerLevel)body=`<strong>Unlocks at Level ${registerLevel} · ${price}</strong>`
 else if(confirming&&state.cash>=registerCost){
  body=`<b>Replace the calculator and cash cabinet for ${price}?</b>
   <small>Cash after purchase: ${pesos(rounded(state.cash-registerCost))}</small>
   <div class="shelfActions">${button('Cancel','upgrades')}${button('Pay '+price,'installRegister','primary')}</div>`
 }else{
  body=(state.cash<registerCost?`<small>You need ${pesos(registerCost-state.cash)} more cash.</small>`:'')+
   button(`Buy register · ${price}`,'upgradeRegister','primary',state.cash<registerCost)
 }
 return `<div class="shelfUpgrade registerUpgrade">${header}${body}</div>`
}
const restockLevel=3,restockCost=500
function restockUpgrade(confirming){
 const price=pesos(restockCost)
 let body
 if(state.restockIds)body='<strong>Installed · Open the inventory logbook</strong>'
 else if(state.level<restockLevel)body=`<strong>Unlocks at Level ${restockLevel} · ${price}</strong>`
 else if(confirming&&state.cash>=restockCost){
  body=`<b>Add the checklist to your logbook for ${price}?</b>
   <small>Cash after purchase: ${pesos(rounded(state.cash-restockCost))}</small>
   <div class="shelfActions">${button('Cancel','upgrades')}${button('Pay '+price,'installRestock','primary')}</div>`
 }else{
  body=(state.cash<restockCost?`<small>You need ${pesos(restockCost-state.cash)} more cash.</small>`:'')+
   button(`Buy checklist · ${price}`,'upgradeRestock','primary',state.cash<restockCost)
 }
 return `<div class="shelfUpgrade restockUpgrade"><div class="shelfInfo">
  <svg viewBox="-145 -72 290 150" stroke="${ink}" stroke-linejoin="round" aria-hidden="true">${notebook()}</svg>
  <div><b>Restock checklist</b><small>Find products with fewer than 5 left. Choose which ones to refill.</small></div></div>${body}</div>`
}
function showUpgrades(confirming=''){
 const unlocked=state.newCategory
 if(unlocked){
  delete state.newCategory
  render()
 }
 const notice=unlocked?`<p class="unlockNotice">Unlocked: ${unlocked}!</p>`:''
 const {offers}=wholesale()
 const rewards=milestones.map(({level,name,ids,sales,cash})=>{
  const earned=level<=state.level
  return `<div class="reward ${earned?'earned':''}">
   <b>${level}</b><div>${name}<small>${ids.map(i=>offers[i].name).join(' · ')}</small>
   ${level===acashLevel?`<small><strong>${earned?'Acash installed · Free':'Acash will install automatically for free at Level 9.'}</strong></small>`:''}
   ${earned?'':`<small>${goalText({sales,cash})}</small>`}</div>
   ${earned?button('Order','shopLevel'+level):''}</div>`
 }).join('')
 phoneScreen('Upgrades',notice+levelCard()+
    '<small class="levelHelp">Meet the sales goal in one day to keep the green ring full. The gold ring then tracks your total cash until you level up.</small>'+
    displayUpgrade(confirming==='mesh')+restockUpgrade(confirming==='restock')+registerUpgrade(confirming==='register')+acashUpgrade()+rewards+
    `<div class="reward futureReward" aria-disabled="true"><b>22+</b><div>Level 22 and beyond<small>Coming in future updates</small></div></div>`)
 if(confirming)panel.querySelector({register:'.registerUpgrade',restock:'.restockUpgrade',mesh:'.shelfUpgrade'}[confirming]).scrollIntoView({block:'nearest'})
}
