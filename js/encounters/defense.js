// Apparition defense: weapon art table (Cross, Asin, Bawang, Latigo), weapon
// cabinet/rack rendering, resisted-weapon marking and the pointer/keyboard
// throwing controls. Loaded after night.js and before events.js, which calls
// weaponControls at load time; relies on shared SVG/art helpers and state.haunt
// and state.weaponStock. Entry points: weaponControls (events.js, tests),
// weaponCabinet/weaponRack/markResisted (layout.js), initialWeapons (state.js),
// chooseWeakness/encounterDefense (events.js).
// These live in the lower cabinet, separate from sellable stock.
const weapons={
 cross:()=>{
  const shape='M-9 -42H9V-21H32V-3H9V42H-9V-3H-32V-21H-9Z'
  return g(0,0,g(2,4,p(shape,'#9d5729',4))+p(shape,'#ffcf57',4,'#66321c')+
   p('M-4 -36V-16H-26M4 -16H26M-4 0V34','none',4,'#fff5ad')+
   p('M0 -24L11 -12L0 0L-11 -12Z','#d5403d',3,'#8a4026')+e(-2,-16,3,3,paper,0),'rotate(-12)')
 },
 salt:()=>g(0,0,
  r(-25,-26,50,65,'#bce3ed',11,4)+r(-20,-10,40,44,'#fffdf0',7,0)+
  r(-24,-40,48,19,'#7499ac',7,4)+r(-20,-36,40,6,'#d7f6ff',3,0)+
  many(3,i=>e(-11+i*11,-33,3,2,'#354557',0))+
  r(-26,-2,52,26,'#377196',4,2)+txt(0,17,'ASIN',17,'pack','#fff8e7')+
  p('M-15 -16V-7M-14 29H4','none',4,'white'),'rotate(9)'),
 bawang:()=>p('M-8 -9Q0 -28 -19 -40L-4 -39L7 -27L18 -45L28 -38L9 -10Z','#8db764',3,'#44522e')+
  p('M-8 -17Q-10 -7 -28 -4C-56 8 -31 47 -9 35Q-1 44 11 35C40 47 52 2 25 -5Q9 -9 8 -22Z','#f6dcfa',4,'#72426a')+
  p('M-7 -9C-35 21 -7 54 5 36C23 37 23 9 8 -8','none',3,'#c097bd')+
  p('M-10 -8Q-33 2 -28 18M1 -7Q-10 10 -4 25M15 0L22 12','none',6,'#fffdf2')+
  p('M-11 -18L11 -21','none',6,'#b88147'),
 latigo:()=>{
  const coil='M-35 27C-62 -44 36 -54 34 -5C31 36 -37 26 -20 -9C-11 -28 23 -18 17 -5Q8 11 -3 -2'
  return p(coil,'none',13,'#4d2423')+p(coil,'none',7,'#a95531')+
   `<path d="${coil}" fill="none" stroke="#f7bd6c" stroke-width="3" stroke-dasharray="2 9"/>`+
   g(8,23,r(-34,-8,63,16,'#8c3930',5,4)+many(5,i=>p(`M${i*8-19} -6l6 12`,'none',3,'#dc7850'))+
    r(-36,-10,11,20,'#fac568',3,3)+r(23,-10,13,20,'#fac568',3,3),'rotate(-25)')
 }
}
const weaponIds=Object.keys(weapons)
const weaponNames={cross:'Cross',salt:'Asin',bawang:'Bawang',latigo:'Latigo'}
// Returns a fresh weapon stock map with five of each weapon.
const initialWeapons=()=>Object.fromEntries(weaponIds.map(id=>[id,5]))
// Picks a random weapon other than the previous one as an apparition weakness.
function chooseWeakness(previous){
 const choices=weaponIds.filter(id=>id!==previous)
 return choices[Math.floor(Math.random()*choices.length)]
}
// Creates a haunt defense object with weakness, level and hit tracking; stores previous weakness.
function encounterDefense(kind,previous){
 const weakness=chooseWeakness(previous[kind])
 previous[kind]=weakness
 return {weakness,level:1+Math.floor(Math.random()*5),hits:0,resisted:[]}
}
// Returns markup for the weapon drawer and the empty weapon rack container.
function weaponCabinet(){
 return `<g id="weaponDrawer" role="button" tabindex="0" aria-label="Weapon drawer" aria-controls="weaponRack" aria-expanded="false">`+
  drawerFront(31,867,467,132)+'</g>'+
   '<g id="weaponRack" role="group" aria-label="Cross, Asin, Bawang and Latigo"></g>'
}
// Builds the weapon rack icons, counts and resisted markers; active allows throwing.
function weaponRack(active){
 return board(31,867,467,132,'url(#cabinet)')+r(42,878,445,109,'#804628',12,3)+
  weaponIds.map((id,i)=>{
   const qty=state.weaponStock?.[id]??5
   const name=`${weaponNames[id]} · ${qty} left`
   const attrs=active&&qty?`role="button" tabindex="0" aria-label="Throw ${name}"`:`role="img" aria-label="${name}"`
   return `<g data-weapon="${id}" ${attrs} transform="translate(${104+i*107} 932)">`+
    `<title>${name}</title>`+r(-51,-49,102,99,'#cca077',10,2)+r(-48,-44,96,94,'#f5c68c',9,0)+
    e(0,34,34,8,'#84402244',0)+`<g class="weaponIcon" opacity="${qty?1:.28}">${weapons[id]()}</g>`+
    r(-46,19,42,28,qty?'#385f4c':'#a03737',10,1)+txt(-25,40,qty,qty>99?15:21,'pack',paper)+
    `<g class="resisted">${e(28,26,17,17,'#ae3846',3)+p('M20 18L36 34M20 34L36 18','none',6,paper)}</g></g>`
  }).join('')
}

// Marks a weapon source as resisted and disables it for accessibility.
function markResisted(source){
 source.classList.add('immune')
 source.setAttribute('aria-disabled','true')
 source.setAttribute('aria-label',source.dataset.weapon+' — walang epekto')
}
// A throw travels in the outer SVG, even when the street and cabinet use
// different transforms in portrait mode. The preview uses the same controls.
function weaponControls(svg,{getHaunt,onWin,onChange,onThrow}){
 let held=null,projectile=null,impact=null,timer
 // Converts client coordinates into the outer SVG's local coordinate system.
 const point=(x,y)=>new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse())
 // Returns the SVG-local center point of an element's bounding box.
 const center=el=>{
  const box=el.getBoundingClientRect()
  return point(box.x+box.width/2,box.y+box.height/2)
 }
 // Returns the current apparition element, if present.
 const target=()=>svg.querySelector('.apparition')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 // Only the contents change when a visitor arrives. Keep the drawer open
 // across that change and while a weapon has captured the pointer.
 // Updates the weapon drawer aria-expanded state without rebuilding the rack.
 function expand(open){
  svg.querySelector('#weaponDrawer')?.setAttribute('aria-expanded',String(open))
 }
 svg.addEventListener('pointerover',event=>{
  if(event.pointerType==='mouse'&&!event.buttons&&event.target.closest('#weaponDrawer'))expand(true)
 })
 svg.addEventListener('pointerout',event=>{
  const shelf=event.target.closest('#defenseShelf')
  if(shelf&&event.pointerType==='mouse'&&!held&&!shelf.contains(event.relatedTarget))expand(false)
 })
 document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#defenseShelf'))expand(false)
 },true)
 svg.addEventListener('click',event=>{
  if(event.target.closest('#weaponDrawer'))expand(true)
 })
 svg.addEventListener('focusout',event=>{
  const shelf=event.target.closest('#defenseShelf')
  if(shelf&&!shelf.contains(event.relatedTarget)&&!held)expand(false)
 })
 // Cancels pending throw timers and removes any projectile, impact and held marker.
 function clear(){
  clearTimeout(timer)
  held?.source.classList.remove('held')
  projectile?.remove()
  impact?.remove()
  held=projectile=impact=null
 }
 // Appends a temporary presentation-only SVG group and returns it.
 function layer(body){
  const node=document.createElementNS(svg.namespaceURI,'g')
  node.setAttribute('pointer-events','none')
  node.innerHTML=body
  svg.append(node)
  return node
 }
 // Returns a throwable weapon source under the event target, or null if busy or immune.
 function available(event){
  const source=event.target.closest('[data-weapon][role="button"]')
  if(source&&!held&&!projectile&&!impact&&!source.classList.contains('immune')&&target())return source
 }
 // Animates a weapon throw, resolves the hit against the haunt and calls callbacks.
 function throwAt(source,from){
  const id=source.dataset.weapon,visitor=target()
  const keyboard=document.activeElement===source
  const to=center(visitor),arc=Math.max(95,Math.abs(to.y-from.y)*.42)
  onThrow?.(id)
  const duration=reduced.matches?0:440
  projectile=layer(`<g class="flyingWeapon">${weapons[id]()}</g>`)
  projectile.setAttribute('transform',`translate(${to.x} ${to.y})`)
  if(duration){
   const frames=Array.from({length:17},(_,i)=>{
    const t=i/16,dx=(from.x-to.x)*(1-t),dy=(from.y-to.y)*(1-t)-4*arc*t*(1-t)
    return {transform:`translate(${dx}px,${dy}px) rotate(${t*360}deg) scale(${1+.45*Math.sin(t*Math.PI)})`}
   })
   projectile.firstChild.animate(frames,{duration})
  }
  timer=setTimeout(()=>{
   clear()
   if(visitor!==target())return
   const haunt=getHaunt()
   const success=id===haunt.weakness
   const defeated=success&&(haunt.hits??0)+1>=(haunt.level??1)
   const color=success?'#ffec91':'#e1b5ff'
   impact=layer(`<g class="impact">${e(0,0,86,86,success?'#ffdf6a66':'#8949ff55',6)}${
    many(12,i=>g(0,0,p('M0 -100L-7 -128L0 -146L7 -128Z',color,0),`rotate(${i*30})`))}</g>`+
    (defeated?'':txt(0,20,success?'Tinamaan!':'Walang epekto!',35,'pack',paper,'#451d52',8)))
   const pos=center(visitor)
   impact.setAttribute('transform',`translate(${pos.x} ${pos.y})`)
   impact.setAttribute('stroke',color)
   if(defeated){
    visitor.classList.add('banished')
    svg.querySelector('.hauntSpeech').style.visibility='hidden'
   }else if(success){
    haunt.hits=(haunt.hits??0)+1
    if(Math.random()<.5)haunt.weakness=chooseWeakness(id)
    haunt.resisted=[]
    onChange(true)
    if(!reduced.matches)visitor.animate([{transform:'translateY(-16px) rotate(-5deg)',filter:'brightness(2.5)'},{transform:'none',filter:'brightness(1)'}],380)
   }else{
    haunt.resisted.push(id)
    onChange(false)
   }
   if(keyboard&&!defeated){
    expand(true)
    const options=svg.querySelectorAll('[data-weapon][role="button"]:not(.immune)')
    const next=[...options].find(el=>el.dataset.weapon===id)||options[0]||svg.querySelector('#weaponDrawer')
    next.focus({preventScroll:true})
   }
   timer=setTimeout(async()=>{
    // Even a quick first hit should let the frightened customer finish running.
    const run=defeated&&svg.querySelector('.panicRun')?.getAnimations()[0]
    if(run?.playState==='running')await run.finished.catch(()=>{})
    if(visitor!==target())return
    clear()
    if(defeated)onWin()
   },defeated?(reduced.matches?120:610):800)
  },duration)
 }
 svg.addEventListener('pointerdown',event=>{
  const source=available(event)
  if(!source||!event.isPrimary||event.button!==0)return
  source.setPointerCapture(event.pointerId)
  held={source,pointer:event.pointerId,x:event.clientX,y:event.clientY}
 })
 svg.addEventListener('pointermove',event=>{
  if(!held||held.pointer!==event.pointerId)return
  const {source,x,y}=held
  if(!projectile&&Math.hypot(event.clientX-x,event.clientY-y)<5)return
  if(!projectile){
   source.classList.add('held')
   projectile=layer(weapons[source.dataset.weapon]())
  }
  const pt=point(event.clientX,event.clientY)
  projectile.setAttribute('transform',`translate(${pt.x} ${pt.y-20}) scale(1.15)`)
 })
 // Ends a pointer throw on release, cancel or lost capture; throws only on a valid release.
 function release(event){
  if(!held||held.pointer!==event.pointerId)return
  const {source,x,y}=held
  const moved=Math.hypot(event.clientX-x,event.clientY-y)>6
  clear()
  if(event.type!=='pointerup'||!target()||moved&&event.clientY>y-18)return
  throwAt(source,moved?point(event.clientX,event.clientY):center(source))
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,release)
 svg.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&event.target.closest('#defenseShelf')){
   expand(false)
   svg.querySelector('#weaponDrawer').focus()
   return
  }
  if(event.target.id==='weaponDrawer'&&['Enter',' '].includes(event.key)){
   event.preventDefault()
   expand(event.target.getAttribute('aria-expanded')!=='true')
   return
  }
  const source=available(event)
  if(!source||!['Enter',' '].includes(event.key)||event.repeat)return
  event.preventDefault()
  throwAt(source,center(source))
 })
 return {clear,busy:()=>!!(held||projectile||impact)}
}
