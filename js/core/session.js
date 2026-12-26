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
 payoutPanel.hidden=true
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
 prepareWeather()
 gameView.inert=false
 resetHauntScene()
 // A shop saved at the former curfew can have stock but no waiting order.
 if(state.open&&!state.order.length&&!state.delivery&&!state.feedback&&!state.walkout&&!state.tray.length&&(acashEnabled()||state.displayed.some(Boolean)))next()
 beginPayment()
 buildShop()
 render()
 shopSize.observe(shop)
 if(state.payment&&!state.feedback)openTool('pay')
 resetClockTimer()
}
