// Session lifecycle: starts and leaves play and wires visibility/page and ResizeObserver hooks.
// Defines backToMenu(restart) and startShop(); relies on state, clock-market, render/layout, weather
// and welcome.js globals (welcome.js loads later; those are resolved at call time).
// Top-level listeners run immediately, so this file must stay after state.js and clock-market.js.
const shopSize=new ResizeObserver(resize)
document.addEventListener('visibilitychange',()=>document.hidden?pauseClock():resetClockTimer())
window.addEventListener('pagehide',pauseClock)
window.addEventListener('pageshow',resetClockTimer)
// Tears down the shop view and returns to the title screen; saves/pauses the clock and, with restart=true, resets to a fresh save and clears localStorage.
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
 payoutPanel.hidden=true
 gameView.inert=true
 syncWait()
 roomOpen=false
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
// Enters the shop after Continue/Play: builds the scene, resumes pending checkout or a missing waiting order, renders and restarts the clock.
function startShop(){
 prepareWeather()
 gameView.inert=false
 resetHauntScene()
 // A shop saved at the former curfew can have stock but no waiting order.
 if(state.open&&!state.order.length&&!state.delivery&&!state.riderPayment&&!state.feedback&&!state.walkout&&!state.tray.length&&(acceptingAcash()||state.displayed.some(Boolean)))next()
 beginPayment()
 buildShop()
 render()
 shopSize.observe(shop)
 if(state.payment&&!state.feedback)openTool('pay')
 resetClockTimer()
}
