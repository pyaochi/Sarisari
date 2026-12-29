// Room countdowns and manual encounters pause offscreen. A chase always finishes.
const roachRoom=()=>roomOpen?'storage':'store'
const roachAllowed=()=>state.open&&!state.haunt&&!hauntOmen&&!state.threat&&!state.delivery&&
 !state.riderPayment&&!state.billVisit&&!state.acashVisit&&(!state.walkout||state.walkout.reason==='roach')&&!state.afterFight&&!storageOpen

// A shopper can only see the storefront insect. Keep the same deadline across
// cash offers, register entry, QR scanning and the final handover.
function customerSeesRoach(){
 return !!(state.roaches?.store?.level&&!state.roaches.store.chased&&!roomOpen&&roachAllowed()&&state.order.length&&
  !state.walkout&&!state.feedback&&(!state.handover||state.pendingSale))
}

// A level is one to five taps, matching the apparition hit count.
function newRoach(level=1+pick(5)){
 // Decide once, so feeding or crossing midnight cannot change a live encounter.
 return {level,hits:0,left:30,step:0,seed:pick(100),chased:state.catFedDay===state.day}
}
// Count eligible seconds in this room only. A check can pass without a sighting.
const roachDelay=(room=roachRoom())=>({nextCheck:room==='storage'?60+pick(61):120+pick(121)})
function tickRoach(elapsed){
 // Finish the two-second chase on the game clock, even if the player changes
 // rooms, starts a sale or disables motion. Do not advance the new cooldown yet.
 const chasing=state.roaches?.store?.chased?'store':state.roaches?.storage?.chased?'storage':null
 if(chasing){
  if((state.roaches[chasing].left-=elapsed)<=28){
   state.roaches[chasing]=roachDelay(chasing)
   if(chasing==='store')delete state.roachWait
    if(chasing===roachRoom()&&!zoom.open){
     returnCat(state.roaches[chasing])
     customerVoice.meow(true)
     message('The cat caught the cockroach!')
    }
  }
  return syncRoach()
 }
 if(!roachAllowed()||zoom.open||drag||cashDrag||bundle||doorDrag||state.walkout||state.feedback)return syncRoach()
 if(practiceKind&&!state.roaches)return
 const rooms=state.roaches??={}
 const key=roachRoom()
 // Replace old short waits once, preserving live insects and saved damage.
 if(!rooms[key]?.level&&!Number.isFinite(rooms[key]?.nextCheck))rooms[key]=roachDelay()
 const bug=rooms[key]
 if(bug.level){
  bug.left-=elapsed
  // An active shopper must get a chance to react before a bug ages out.
  if(customerSeesRoach())bug.left=Math.max(1,bug.left)
  bug.step=Math.floor((30-bug.left)/4)
  if(bug.left<=0)rooms[key]=roachDelay()
 }else if((bug.nextCheck-=elapsed)<=0){
  if(pick(2)===0)rooms[key]=newRoach()
  else bug.nextCheck=roomOpen?30:60
 }
 syncRoach()
}

// Glossy folded wing covers, amber edges, jointed spiny legs and long feelers.
function roachArt(){
 const edge='#301513'
 const color=`<defs>
  <linearGradient id="roachShell" x2="1" y2=".2">
   <stop stop-color="#a55825"/><stop offset=".15" stop-color="#542019"/>
   <stop offset=".42" stop-color="#381417"/><stop offset=".64" stop-color="#74372a"/>
   <stop offset=".9" stop-color="#421b16"/><stop offset="1" stop-color="#c47932"/>
  </linearGradient>
  <radialGradient id="roachCollar" cx=".35" cy=".27" r=".75">
   <stop stop-color="#be733d"/><stop offset=".55" stop-color="#732f1a"/>
   <stop offset=".87" stop-color="#431c18"/><stop offset="1" stop-color="#d58d37"/>
  </radialGradient></defs>`
 const sides=[-1,1].map(side=>g(0,0,
  `<g class="roachLegs">${p('M8 -11L17 -14L20 -24M9 -3L20 -4L29 7M9 8L18 13L26 30','none',2.6,edge)+
   p('M8 -11L17 -14L20 -24L25 -29M10 -3L20 -4L29 7L37 10M9 8L18 13L26 30L31 35','none',1.4,'#a75524')+
   p('M18 -17L21 -19M23 -1L27 0M26 3L29 4M20 17L24 18M22 21L26 22M24 25L28 26','none',1,edge)}</g>`+
  `<g class="roachFeelers">${p('M3 -23C4 -35 11 -48 23 -69','none',1.2,edge)}</g>`+
  p('M5 23L8 32L3 25','#9d5724',.9,edge)+
  `<g class="roachWing">${p('M4 -9Q33 -9 45 16Q49 30 29 22Q9 12 4 -9Z','#efbd79ce',1.4,edge)+
   p('M7 -6L39 17M21 4L33 6M9 -4L30 20','none',1,'#ae6839')}</g>`,`scale(${side} 1)`)).join('')
 return color+sides+e(0,-22,6,5,edge,1,edge)+
  p('M-10 -14C-17 4 -10 30 0 31C11 30 17 4 10 -14Z','url(#roachShell)',1.5,edge)+
  p('M-3 -12Q3 7 0 29M-10 -6Q-6 10 0 26M10 -8Q7 9 1 26','none',.85,'#ca87488c')+
  p('M-7 -10Q-10 -2 -6 6Q-6 -3 -4 -10M3 -9L6 2L6 -8','#ffe8d7aa',0)+
  p('M-10 -12Q-11 -24 0 -24Q11 -24 10 -12Q0 -7 -10 -12Z','url(#roachCollar)',1.4,edge)+
  e(-4,-19,2.2,1.3,'#ffd4aad9',0)
}

// Read actual shelf and tool locations after layout, including the sliding room
// offset. This keeps the same item covered after rotation or a cabinet redraw.
function roachStops(layer){
 const selector=roomOpen?'#roomLayer :is([data-id^="buy"],[data-id^="chill"],[data-id="openDrinks"],[data-id="openFreezer"])':
  '#merchandise [data-id^="buy"],#deskTools [data-id]'
 const inverse=layer.getScreenCTM().inverse()
 return [...shop.querySelectorAll(selector)].map(el=>{
  const box=el.getBoundingClientRect()
  const point=new DOMPoint(box.x+box.width/2,box.y+box.height/2).matrixTransform(inverse)
  return {el,x:point.x,y:point.y,w:box.width*inverse.a,h:box.height*inverse.d}
 }).filter(item=>item.w>0&&item.h>0)
}

// Block the full control, including the part outside the insect's tap target.
// The clear shield also prevents clicks reaching another layer behind it.
let coveredByRoach=null
function blockRoachStop(stop){
 if(coveredByRoach&&coveredByRoach!==stop?.el){
  coveredByRoach.removeAttribute('data-roach-blocked')
  coveredByRoach.removeAttribute('aria-disabled')
  coveredByRoach.setAttribute('tabindex','0')
 }
 coveredByRoach=stop?.el
 const shield=shop.querySelector('#roachShield')
 if(!stop){shield?.replaceChildren();return}
 stop.el.setAttribute('data-roach-blocked','')
 stop.el.setAttribute('aria-disabled','true')
 stop.el.setAttribute('tabindex','-1')
 if(stop.el===document.activeElement)stop.el.blur()
 if(shield)shield.innerHTML=r(stop.x-stop.w/2,stop.y-stop.h/2,stop.w,stop.h,'transparent',0,0)
}

// A quick jump uses the existing customer's face and leaves their speech intact.
function surpriseCustomer(){
 const guest=shop.querySelector('#customerScene:not(.walking) .counterGuest')
 if(roomOpen||!guest||!state.order.length)return
 guest.parentNode.querySelector('.roachShock')?.remove()
 guest.insertAdjacentHTML('afterend',customer('surprised'))
 const reaction=guest.nextElementSibling
 setTimeout(()=>reaction.remove(),1100)
}

// Scurry between nearby items. On longer trips, spread the wings and fly in
// an arc. Check the body position in flight, not the long antenna tips.
function moveRoach(target,stops,bug){
 const step=bug.step||0,seed=bug.seed||0
 const products=stops.filter(s=>/^(buy|chill)/.test(s.el.dataset.id))
 // The open cash drawer can cover the lower-right corner, especially on
 // phones. Keep the insect on the upper shelves where it can still be tapped.
 const tool=state.payment?null:[null,'calc','phone'][step%3]
 if(state.payment)products.sort((a,b)=>a.y-b.y||a.x-b.x).splice(4)
 const choices=products.length?products:stops
 const stop=stops.find(s=>s.el.dataset.id===tool)||(choices.length?choices[(seed+step)%choices.length]:null)
 const end=stop||(step%2?{x:760,y:620}:{x:490,y:410})
 const old=target.destination
 const changed=target.dataset.step!==String(step)
 target.dataset.step=step
 target.destination=end
 if(!changed&&old.x===end.x&&old.y===end.y&&target.trip){
  target.stops=stops
  return
 }
 target.trip?.cancel()
 target.trip=null
 target.classList.remove('flying','running')
 const pos=(x,y)=>`translate(${x}px,${y}px)`
 target.style.transform=pos(end.x,end.y)
 if(!changed||reducedMotion.matches){
  blockRoachStop(stop)
  if(changed)surpriseCustomer()
  return
 }
 const start=old||{x:end.x+(end.x>500?-125:125),y:end.y+45}
 const flight=!!old&&(step%3===1||Math.hypot(end.x-start.x,end.y-start.y)>320)
 const midX=(end.x+start.x)/2,midY=Math.max(90,(end.y+start.y)/2-(flight?240:25))
 const angle=Math.atan2(end.x-start.x,start.y-end.y)*180/Math.PI
 target.querySelector('.roachBody').style.transform=`rotate(${angle}deg)`
 target.classList.add(flight?'flying':'running')
 surpriseCustomer()
 const trip=target.trip=target.animate([pos(start.x,start.y),pos(midX,midY),pos(end.x,end.y)].map(transform=>({transform})),
  {duration:flight?1250:660,easing:'ease-in-out'})
 target.stops=stops
 function track(){
  if(!target.isConnected||target.trip!==trip)return
  const {e:x,f:y}=new DOMMatrix(getComputedStyle(target).transform)
  const under=target.stops.find(s=>Math.abs(s.x-x)<=s.w/2&&Math.abs(s.y-y)<=s.h/2)
  if(under?.el!==coveredByRoach)blockRoachStop(under)
  if(trip.playState!=='finished')return requestAnimationFrame(track)
  target.trip=null
  target.classList.remove('flying','running')
  blockRoachStop(target.stops.find(s=>s.el===target.destination.el))
 }
 track()
}

// Front paws brace on the sill while the head and chest rise behind them.
function climbingCat(){
 const {coat,white,outline}=tabby
 return `<g class="climbingCat" stroke="${outline}"><g class="climbChest">`+
  e(0,12,37,38,coat,3)+e(0,20,25,32,white,0)+
  g(0,-27,catFace(),'scale(.8)')+'</g>'+
  [-1,1].map(side=>g(31*side,39,`<g class="gripPaw">`+
   r(-10,-23,20,24,white,9,2)+e(0,0,16,11,white,3)+
   p('M-5 4V10M5 4V10','none',2,outline)+'</g>')).join('')+'</g>'
}
// A short chase across the counter. Both sprites share one local coordinate
// system, so no frame-by-frame hit testing or shelf measurements are needed.
function showCatHunt(layer,bug,tall){
 if(layer.hunt===bug&&layer.firstChild?.classList.contains('catHunt')){
  const position=huntPosition(tall)
  if(layer.firstChild.getAttribute('transform')!==position)layer.firstChild.setAttribute('transform',position)
  return
 }
 blockRoachStop()
 layer.hunt=bug
 layer.innerHTML=`<g class="catHunt" transform="${huntPosition(tall)}" pointer-events="none" aria-hidden="true">`+
  g(0,0,`<g class="fleeingBug">${g(0,0,roachArt(),'rotate(90) scale(.86)')}</g>`+
   `<g class="pouncingCat">${climbingCat()+walkingCat()}</g>`+
   `<g class="catchHeart">${heart(556,-120,.9)}</g>`,'scale(-1 1)')+'</g>'
}
// The cat looks over its shoulder, steps around its planted hind paws,
// then swings its tail behind the hips. Only mounted for the return trip.
function pivotCat(){
 const paw=(name,far=false,front=false)=>`<g class="pivotPaw ${name}">${tabbyLeg(far,front)}</g>`
 return '<g class="pivotCat">'+e(0,52,67,7,'#70342d44',0)+
  '<g class="pivotTail">'+tabbyTail('M0 0C-36 10 -45 -36 -20 -56')+'</g>'+
  paw('pivotRear',true)+paw('pivotFar',true,true)+
  '<g class="pivotBody">'+tabbyBody()+'</g>'+
  paw('pivotHind')+paw('pivotLead',false,true)+
  '<g class="pivotHead">'+
   '<g class="lookBack">'+catProfile()+'</g>'+
   '<g class="lookAhead">'+g(0,0,catFace(),'scale(.68)')+'</g>'+
   '<g class="lookForward">'+g(0,0,catProfile(),'scale(-1 1)')+'</g></g></g>'
}
// Reuse the chase sprites after the catch. Only the visual return persists;
// changing rooms or starting another encounter can replace it immediately.
function returnCat(cooldown){
 if(reducedMotion.matches)return
 const layer=shop.querySelector('#roachLayer')
 const hunt=layer?.firstElementChild
 if(!hunt?.classList.contains('catHunt'))return
 layer.hunt=cooldown
 hunt.querySelector('.fleeingBug').remove()
 hunt.querySelector('.catchHeart').remove()
 hunt.querySelector('.pouncingCat').insertAdjacentHTML('beforeend',pivotCat())
 hunt.classList.add('returning')
 const finish=()=>{
  if(layer.hunt===cooldown)layer.hunt=null
  hunt.remove()
 }
 const trip=hunt.querySelector('.pouncingCat').getAnimations().find(a=>a.animationName==='returnToSill')
 if(trip)trip.finished.then(finish,finish)
 else finish()
}
function huntPosition(tall){
 if(roomOpen)return tall?'translate(894 920) scale(1.2)':'translate(1120 520) scale(1.25)'
 if(!tall)return 'translate(875 474)'
 // Match portraitLayout's window sill on tall phones.
 const extra=shop.viewBox.baseVal.height-1800
 const scale=1+Math.min(120,extra*.29)/600
 const top=660+Math.min(36,extra*.08)+Math.min(65,extra*.14)
 return `translate(${510+155*scale} ${top+539*scale})`
}

// Keep the same moving target mounted during shelf redraws and successive taps.
function syncRoach(){
 const layer=shop.querySelector('#roachLayer')
 if(!layer)return
 const room=roachRoom(),bug=state.roaches?.[room]
 if(bug&&layer.hunt===bug&&layer.firstChild?.classList.contains('returning')&&roachAllowed()){
  layer.firstChild.setAttribute('transform',huntPosition(shop.classList.contains('portrait')))
  return
 }
 if(!bug?.level||!roachAllowed()){
  layer.hunt=null
  if(coveredByRoach)blockRoachStop()
  if(layer.firstChild&&!layer.querySelector('.squashed'))layer.replaceChildren()
  return
 }
 const tall=shop.classList.contains('portrait')
 layer.setAttribute('transform',`translate(${roomOpen?(tall?1020:1440):0} 0)`)
 if(bug.chased)return showCatHunt(layer,bug,tall)
 layer.hunt=null
 let target=layer.querySelector('.cockroach:not(.squashed)')
 if(!target||target.dataset.room!==room){
  blockRoachStop()
  layer.innerHTML=`<g id="roachShield"></g><g class="cockroach" data-room="${room}" role="button" aria-label="Swat cockroach" tabindex="0">`+
   `<g class="roachSize"><circle r="48" fill="transparent"/>`+
   `<g class="roachBody">${roachArt()}</g></g></g>`
  target=layer.lastElementChild
  // Keep a tap on the insect even when it flies away before pointerup.
  target.addEventListener('pointerdown',event=>{
   if(event.isPrimary&&event.button===0)target.setPointerCapture(event.pointerId)
  })
  target.addEventListener('click',swatRoach)
  target.addEventListener('keydown',event=>{
   if(!event.repeat&&['Enter',' '].includes(event.key))swatRoach(event)
  })
 }
 const size=Math.max(1,Math.min(2, .52/shop.getScreenCTM().a))
 target.querySelector('.roachSize').setAttribute('transform',`scale(${size})`)
 moveRoach(target,roachStops(layer),bug)
}

// Handle taps on the insect itself without selecting the stock underneath.
function swatRoach(event){
 event.preventDefault()
 event.stopPropagation()
 const target=event.currentTarget,room=roachRoom(),bug=state.roaches?.[room]
 if(!bug?.level||target.dataset.room!==room||!roachAllowed()||drag||cashDrag)return
 if(++bug.hits>=bug.level){
  state.roaches[room]=roachDelay()
  if(!roomOpen)delete state.roachWait
  const position=getComputedStyle(target).transform
  target.trip?.cancel()
  target.trip=null
  target.style.transform=position
  blockRoachStop()
  target.classList.add('squashed')
  target.removeAttribute('tabindex')
  target.removeAttribute('role')
  setTimeout(()=>target.remove(),450)
 }else{
  bug.left=Math.max(bug.left,8)
  syncRoach()
  if(!reducedMotion.matches)target.querySelector('.roachSize').animate(
   [{opacity:1},{opacity:.25},{opacity:1}],{duration:180})
 }
 localStorage.setItem(saveKey,JSON.stringify(state))
}
