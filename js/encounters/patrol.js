// A dispatched Tanod finishes the assignment even if the contract expires
// at midnight. Keep the phase on the incident so saving never repeats a loss.
const activePatrol=()=>state.walkout?.patrol||state.threat?.patrol

// Keep the queue intact during arrival so table guests don't replay their
// escape when the patrol appears. Robber goods are still reserved on
// the tray at this point; do not book a theft or a sale.
function dispatchTanod(incident,kind,id){
 const patrol=incident.patrol={kind,id,stage:'arrival',left:2,exitLeft:!!pick(2)}
 if(kind==='fight'){
  patrol.shopper=state.line[0]
 }else{
  if(kind==='robber'){
   incident.loot=state.tray.slice()
   patrol.left=applicants[id].speed
  }
  resetHauntScene()
 }
 state.order=[]
 state.tray=[]
 clearBundle()
 if(zoom.open)zoom.close()
 setRoom(false)
 hideDock()
 render()
 customerVoice.stopRumble()
 customerVoice.whistle()
}

// Advance on the same active-play clock as the incident. CSS only draws
// movement; skipped frames and reduced motion cannot block the next customer.
function tickPatrol(elapsed){
 const patrol=activePatrol()
 patrol.left-=elapsed
 while(patrol.left<=0){
  if(patrol.stage==='arrival'){
   customerVoice.stopEncounter()
   if(state.walkout){
    state.line=[]
    delete state.walkout.witnesses
   }
   patrol.stage='stop'
   patrol.left+=3
  }else if(patrol.stage==='stop'&&patrol.kind==='holdaper'){
   patrol.stage='backup'
   patrol.left+=2
  }else if(patrol.stage!=='escort'){
   patrol.stage='escort'
   patrol.left+=3
  }else{
   delete state.threat
   delete state.walkout
   delete state.afterFight
   delete state.arrivalWait
   delete state.joinIn
   delete state.followers
   delete state.patience
   clearMessage()
   if(state.open&&(state.displayed.some(Boolean)||acceptingAcash()))next()
   return render()
  }
 }
 render()
}

// Use the same waist-up view as a regular counter walkout. The street's
// opening clips the lower torso at the sill, even through gaps in the mesh.
function patrolWalker(art,role){
 return `<g class="${role}"><g class="footsteps">${art}</g></g>`
}

// Right-facing profile with one eye, a projecting mask, a hood and a
// swinging gloved hand. Keep the front-facing pose for the demand only.
function walkingHoldaper(){
 const line='#282337',coat='#374a61',trim='#637b91'
 return `<g class="holdaperProfile" stroke="${line}">`+
  p('M-54 132Q-54 52 -8 44Q48 44 53 132Z',coat,4,line)+
  p('M34 76L40 111','none',4,paper)+
  `<g class="swing">${r(-33,82,37,75,coat,17,4)+r(-35,137,41,31,'#393245',13,3)+
    p('M-30 116H-2','none',4,trim)+p('M-23 154V163M-13 154V163','none',3,trim)}</g>`+
  p('M-72 51Q-90 -99 -9 -106Q66 -111 72 -26L53 58Q-31 78 -72 51Z',coat,5,line)+
  p('M-62 -28Q-47 -96 3 -91','none',5,trim)+
  p('M5 23Q-1 -50 43 -59Q65 -60 67 -12L79 0L66 17Z','#c37c56',4,line)+
  e(47,-18,13,15,paper,3)+e(53,-15,6,9,line,0)+
  p('M31 -37Q47 -42 61 -30','none',5,line)+
  p('M4 -8Q44 12 72 -6L81 4Q77 62 35 64L-5 46Z',line,4,line)+
  p('M21 14L55 26M21 30L47 39','none',4,trim)+'</g>'
}
// Keep everyone's position as they turn. Mirror the figures individually
// so both uniform labels remain readable on either exit route.
function patrolEscort(patrol){
 const {kind,id,shopper,exitLeft}=patrol
 const who=kind==='fight'?state:state.threat
 const facing=exitLeft?-1:1
 const profile=person=>g(0,0,walkingCustomer(person.customer,person.look,true)+
  (kind==='fight'?e(47,16,18,18,'#955781',0)+p('M34 16Q47 23 60 16','none',4,'#361d33')+
   g(20,41,r(-14,-6,28,12,'#ffdda3',4,2)+r(-5,-6,10,12,'#e6a369',1,0),'rotate(18)'):''),
   `scale(${facing} 1)`)
 // Keep the head height and eye line consistent through the turn.
 const suspect=patrolWalker(kind==='holdaper'?g(0,0,walkingHoldaper(),`scale(${facing} 1)`):profile(who),'escortedSuspect')
 const group=g(kind==='robber'?876:910,356,patrolWalker(walkingTanod(exitLeft,false,id),'tanodWalker'))+
   (kind==='fight'?g(563,356,patrolWalker(profile(shopper),'escortedShopper')):
    kind==='holdaper'?g(563,356,patrolWalker(walkingTanod(exitLeft,true),'policeOfficer')):'')+
   (kind==='holdaper'?g(736,365,suspect,'scale(1.12)'):g(kind==='robber'?658:736,356,suspect))
 return `<g class="patrolEscort" style="--exit:${facing*1100}px">${group}</g>`
}

// Place the intervention in the same street coordinates in both layouts.
function patrolScene(patrol){
 const {stage,kind,id,shopper}=patrol
 const fight=kind==='fight',robber=kind==='robber',arrival=stage==='arrival'
 const calling=kind==='holdaper'&&stage==='stop'
 const message=arrival?(fight?'Tama na!':'Tigil!'):calling?'Pulis, may holdap!':
  stage==='backup'?'Huli ka!':robber?'Binalik ko na!':'Sumama kayo!'
 const caption=g(738,204,r(-155,-32,310,59,'#fff7d8',19,4)+txt(0,8,message,29,'pack','#24486d'))
 let scene
 if(stage==='escort')scene=patrolEscort(patrol)
 else{
  // Keep the original counter art at its native scale and eye line.
  // Only move sideways to make space when the police arrive.
  const people=fight?(arrival?g(650,370,rumbleCloud(faceTraits(state.customer,state.look).skin,faceTraits(shopper.customer,shopper.look).skin)):
   g(-95,0,customer('bruised',shopper))+g(78,0,customer('bruised',state))):
   `<g class="patrolSuspect">${robber?customer('witness',state.threat):maskedVisitor()}</g>`
  const guardX=robber?876:910
  const guard=arrival?g(guardX,356,`<g class="patrolArrival">${patrolWalker(walkingTanod(true,false,id,true),'tanodWalker')}</g>`):
   counterGuard(guardX,calling?'calling':robber?'relieved':'stern',id)
  const police=stage==='backup'?`<g class="policeArrival">${counterGuard(563,'stern',6,true)}</g>`:''
  const loot=robber&&arrival?`<g class="caughtLoot">${g(662,463,stolenGoods(state.threat),'scale(.67)')}</g>`:''
  scene=guard+police+people+loot+caption
 }
 return `<g class="patrol ${stage}" data-incident="${kind}" role="img" aria-label="${stage==='escort'?'Tanod escort':message}" pointer-events="none">${scene}</g>`
}
