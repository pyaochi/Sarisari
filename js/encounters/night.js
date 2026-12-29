// Night threat visuals: masked holdaper and plain-clothes robber visitors, the
// holdaper countdown bar, threat scenes, stolen loot graphics and the robber
// escape animation. Depends on art/customer helpers, state.threat and customer
// walking helpers. Entry points: updateCountdown (events.js, render.js),
// threatScene/threatVisitor (layout.js), theftResult/robberRun (events.js).
const demandSeconds=10,escapeSeconds=2
// Updates the holdaper demand bar width/color and bubble countdown class from remaining time.
function updateCountdown(svg,remaining){
 const bubble=svg.querySelector('.threatBubble')
 bubble.classList.toggle('awaitEscape',remaining>demandSeconds)
 if(remaining>demandSeconds||state.threat?.guardId!=null)return
 const bar=svg.querySelector('#demandBar')
 bar.setAttribute('width',260*remaining/demandSeconds)
 bar.setAttribute('fill',remaining<=3?'#ff6f61':'#ff935e')
}
// The holdaper hides behind a hood and mask. The robber wears no disguise.
function maskedVisitor(){
 const line='#362535',skin='#c37c56',coat='#374a61',trim='#637b91'
 // Mirrors a drawing part across the vertical axis using a scale(-1 1) group.
 const both=part=>part+g(0,0,part,'scale(-1 1)')
 const jacket=p('M-108 174Q-116 96 -67 78L-34 68H34L67 78Q116 96 108 174Z',coat,5,line)+
  both(p('M-96 138Q-95 98 -58 91L-20 111M-62 146L-61 173','none',6,trim))+
  p('M0 115V171','none',6,line)+both(p('M27 105L35 144','none',5,paper)+e(35,146,4,7,gold,2))
 const head=e(0,-5,98,103,skin,5)+
  both(e(95,10,15,23,skin,4)+p('M93 4Q105 -4 100 15','none',3,'#894a42'))+
  both(p('M13 -37Q67 -67 87 -39L76 0Q53 27 12 4Z','#6b343a',0)+
   p('M15 -18Q41 -33 70 -33Q71 2 47 4Q24 8 15 -18Z','#fff8df',3,line)+
   e(37,-12,10,14,line,0)+e(33,-15,3,4,paper,0)+
   p('M13 -24Q54 -45 77 -41','none',10,line))+
  p('M-9 10Q-2 1 10 10','none',4,'#894937')
 const disguise=
  p('M-116 81Q-135 -43 -84 -111Q-11 -180 74 -118Q138 -73 116 83L71 97Q107 21 86 -36Q38 -92 0 -94Q-68 -77 -88 -23Q-101 35 -68 97Z',coat,6,line)+
  p('M-108 -32Q-87 -116 -12 -131M51 -118Q104 -88 109 -25','none',6,trim)+
  p('M-97 -10L-63 16L0 6L68 17L97 -11L85 69Q47 111 0 107Q-58 110 -87 62Z','#252336',5,line)+
  both(p('M-75 30L-18 48M-63 55L-17 69','none',4,'#525167'))+
  p('M-7 25V88','none',3,'#625a6b')
 const gloves=both(g(83,154,r(-35,-17,70,40,'#393245',16,4)+
  many(3,j=>r(-32+j*21,-11,23,40,'#53495e',11,3))+
  p('M-23 -6V4M-2 -6V4M19 -6V4','none',3,'#877583')))
 // The hood is drawn on a larger grid than a regular customer's head.
 // Use this same counter pose during the demand and the intervention.
 return g(623,369,`<g class="maskedVisitor" stroke="${line}">${jacket}`+
  `<g class="watchful">${head+disguise}</g>${gloves}</g>`,'scale(.81)')
}
// Returns visitor art: the masked holdaper, or a plain-customer robber who drops the act.
function threatVisitor(threat){
 if(threat.kind!=='robber')return maskedVisitor()
 // The robber arrives as an ordinary customer and only drops the act when taking the item.
 return `<g class="maskedVisitor plainVisitor">${customer('',{customer:threat.customer,look:threat.look})}</g>`
}
const holdapNotes=[20,50,100,200]
// Renders the scene for an active threat: holdaper demand bubble or robber order bubble.
function threatScene(threat,hasCustomer,order){
 const {kind,demand,item}=threat
 const cash=kind==='holdaper'
 // The holdaper's bubble has only his demand and a draining bar, never a number.
 const details=r(-130,112,260,9,'#432432',5,0)+
  '<rect id="demandBar" x="-130" y="112" rx="5" height="9" fill="#ff935e" stroke="none"/>'
 if(!cash){
  // The robber arrives and asks exactly like any ordinary suki: nobody is startled
  // and nobody shouts. Only his payment never comes.
  const bubble=`<g class="threatBubble"><g class="greeting" data-speech="robber">${speech(order??[[item,1]],threat.customer)}</g></g>`
  return threatVisitor(threat)+(order?hit('tray','View customer order',bubble):bubble)
 }
 const holdapBubble=g(877,190,
  `<g class="threatBubble" stroke="#512b34">`+
   p(threat.guardId!=null?'M-154 28Q-154 0 -126 0H126Q154 0 154 28V84Q154 112 126 112H-126Q-154 112 -154 86L-181 90L-154 66Z':
    'M-154 28Q-154 0 -126 0H126Q154 0 154 28V110Q154 138 126 138H-126Q-154 138 -154 110V104L-181 83L-154 84Z','#572937',5,'#ffab74')+
  r(-89,-17,178,37,'#ac4132',18,3)+txt(0,10,'HOLDAPER',21,'pack',paper)+
  `<g data-speech="${kind}">${txt(0,54,'Holdap to,',29,'pack','#fff6e0')+txt(0,88,`akin na ang ${pesos(demand)}`,29,'pack','#fff6e0')}</g>`+
   (threat.guardId==null?details:'')+'</g>')
 // Drag the demanded money from the cabinet onto the holdaper or his bubble.
 return (hasCustomer?`<g class="startled">${customer('scared')}</g>`+customerShout():'')+
  `<g class="holdapDrop" ${threat.guardId==null?'data-id="dropHoldap"':''} role="group" aria-label="Holdaper">`+
  '<rect class="holdapZone" x="520" y="120" width="560" height="450" rx="32" pointer-events="all"/>'+
  '<rect class="holdapGlow" x="520" y="120" width="560" height="450" rx="32" pointer-events="none"/>'+
  threatVisitor(threat)+holdapBubble+'</g>'
}
// Renders the items or sweets stolen by a robber for the getaway result.
function stolenGoods(threat){
 const items=threat.loot
 if(!items)return icon(threat.item)
 const units=trayUnits(items)
 const scale=units.length===1?1:units.length===2?.68:.5
 return units.map(({sweets,v},j)=>{
  const columns=Math.min(3,units.length-3*Math.floor(j/3))
  const x=(j%3-(columns-1)/2)*96*scale
  const y=units.length>3?(j<3?-26:26):0
  return g(x,y,sweets?sweetPouch(sweets):icon(v),`scale(${scale})`)
 }).join('')
}
// Builds the theft result overlay with stolen loot and the loss caption.
function theftResult(threat,loss,result){
 const {kind,item}=threat
 const loot=kind==='robber'?stolenGoods(threat):tenderArt(loss)
 return `<g class="theftResult" role="status" pointer-events="none">`+
   (kind==='robber'?`<g class="snatchedItem">${g(725,600,loot,'scale(.85)')}</g>`:
   `<g class="getaway">${threatVisitor(threat)+g(610,477,loot,'rotate(-12) scale(.85)')}</g>`)+
  g(734,203,r(-201,-36,402,72,'#752937',23,5)+txt(0,10,result,result.length>24?24:30,'pack',paper))+'</g>'
}
// Animates the robber sprinting away with the stolen goods and removes him when done.
function robberRun(svg,threat){
 const street=svg.querySelector('#passers')
 street.innerHTML=`<g class="robberRun"><g class="footsteps">${walkingCustomer(threat.customer,threat.look)}${g(44,113,stolenGoods(threat),'rotate(-18) scale(.65)')}</g></g>`
 const runner=street.firstElementChild
 runner.addEventListener('animationend',event=>{
  if(event.animationName==='robberSprint')runner.remove()
 })
}
