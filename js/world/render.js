function render(){
 hideDock()
 syncLayout()
 if((state.order.length||state.acashVisit)&&!state.threat)state.patience??=randomPatience()
 updateLevel()
 highScores.remember()
 refreshStreetTime()
 syncHaunts()
 syncShopFront()
 neighborhoodLife.sync()
  updateLayer(shop.querySelector('#hauntOutside'),state.haunt?outsideVisitor(state.haunt.kind):'')
 const sign=shop.querySelector('#sign')
 const signKey=`${state.open}:${acashEnabled()}:${state.acashNumber}:${state.storeName}`
 if(sign.dataset.key!==signKey){
  sign.dataset.key=signKey
  updateLayer(sign,cottageSign()+(acashEnabled()?acashSign():''))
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
 syncPayout()
 customerVoice.sync(shop.querySelector('[data-speech]'))
 showMesh(state.qrOffer||state.cashOffer||state.payment||state.handover||state.feedback||!displayExpansions()?null:pinnedMesh,true)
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
 if(tanodPresent())return tanodScene()
 if(state.changeWait<=0)return callTanodScene()
 const amount=pesos(-state.feedback)
 const note=['Kulang po',`ng ${amount} ang`,'sukli ko!']
 const bubble=g(882,198,r(-118,0,236,125,'#fffbe9',22,4)+
  p('M-116 95Q-119 113 -143 125Q-120 126 -101 114','#fffbe9')+
  txt(0,39,note[0],26,'pack','#a6331e')+note.slice(1).map((line,j)=>txt(0,76+j*26,line,21)).join(''))
 return customer('angry')+customerBubble('short',bubble)
}
