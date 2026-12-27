// Phone shell and non-app screens: shared phoneScreen frame, home screen app
// grid, restart confirmation and the Upgrades screen with all upgrade cards.
// Loaded after acash.js and weather.js because home/icons call acashEnabled,
// acashNotify, billButton, phoneWeather and staffBadge at runtime. Entry points:
// phoneScreen (every phone app), phoneHome, showUpgrades, confirmRestart.
// Save fields touched: clears state.newCategory; cards read state.hasRegister,
// state.hasFridge, state.hasTables, state.restockIds, state.level, state.cash.
// Shared phone frame: status bar, back/home header and app content inside the zoom panel.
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
// Returns the inline SVG icon for a given phone app id.
function appIcon(id){
  const art=id==='staff'?staffPortrait(state.level<17?6:2):id==='acash'?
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
// Builds a clickable home-screen app icon button with optional badge.
function phoneApp(id,label,badge){
 return `<button class="appIcon" data-act="${id}">${appIcon(id)}${badge?`<sup>${badge}</sup>`:''}${label}</button>`
}
// Renders the phone home screen: clock, weather, wallet and app grid.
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
  ${acashEnabled()?`<div class="phoneWallet acashWallet"><span>Cash Box<b>${pesos(state.cash)}</b></span><span>Cash on Acash<b>${pesos(state.acash)}</b></span></div>`:
   `<div class="phoneWallet"><span>Level ${state.level}</span><span>Cash Box: ${pesos(state.cash)}</span></div>`}
  <div class="appGrid">
   ${phoneApp('orders','Orders',cart.size)}${phoneApp('upgrades','Upgrades',state.newCategory?'!':'')}
   ${phoneApp('musicSettings','Settings')}${phoneApp('restartGame','Restart')}
   ${acashUnlocked()?phoneApp('acash','Acash',acashNotify()?1:0):''}${billButton()}
   ${state.level>=8?phoneApp('staff','Staff',staffBadge()):''}
  </div>
  <small class="riderHours">Rider hours: 8 AM – 8 PM</small>
  ${garden}</div>`,'',preview)
}
// Phone screen confirming a full progress reset; erases save on confirm.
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
// Upgrades card for buying the next storage cabinet expansion, with confirm state.
function displayUpgrade(confirming){
 const count=displayExpansions(),price=shelfCosts[count]
 const rack=`<svg viewBox="0 0 100 114" aria-hidden="true" stroke="#733d24" stroke-linejoin="round">
  ${r(10,3,80,108,'#ed9f61',1,3)+many(5,j=>g(15,7+20*j,
   r(0,0,70,20,'#392b22',0,1)+r(0,15,70,5,'#efe3cd',0,0)+
   many(4,k=>g(3+17*k,0,r(0,3,11,12,['#dc6551','#78bfb0','#ffcd6a','#faf0cb'][(j+k)%4],2,1)+
    r(0,16,11,3,'#b73323',1,0)+r(1,16,6,3,'white',1,0)))))}
 </svg>`
 const header=`<div class="shelfInfo">${rack}<div><b>Storage cabinet</b>
  <small>${count*slotsPerExpansion} cabinet slots · ${shelfPlaces.length} front spaces</small>
  <small>${count} of ${shelfCosts.length} expansions installed</small></div></div>
  <small>Each cabinet grows to the right from 10 to 20 slots. Use Next to reach additional cabinets. The full set and refrigerator fit all ${goods.length} products.</small>
  ${count?'<small>Hover or tap the right edge for storage. Use the left edge to return.</small>':''}`
 let body
 if(price==null)body='<strong>Fully expanded</strong>'
 else if(confirming&&state.cash>=price){
  body=`<b>Add ${slotsPerExpansion} cabinet spaces for ${pesos(price)}?</b>
   <small>Cash after purchase: ${pesos(rounded(state.cash-price))}</small>
   <div class="shelfActions">${button('Cancel','upgrades')}${button('Pay '+pesos(price),'installShelf'+count,'primary')}</div>`
 }else{
  body=`<small>${state.cash>=price?'Cash Box: '+pesos(state.cash):'You need '+pesos(price-state.cash)+' more cash.'}</small>
   ${button(`Add ${slotsPerExpansion} spaces · ${pesos(price)}`,'expandDisplay','primary',state.cash<price)}`
 }
 return `<div class="shelfUpgrade">${header}${body}</div>`
}
// Upgrades card for unlocking or buying the refrigerator, with confirm state.
function fridgeUpgrade(confirming){
 const price=pesos(fridgeCost)
 const header=`<div class="shelfInfo"><svg viewBox="0 0 100 114" stroke="${ink}" stroke-width="3" aria-hidden="true">
  ${r(23,3,54,108,'#8adaee',7)+p('M23 38H77M26 13V28M26 49V65','none',4,'#286886')+g(23,39,fridgeNotes(),'scale(.116)')}</svg>
  <div><b>Refrigerator · Level ${fridgeLevel}</b><small>Freezer for ${coldIds.length} frozen items and fridge for ${drinkIds.length} drinks. Cold orders earn ₱2 extra per drink.</small></div></div>`
 let body
  if(state.hasFridge)body='<strong>Installed · Hover or tap the right edge to enter storage. Use the left edge to return.</strong>'
 else if(state.level<fridgeLevel)body=`<strong>Unlocks at Level ${fridgeLevel} · ${price}</strong>`
 else if(confirming&&state.cash>=fridgeCost)body=`<b>Install the refrigerator for ${price}?</b>
  <small>Cash after purchase: ${pesos(rounded(state.cash-fridgeCost))}</small>
  <div class="shelfActions">${button('Cancel','upgrades')}${button('Pay '+price,'installFridge','primary')}</div>`
 else body=(state.cash<fridgeCost?`<small>You need ${pesos(fridgeCost-state.cash)} more cash.</small>`:'')+
  button(`Buy refrigerator · ${price}`,'upgradeFridge','primary',state.cash<fridgeCost)
 return `<div class="shelfUpgrade fridgeUpgrade">${header}${body}</div>`
}
// Upgrades card for buying outdoor tables at Level 17.
function tableUpgrade(confirming){
 const price=pesos(tableCost)
 const info=state.hasTables?'Installed':state.level<17?`Unlocks at Level 17 · ${price}`:
  confirming?button('Cancel','upgrades')+button('Pay '+price,'installTables','primary',state.cash<tableCost):
  button('Buy tables · '+price,'upgradeTables','primary',state.cash<tableCost)
 return `<div class="shelfUpgrade tableUpgrade"><b>Outdoor tables · Level 17</b><small>Tables and chairs on both sides of the mesh. Evening groups order drinks and snacks.</small><div class="shelfActions">${info}</div></div>`
}
// Upgrades card for unlocking or buying the cash register.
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
// Upgrades card for unlocking or buying the restock checklist.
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
// Renders the Upgrades phone screen with level card, installable items and rewards.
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
   ${level===acashLevel?`<small><strong>${earned?'Acash installed · Free':'Acash will install automatically for free at Level 9.'}</strong> Starts offline. Flip the sign when the store is closed or the mesh is fully shut.</small>`:''}
    ${level===fridgeLevel?`<small>Refrigerator · ${state.hasFridge?'Installed':pesos(fridgeCost)}</small>`:''}
    ${level===15?'<small>Alcoholic Drinks · Cigarettes</small>':''}
    ${level===8?'<small>Staff · Hire a Barangay Tanod</small>':''}
    ${level===17?'<small>Outdoor tables · Delivery, order assistant and cashier</small>':''}
   ${level===frozenCategory.level&&!state.hasFridge?'<small>Requires refrigerator</small>':''}
   ${earned?'':`<small>${goalText({sales,cash})}</small>`}</div>
    ${earned?button('Order','shopLevel'+level,'',level===frozenCategory.level&&!state.hasFridge):''}</div>`
 }).join('')
  phoneScreen('Upgrades',notice+levelCard()+(state.level>=8?primary(state.level<17?'Staff · Hire a Tanod':'Staff · Hire helpers','staff'):'')+
    '<small class="levelHelp">Meet the sales goal in one day to keep the green ring full. The gold ring then tracks your total cash until you level up.</small>'+
     displayUpgrade(confirming==='mesh')+restockUpgrade(confirming==='restock')+registerUpgrade(confirming==='register')+fridgeUpgrade(confirming==='fridge')+tableUpgrade(confirming==='tables')+acashUpgrade()+rewards+
    `<div class="reward futureReward" aria-disabled="true"><b>22+</b><div>Level 22 and beyond<small>Coming in future updates</small></div></div>`)
  if(confirming)panel.querySelector({register:'.registerUpgrade',tables:'.tableUpgrade',fridge:'.fridgeUpgrade',restock:'.restockUpgrade',mesh:'.shelfUpgrade'}[confirming]).scrollIntoView({block:'nearest'})
}
