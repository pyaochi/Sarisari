// Compose the storefront and position its live SVG layers. Coordinates are in shop units.
// Recalculate the viewBox and touch targets without restarting the current sale.
function resize(){
 if(gameView.inert||!shop.clientWidth||!shop.clientHeight)return
 if(gameView.classList.contains('streetPreview')){
  shop.setAttribute('viewBox','490 160 510 340')
  return
 }
 const ratio=shop.clientWidth/shop.clientHeight
 const tall=ratio<.96
 const width=tall?1020:1440,fullWidth=width
 const height=tall?1800:1075
 const w=Math.max(fullWidth,height*ratio),h=Math.max(height,fullWidth/ratio)
 const x=(width-w)/2,y=tall?0:-70-(h-height)/2
 shop.setAttribute('viewBox',`${x} ${y} ${w} ${h}`)
 const frame=shop.querySelector('#shopFrame')
 const edge=(w-width)/2
 updateLayer(frame,edge>0?many(2,j=>g(j?width+edge:x,y,gardenEdge(edge,h),j?'scale(-1 1)':'')):'')
 // Reposition the same live controls on rotation, including any sale in progress.
 const set=(selector,transform)=>shop.querySelectorAll(selector).forEach(el=>{
  if(el.getAttribute('transform')!==transform)el.setAttribute('transform',transform)
 })
 shop.classList.toggle('portrait',tall)
 set('#staffBar',tall?'translate(829 145) scale(.94)':`translate(1220 ${Math.max(-65,y+7)})`)
 // The switch lives inside the scaled street, which shrinks again in landscape.
 const streetScale=tall?1+Math.min(120,(h-1800)*.29)/600:1
 const tapSize=matchMedia('(any-pointer:coarse),(max-width:1024px)').matches?
  Math.max(44,44*w/shop.clientWidth/streetScale):44
 const target=shop.querySelector('#lightTarget')
 target.setAttribute('width',tapSize)
 target.setAttribute('height',Math.max(83,tapSize))
 // Leave the first bottle on the right shelf reachable in landscape.
 target.setAttribute('x',Math.min(1029.5-tapSize/2,tall?Infinity:1054-tapSize))
 target.setAttribute('y',391.5-Math.max(83,tapSize)/2)
 const shade=shop.querySelector('#shopShade')
 shade.setAttribute('y',tall?120+Math.min(36,(h-1800)*.08):0)
 shade.setAttribute('width',width)
 shade.setAttribute('height',height)
 for(const view of shop.querySelectorAll('.meshView')){
  const href=tall?'#shelfSky':'#backdrop'
  if(view.getAttribute('href')!==href)view.setAttribute('href',href)
 }
 if(!tall){
  set('#street,#leftShelf,#rightShelf,.meshSide,.meshHandle,#shopCounter,#deskTools,#deskTools [data-id="calc"],#deskTools [data-id="phone"],#tray,#correctionDrawer','')
  set('#statusBoard',`translate(14 ${Math.max(-170,y+8)}) scale(.9)`)
 }else portraitLayout(h,set)
 positionPayout()
 syncRoom()
}
// Fit the same shop controls into the portrait column, preserving their hit areas.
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
 set('#statusBoard',`translate(14 ${(header-96)/2}) scale(1.48)`)
 const rack=`translate(0 ${header}) scale(1 ${shelf/540})`
 set('#portraitRack,#leftShelf,[data-side^="Left"]',rack)
 set('#rightShelf,[data-side^="Right"]',rack+' translate(-420 0)')
 // On phones the extra displays open from the gap between the two shelf banks.
 set('[data-side^="Left"] .meshHandle','translate(510 0)')
 set('[data-side^="Right"] .meshHandle','translate(-510 0)')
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
// Build the fixed shelf supports behind the interactive goods.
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
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
reducedMotion.addEventListener('change',()=>{
 if(!reducedMotion.matches)return
 // Motion can be disabled before the first animation frame even starts.
 shop.querySelector('#riderScene .walkOut')?.remove()
 const walkers=shop.querySelector('#passers')
 if(!walkers?.firstChild)return
 walkers.replaceChildren()
 shop.querySelector('#customerScene').classList.remove('walking')
 syncVisitors()
})
// Remove completed walkers and reveal the counter pose after the last exit or arrival.
function finishWalk(event){
 if(!['walkIn','standAndWalk','returnToSeat','walkOut','tanodApproach'].includes(event.animationName))return
 const passers=event.target.parentNode
 if(event.target.nextElementSibling?.matches('.tableForeground'))event.target.nextElementSibling.remove()
 event.target.remove()
 if(passers?.id!=='passers')return
 if(event.animationName==='standAndWalk')passers.querySelector('.lineProtest')?.remove()
 if(passers.firstChild)return
 shop.querySelector('#customerScene').classList.remove('walking')
 if(partyGuestDrunk()){
  syncVisitors()
  if(state.cutIn&&state.line?.length&&event.type==='animationend'){
   const protest=document.createElementNS(shop.namespaceURI,'g')
   protest.setAttribute('class','queueComplaint')
   protest.innerHTML=g(580,191,r(-96,-30,192,50,'#fff1cd',18,4)+
    p('M-15 19L-28 35L8 19','#fff1cd',3)+txt(0,5,'May pila po!',25,'pack','#a02d25'))
   shop.querySelector('#visitors').append(protest)
   protest.addEventListener('animationend',()=>protest.remove(),{once:true})
  }
 }
}
shop.addEventListener('animationend',finishWalk)
shop.addEventListener('animationcancel',finishWalk)
let atCounter=null,atCounterLook=0
let counterSeat=null
// Keep the original line visible until the guest actually reaches the counter.
let lineProtest=''
function waitingDuringCut(current,line){
 const pose=(who,spot,end)=>{
  const body=waitingTorso(who)+g(-658,-356,customer('',who,false,true))
  return `<g class="waitingPose" style="--waiting-start:${atSpot(spot)};--counter-start:${atSpot(end)}">${body}</g>`
 }
 const waiting=line.map((who,j)=>pose(who,queueSpots[j],queueSpots[j+Number(!!current)]||{x:1060,y:420,scale:.55})).join('')
 // Keep the original words at their queue position without replaying the voice
 // or leaving an interactive order control over the incoming guest.
 const bubble=current&&shop.querySelector('#customerScene .greeting')
 const speech=bubble?g(0,-34,bubble.innerHTML,'','waitingOrder'):''
 return `<g class="lineProtest" pointer-events="none">${waiting}${current?pose(current,{x:658,y:356,scale:1},queueSpots[0]):''}${speech}</g>`
}
// Start at the guest's previous queue spot, table seat or street entrance.
function approachCounter(){
 const queued=shop.querySelector(`#queue [data-place="0"][data-face="${state.customer}-${state.look}"]`)
 const start=queued?queueSpots[0]:counterSeat
 if(!start){
  const tipsy=!!state.tipsyBuyer
  if(state.entryRight&&!state.billVisit)return `<g class="walkIn fromRight${tipsy?' tipsy':''}" style="--walk-start:translate(var(--walk-right),356px)"><g transform="scale(-1 1)"><g class="footsteps">${walkingCustomer(state.customer,state.look,false,false,tipsy)}</g></g></g>`
  return walker(state.customer,'walkIn',state.look,false,tipsy)
 }
 const drunk=state.tipsyBuyer||!!counterSeat&&partyIsDrunk(state.party)
 const facing=start.x>658?-1:1
 const style=queued?`--seat:${atSpot(start)}`:tablePath(start)
 const profile=tableWalker(state,facing,drunk)
 const pose=queued?(counterSeat?frontWalker(state,drunk):profile):turnToShop(state,profile,drunk)
 return `<g class="walkIn ${queued?'fromLine':'fromSeat'}${drunk?' tipsy':''}" style="${style}">${pose}</g>`+
  (queued?'':tableForeground(start))
}
// Keep the side view for getting up and crossing the street, then turn toward the player.
function turnToShop(who,profile,drunk){
 return `<g class="sideWalk">${profile}</g>`+frontWalker(who,drunk)
}
// Keep the shoes above the sill until the final approach to the window.
function tablePath(seat){
 // Both tables open onto the same aisle. Turn here before moving closer.
 const stride={x:710,y:345,scale:.49}
 return `--seat:${atSpot(seat)};--rise:${atSpot({...seat,y:367,scale:.4})};--stride:${atSpot(stride)}`
}
// Draw a passing customer, including the cap for the utility worker.
function walker(id,direction,look=0,angry=false,tipsy=false){
 const cap=look===workerLook?workerCap():''
 return `<g class="${direction}${tipsy?' tipsy':''}"><g class="footsteps">${walkingCustomer(id,look,false,angry,tipsy)}${cap}</g></g>`
}
// Position speech independently so character motion never moves the order text.
function customerBubble(kind,body){
 return `<g class="greeting" data-speech="${kind}">${body}</g>`
}
// Give paid customers a drop target for their completed order.
function handoverScene(){
 return `<g id="customerDrop" role="group" aria-label="Customer waiting for items">`+
  `<rect x="500" y="120" width="560" height="425" fill="none" stroke="none" pointer-events="none"/>`+
  customer(state.tipsyBuyer||partyGuestDrunk()?'drunk':'')+
  customerBubble('thanks',handoverSpeech())+'</g>'
}
// Reconcile arrivals, payments, deliveries and night encounters at the window.
function windowScene(){
 const meshExit=state.walkout?.reason==='mesh'&&!state.haunt&&!state.threat&&!state.delivery
 const question=shop.querySelector('#meshQuestion')
 const leavingAngry=!!question.firstChild
 updateLayer(question,meshExit?customerBubble('walkout',walkoutSpeech()):'')
 const rider=shop.querySelector('#riderScene')
 const present=riderPresent()||state.riderPayment
 const departing=!present&&!reducedMotion.matches&&rider.querySelector('.riderWalk')
 if(departing){
  // Keep the actual counter position even as the crowd returns to its places.
  departing.style.setProperty('--counter-start',getComputedStyle(rider).getPropertyValue('--rider-stop'))
  departing.style.setProperty('--walk-end','translate(var(--walk-right),356px) scale(.8)')
 }
 rider.classList.toggle('staffDelivery',!!state.riderPayment)
 updateLayer(rider,present?deliveryRider():'')
 if(departing){
  departing.setAttribute('class','walkOut riderDeparture')
  rider.append(departing)
 }
 const passers=shop.querySelector('#passers')
 const counterView=shop.querySelector('#customerScene')
 const patrol=activePatrol()
 // Mount the patrol outside the shop, behind both the fixed and sliding
 // mesh. Only recovered merchandise crosses the sill onto the counter.
 updateLayer(shop.querySelector('#patrolStreet'),patrol?patrolScene(patrol):'')
 if(patrol){
  // The patrol owns the entire exit, so don't spawn another departing guest.
  atCounter=null
  atCounterLook=0
  counterSeat=null
  passers.replaceChildren()
  counterView.classList.remove('walking')
  return patrol.kind==='robber'&&patrol.stage==='stop'?
   `<g class="returnedLoot" pointer-events="none">${g(662,463,stolenGoods(state.threat),'scale(.67)')}</g>`:''
 }
 const moving=!reducedMotion.matches
 if(state.delivery||state.riderPayment||!moving||!state.open&&atCounter===null){
  passers.replaceChildren()
  counterView.classList.remove('walking')
  if(state.delivery)return deliveryScene()
  if(state.riderPayment)return staffRiderScene()
 }
 if(state.haunt||state.threat){
  if(state.threat?.kind==='robber'){
   // The robber arrives like any other suki: he walks in from the left, turns to
   // face the counter and asks for his item. Nobody shouts or flees.
   const previous=atCounter,previousLook=atCounterLook
   atCounter=state.threat.customer
   atCounterLook=state.threat.look
   const enter=moving&&(previous===null||arriving||previous!==atCounter||previousLook!==atCounterLook)
   const scene=threatScene(state.threat,false,state.order)
   if(enter){
    counterView.classList.add('walking')
    passers.innerHTML=(previous!==null&&(previous!==atCounter||previousLook!==atCounterLook||arriving)?walker(previous,'walkOut',previousLook):'')+
     walker(state.threat.customer,'walkIn',state.threat.look)
   }
   // Keep the same SVG after walk-in so tray updates don't replay the greeting.
   return moving?`<g class="settle">${scene}</g>`:scene
  }
  atCounter=null
  atCounterLook=0
  counterView.classList.remove('walking')
  if(state.threat)return threatScene(state.threat,fleeingCustomer)
  return hauntScene(state.haunt.quote,fleeingCustomer)
 }
 const previous=atCounter,previousLook=atCounterLook
 const waiting=state.billVisit||state.acashVisit||state.walkout||state.feedback||state.handover||(state.open&&state.order.length)
 atCounter=waiting?state.customer:null
 atCounterLook=waiting?state.look:0
 const leave=moving&&previous!==null&&(previous!==atCounter||arriving)
 const enter=moving&&waiting&&!state.feedback&&!state.walkout&&(previous===null||arriving||previous!==atCounter)
  const scene=state.acashVisit?acashScene():state.billVisit?billWorkerScene():state.walkout?(state.walkout.drunk?drunkOutburst():state.walkout.reason==='roach'?`<g class="roachPanic">${customer('surprised')}</g>`:customer('angry'))+(meshExit?'':customerBubble('walkout',walkoutSpeech())):
    state.feedback?changeFeedback():state.handover?handoverScene():!state.open?'':state.order.length?
    customer(state.tipsyBuyer||partyGuestDrunk()?'drunk':'')+(state.qrOffer?customerBubble('payment',qrPaymentSpeech()):state.cashOffer?customerBubble('payment',paymentSpeech()):state.payment?'':orderConversation()):
    meshClosed()||state.arrivalWait&&(acashEnabled()||state.displayed.some(Boolean))?'':
   storedItems().length?hit('storage','Open stock drawer',g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Empty shelves',32,'pack')+txt(0,29,'Open the stock drawer ›',22))):
  g(727,336,r(-187,-56,374,112,paper,15)+txt(0,-5,'Sold out!',32,'pack')+txt(0,29,'Use the phone to restock.',22))
 // Stock and tray updates can redraw the order while the customer is still walking.
 if(leave||enter){
  counterView.classList.add('walking')
  const returning=leave&&counterSeat&&state.party?.left>0
  const backDrunk=returning&&partyIsDrunk(state.party)
  const exit=lineProtest?lineProtest:returning?`<g class="walkOut toSeat${backDrunk?' tipsy':''}" style="${tablePath(counterSeat)}">${tableWalker({customer:previous,look:previousLook},counterSeat.x<658?-1:1,backDrunk)}</g>`+tableForeground(counterSeat):
    leave&&counterView.querySelector('.roachPanic')?`<g class="walkOut roachRun"><g class="footsteps">${p('M-114 5H-185M-103 52H-156M-112 88H-208','none',6,'#fff4be')+walkingCustomer(previous,previousLook,true)}</g></g>`:
    leave&&counterView.querySelector('.drunkOutburst')?`<g class="walkOut tipsy angryExit"><g class="footsteps">${walkingCustomer(previous,previousLook,false,true)+hicBubbles(96,-34)}</g></g>`:
    leave?walker(previous,'walkOut',previousLook,leavingAngry):''
  counterSeat=enter&&state.tableOrder&&state.party?partySeat(state.party):null
   const escort=leave&&counterView.querySelector('#tanod')?
     `<g class="walkOut"><g class="footsteps">${g(205,0,walkingTanod())}</g></g>`:''
   const entrance=enter?approachCounter():''
   passers.innerHTML=escort+(lineProtest?entrance+exit:exit+entrance)
   lineProtest=''
 }
 return passers.firstChild?`<g class="settle">${scene}</g>`:scene
}
// Keep the scenery and unchanged SVG nodes mounted across sales and drags.
const layerContent=new WeakMap()
// Return true only when replacing the markup, preserving active animations otherwise.
function updateLayer(layer,content){
 if(layerContent.get(layer)===content)return false
 layer.innerHTML=content
 layerContent.set(layer,content)
 return true
}
// Create the SVG layer tree once. Later siblings paint over earlier ones.
function buildShop(){
 // Walkers share the street view behind the mesh. Only the stopped customer
 // reaches over the sill, in front of the wooden frame.
 shop.innerHTML=defs+gardenDefs+
  '<clipPath id="shopBounds"><rect width="1440" height="1075"/></clipPath><g clip-path="url(#shopBounds)"><g id="shopStrip"><g id="storeView">'+
  '<g id="street"><g id="neighborhood"><g id="backdrop"></g>'+
   '<clipPath id="opening"><rect x="0" y="90" width="1440" height="420"/></clipPath>'+
   '<g id="streetLife" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<use href="#streetPlanters" pointer-events="none"/>'+
   '<g id="streetWeather" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<g id="omenSky" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<g id="hauntOutside" clip-path="url(#opening)" pointer-events="none"></g>'+
   '</g><g id="visitors" clip-path="url(#opening)" pointer-events="none"></g>'+
    '<g id="passers" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
    '<g id="catScene"></g>'+
    '<g id="riderShoppers" clip-path="url(#opening)" pointer-events="none" aria-hidden="true"></g>'+
   '<g id="riderScene" clip-path="url(#opening)" pointer-events="none"></g>'+
   '<g id="patrolStreet" clip-path="url(#opening)" pointer-events="none"></g>'+
   storefront()+'<g id="customerScene"></g>'+
     lightSwitch()+frontDoors()+'<g id="meshQuestion" pointer-events="none"></g><g pointer-events="none">'+cottageRoof()+'</g><g id="sign"></g>'+
    '<g id="wallClock"></g></g>'+shelfWall()+
  '<g id="shopCounter"><g id="fixtures"></g><g id="tray"></g><g id="correctionDrawer"></g>'+
     '<g id="defenseShelf">'+weaponCabinet()+'</g><g id="stockOverlay"></g></g>'+
  '<g id="merchandise"></g>'+
    '<rect id="shopShade" fill="#10152e" pointer-events="none" aria-hidden="true"/><g id="status"></g><g id="staffBar"></g></g><g id="roomLayer"></g><g id="roachLayer"></g></g></g>'+
   '<g id="shopFrame" pointer-events="none"></g>'
}
// Refresh daylight, weather, calendar and cat visibility as game time advances.
function refreshStreetTime(){
 const hour=minutes()/60
 const daylight=Math.max(0,Math.min(1,(hour-5)/1.5,(19-hour)/1.5))
 const morningShade=Math.max(0,Math.min(1,(12-hour)/4))
 shop.style.setProperty('--ambient-light',.45+(.48-.18*morningShade)*daylight)
 shop.style.setProperty('--outside-light',.45+(.55-.15*morningShade)*daylight)
 shop.style.setProperty('--ambient-color',.65+.35*daylight)
 // A single translucent layer avoids filtering multiple animated SVG groups on mobile.
 shop.querySelector('#shopShade').setAttribute('opacity',.55-(.37-.1*morningShade)*daylight)
 const backdrop=shop.querySelector('#backdrop')
 // Update the daylight in quarter-hour steps, leaving the night sky in place.
 const forecast=weather()
 if(shop.dataset.weather!==forecast||!backdrop.dataset.time){
  shop.dataset.weather=forecast
  // Lite mode skips the animated weather overlay.
  shop.querySelector('#streetWeather').innerHTML=(window.sarisariPerf&&window.sarisariPerf.lite)?'':streetWeather()
 }
 const light=forecast+':'+(minutes()<300||minutes()>=nightHour*60?'night':String(Math.floor(minutes()/15)))
 if(backdrop.dataset.time!==light){
  backdrop.innerHTML=background()
  backdrop.dataset.time=light
 }
  syncCat()
 const wall=shop.querySelector('#wallClock')
 if(wall.dataset.day!==String(state.day)){
  wall.innerHTML=hit('clock','Clock',g(428,275,clock()))+hit('calendar','Calendar',g(428,449,calendar()))
  wall.dataset.day=state.day
 }
}
// Show the gate as shut during the closing report without changing its saved position.
function doorPosition(){
 return zoom.open&&tool==='end'?1:state.doorPosition??(state.open?0:1)
}
// Animate the cat only when its presence changes, even across repeated renders.
function syncCat(){
 const layer=shop.querySelector('#catScene')
 if(!layer)return
 const wanted=catIsHere()&&doorPosition()<.95&&!state.delivery&&!state.party
 const present=layer.dataset.present==='true'
 if(wanted===present)return
 layer.dataset.present=String(wanted)
 if(wanted){
  catArrivalStart=document.timeline.currentTime??0
  layer.innerHTML=shopCat()
  const pose=layer.querySelector('.catPose')
  if(!pose)return
  pose.classList.toggle('catArrival',!reducedMotion.matches)
  pose.addEventListener('animationend',event=>{
   if(event.animationName==='catApproach')pose.classList.remove('catArrival')
  })
 }else{
  if(reducedMotion.matches)return layer.replaceChildren()
  const pose=layer.querySelector('.catPose')
  if(!pose)return
  pose.classList.remove('catArrival')
  pose.classList.add('catDeparture')
  pose.addEventListener('animationend',event=>{
   if(event.animationName==='catDepart'&&layer.dataset.present==='false')layer.replaceChildren()
  })
 }
}
// Apply the current gate position and open/closed state to the shop controls.
function syncShopFront(){
 // Mesh drags update the sign without rebuilding the rest of the shop.
 const sign=shop.querySelector('#sign')
 const signKey=`${state.open}:${canFlipAcash()}:${acashEnabled()}:${acceptingAcash()}:${state.acashNumber}:${state.storeName}`
 if(sign&&sign.dataset.key!==signKey){
  sign.dataset.key=signKey
  updateLayer(sign,cottageSign()+(acashEnabled()?acashSign():''))
  const name=sign.querySelector('text[font-family="script"]')
  if(state.storeName&&name&&name.getComputedTextLength()>330){
   name.setAttribute('textLength',330)
   name.setAttribute('lengthAdjust','spacingAndGlyphs')
  }
 }
 shop.classList.toggle('frontClosed',!state.open||zoom.open&&tool==='end')
 const position=doorPosition()
 shop.querySelector('#frontDoors')?.style.setProperty('--door-position',position)
 shop.querySelectorAll('[data-door]').forEach(grip=>grip.setAttribute('aria-valuenow',Math.round(position*100)))
 shop.classList.toggle('lightsOff',state.lightsOn===false)
 const light=shop.querySelector('[data-id="toggleLights"]')
 light?.setAttribute('aria-pressed',String(state.lightsOn!==false))
 light?.setAttribute('aria-label',state.lightsOn===false?'Turn shop lights on':'Turn shop lights off')
 syncCat()
}
let doorDrag=null
shop.addEventListener('pointerdown',event=>{
 const grip=event.target.closest('[data-door]')
 if(!grip||!event.isPrimary||event.button!==0)return
 event.preventDefault()
 event.stopPropagation()
 const inverse=shop.querySelector('#street').getScreenCTM().inverse()
 const x=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse).x
 doorDrag={pointer:event.pointerId,x,inverse,position:doorPosition(),grip}
 shop.querySelector('#frontDoors').classList.add('dragDoor')
 grip.setPointerCapture(event.pointerId)
})
shop.addEventListener('pointermove',event=>{
 if(!doorDrag||doorDrag.pointer!==event.pointerId)return
 const x=new DOMPoint(event.clientX,event.clientY).matrixTransform(doorDrag.inverse).x
 state.doorPosition=Math.max(0,Math.min(1,doorDrag.position+(x-doorDrag.x)/494))
 syncShopFront()
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])shop.addEventListener(type,event=>{
 if(!doorDrag||doorDrag.pointer!==event.pointerId)return
 doorDrag=null
 shop.querySelector('#frontDoors').classList.remove('dragDoor')
 meshChanged()
 localStorage.setItem(saveKey,JSON.stringify(state))
})
shop.addEventListener('keydown',event=>{
 const grip=event.target.closest('[data-door]')
 if(!grip||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
 event.preventDefault()
 const current=doorPosition()
 const step=(event.key==='ArrowRight'?1:-1)*(grip.dataset.door==='left'?1:-1)*.1
 state.doorPosition=event.key==='Home'?0:event.key==='End'?1:Math.max(0,Math.min(1,current+step))
 syncShopFront()
 meshChanged()
 localStorage.setItem(saveKey,JSON.stringify(state))
})
// Update defense supplies independently of the rest of the storefront.
function refreshWeaponRack(){
 const rack=shop.querySelector('#weaponRack')
 if(updateLayer(rack,weaponRack(!!state.haunt))&&state.haunt){
  for(const weapon of rack.querySelectorAll('[data-weapon]')){
   if(state.haunt.resisted.includes(weapon.dataset.weapon))markResisted(weapon)
  }
 }
}
