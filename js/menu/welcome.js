// Title/menu screen: animated village backdrop and storefront logo, play and
// continue buttons, store naming dialog, settings/credits/high score dialogs,
// UI size preference, practice-mode scenario setup and the handoff into the shop.
// Loaded last; uses globals from earlier scripts (state, fresh, startShop,
// defs/gardenDefs, art helpers, highScores, customerVoice, reducedMotion,
// practiceKind, action/openTool) only at runtime. Entry points: showTitle
// (session.js, finishStudio), sizeVillage, openPreferences, finishStudio,
// enterShop, villageScene, littleShop, storeLogo. localStorage keys: sari-ui-size
// and the game save key.
// A separate title scene keeps the morning arrival and any saved sale waiting for Play.
// Builds the animated village backdrop SVG, limited to scenery that can reach the viewport.
function villageScene(halfWidth){
 // The village extends far beyond the logo on wide screens. Only build the
 // houses, garden and moving flags that can reach the viewport.
 // Returns how many repeated scenery items fit before halfWidth for a spacing.
 const visible=(count,left,spacing)=>Math.max(0,Math.min(count,Math.ceil((halfWidth-left)/spacing)))
 const cloud=p('M-104 10Q-111 -18 -71 -16C-68 -45 -39 -50 -23 -35C-1 -90 65 -64 61 -21Q99 -34 111 5Q116 18 91 18H-88Q-104 18 -104 10Z','#fffde9',0)
 const sky=grad('morning','#81d5e3','#bcefe5','#fff2bf',true)+
  r(-2400,-190,4800,770,'url(#morning)',0,0)+
  g(195,-174,e(0,0,95,95,'#fff7c950',0)+e(0,0,66,66,'#fff4b5',0))+
  `<g class="cloudBank">${g(-280,-98,cloud,'scale(1.4)')+g(116,-131,cloud,'scale(.72)')+
   many(15,j=>g(j*235-1680,80+j*139%290,cloud,`scale(${.52+j%5*.21})`))}</g>`+
  many(23,j=>e(-1650+j*150,538,177,117+j*37%109,'#8fc7a5',0))+
  many(24,j=>e(-1720+j*150,546,121,94+j*73%78,'#86b488',0))
 const lane=r(-2400,550,4800,1800,'#b7d982',0,0)+
  p('M-2400 529Q-1300 485 -580 543T620 545T2400 526V579H-2400Z','#e9d397',0)+
  p('M-148 556Q-219 789 -1410 1930H1410Q196 783 150 556Z','#f6d69e',0)+
  many(85,j=>e((j%2?1:-1)*(110+j*83%913),570+j*97%508,6+j%7*4,3+j%3,'#ffedb585',0))
 const street=many(2,s=>g(0,0,
  many(visible(5,190,340),j=>g(361+j*340,j%2*8,
   tree(235,285,1.29)+house(5,421,.88,(j+s)%2?'#74adac':'#db8b6a',j%2?'#fff5cc':'#ffe2ae')+
   (j?'':tree(-26,317,1.16))))+
  many(visible(20,210,66),j=>sprig('moss',285+j*66,558+j*37%20,.69+j%3*.1))+
  many(visible(21,350,44),j=>g(371+j*44,541,p('M-18 75V-30L0 -50L18 -30V75Z','#ffebc0',2,'#bb815a')+e(0,-2,3,3,'#ae805a',0)))+
  board(348,547,950,16)+board(348,587,950,16)+
  many(visible(14,174,112),j=>sprig('blooms',310+j*112,636+j*13%50,1.04+j%4*.15,j*21%56-28))+
  many(27,j=>294+j*53%810>halfWidth+28?'':g(294+j*53%810,701+j*59%312,flower(0,0,.5+j%4*.16)+p('M-14 8l-9 -11M-13 6l-1 -14','none',4,'#79af5a'))),
  s?'scale(-1 1)':''))
 const flags=many(2,s=>g(0,0,
  p('M0 -108Q125 -102 226 -19Q579 276 1090 -116','none',4,'#98704c')+
  many(3,j=>g(35+j*67,-104+j*12+j*j*6,
   p('M-24 0H24L0 48Z',['#ffe27b','#5bb7ac','#fc9390'][j],3,'#a77755'),`rotate(${9+j*12})`))+
  many(11,j=>{
   const t=(j+.85)/12,x=226+706*t+158*t*t,y=-19+590*t-687*t*t
   if(x>halfWidth+78)return ''
   return g(x,y,`<g class="bunting" style="animation-delay:-${j*.4}s">`+
    p('M-26 0H26L0 62Z',['#fc9390','#ffe27b','#5bb7ac','#fff5cc'][j%4],3,'#a77755')+
    p('M-20 5H20','none',3,'#fff5c9')+'</g>',`rotate(${Math.atan2(590-1374*t,706+316*t)*180/Math.PI})`)
  }),s?'scale(-1 1)':''))
 const foreground=many(2,s=>g(0,0,
  many(visible(8,193,113),j=>g(377+j*113,946-100*Math.sin(j*.45),
   sprig('moss',0,0,1.95)+sprig('blooms',0,-33,1.52,j%2?19:-18)+
   sprig('rose',-38,-66,1.25)+sprig('petal',45,-91,1.35)+sprig('leaf',-8,-91,1.5,-34))),
  s?'scale(-1 1)':''))
 const gardenPath=many(2,s=>g(0,0,many(7,j=>g(327+j*14,1020+j*79,
  sprig('blooms',0,0,1.3,j*37)+sprig('rose',-55,-21)+
  e(-184,j*31%60,36,9,'#ffe5ae',0))),s?'scale(-1 1)':''))
 return sky+lane+street+flags+gardenPath+foreground
}
// Draws the title-screen storefront illustration with awning, mascot cat and garden.
function littleShop(){
 const wood=board(-296,301,592,329,'url(#cabinet)')+
  r(-271,327,542,215,'#a26848',5,5)+board(-274,419,548,12,'#784535')+
  many(2,j=>g(j?184:-184,0,
   r(-74,330,148,201,'url(#bars)',3,1)+
   many(2,k=>g(k*71-35,378,packet(j*2+k),'scale(.55)'))+
   board(-80,421,160,13)+
   (j?many(4,k=>g(k*35-53,487,bottle([13,14,15,17][k]),'scale(.59)')):
    g(-35,484,jar(4),'scale(.60)')+g(35,484,jar(6),'scale(.6)'))+
   board(-83,328,12,201,'url(#beam)')+board(71,328,12,201,'url(#beam)')))+
  board(-308,524,616,31)+board(-297,553,594,70)+
  many(13,j=>p(`M${j*45-270} 560v55`,'none',2,'#bb7a47'))+
  board(-303,615,606,21,'#c78151')+sprig('paw',0,588,.91)
 const awning=board(-280,243,560,41,'#b77551')+
  many(10,j=>{
   const x=-270+j*54,dx=270-330+j*12
   return g(x,250,p(`M0 0H54L${dx+66} 68Q${dx+33} 108 ${dx} 68Z`,j%2?'#fff4d4':'#f78f79',4)+
    p(`M${dx+7} 67Q${dx+33} 92 ${dx+59} 67`,'none',4,j%2?'#ffda9a':'#ffd6a6')+
    p(`M4 8H50`,'none',5,'#fff3cd88'))
  })+board(-276,233,552,20,'#e89d5e')
 const mascot=g(0,452,
  tabbyTail('M-27 56Q-66 60 -66 28Q-66 13 -75 7',12)+
  p('M-42 52Q-41 7 0 12Q44 9 42 52Q0 62 -42 52Z',tabby.coat,3)+
  p('M-21 54Q-20 26 0 26Q21 26 21 54Q0 57 -21 54Z',tabby.white,0)+
  `<g class="catHead">${catFace(true)}</g>`+
  e(-32,54,15,11,tabby.white,3)+p('M-37 57v6M-29 57v6','none',1.8)+
  `<g class="wavePaw">${p('M27 51Q20 35 28 11C30 -6 56 -5 56 14Q55 37 45 52Q35 59 27 51Z',tabby.coat,3)+
   p('M26 30Q24 3 41 3Q58 2 53 28Q41 36 26 30Z',tabby.white,0)+
   e(40,22,8,6,'#ed8c80',0)+many(3,j=>e(33+j*7,j===1?9:12,2.6,3,'#ed8c80',0))}</g>`,'scale(1.46)')+
  g(75,374,`<g class="lovePuff">${heart(0,0,.7)}</g>`)
 const garden=many(2,s=>g(0,0,
  sprig('vine',290,301,.93,-4)+sprig('blooms',254,243,1.08,15)+
  sprig('petal',278,210,1.05)+sprig('bud',204,227,.97)+
  g(272,575,p('M-47 -4H47L34 65Q0 76 -34 65Z','#e8855c',4)+
   r(-55,-15,110,23,'#ffb682',8,4)+sprig('paw',0,37,.68)+
   many(7,j=>sprig('leaf',0,-11,1.4+j%3*.56,j*26-78))+
   sprig('blooms',0,-39,.94)+sprig('rose',-27,-67,1.12)+sprig('petal',27,-60,1.17)+sprig('petal',7,-31,.91)),
  s?'scale(-1 1)':''))
 return e(0,635,364,29,'#93582742',0)+wood+mascot+awning+garden
}
// Draws the layered Sari-Sari STORE title logo with ribbons and sparkles.
function storeLogo(){
 // Draws one styled script word of the Sari-Sari logo text.
 const word=(y,fill,stroke,weight)=>txt(0,y,'Sari-Sari',128,'script',fill,stroke,weight)
 const ribbon=many(2,s=>g(0,0,p('M117 187L202 196L178 221L194 247L121 234Z','#438774',4)+p('M116 231L148 223L130 244Z','#295e55',3),s?'scale(-1 1)':''))
 return `<g class="titleLogo">`+word(150,'#915234','#6c4236',29)+word(142,'#fff1bc','#6c4236',27)+
  word(142,'#ad4c34','#fff1c4',17)+word(138,'#ec7754','none',0)+
  ribbon+p('M-150 178Q0 164 150 178L145 233Q0 221 -145 233Z','#68b69a',5)+
  p('M-142 185Q0 172 142 185','none',3,'#bee7c0')+
  txt(0,215,'S T O R E',40,'pack',paper,ink,4)+
  [-1,1].map(s=>sprig('petal',s*117,203,.79)+
   g(s*288,127,`<g class="sparkle">${p('M0 -27Q4 -4 20 0Q4 4 0 27Q-4 4 -20 0Q-4 -4 0 -27Z','#ffe580',3)}</g>`)+
   sprig('glint',s*312,88,1.02)).join('')+'</g>'
}
const intro=document.querySelector('#intro')
const village=document.querySelector('#village')
const playButton=document.querySelector('#play'),continueButton=document.querySelector('#continue')
const shopName=document.querySelector('#shopName')
const namingDialog=document.querySelector('#shopNaming')
const shopIntro=document.querySelector('#shopIntro')
shopIntro.onclose=resetClockTimer
// Borrow Lola's opening stationery and restore it for a future new game.
// Wait for handover so refunded sales never earn the final letter.
function showFinalLetter(){
 if(nextLevelGoal()!==finalGoal||levelSales()<finalGoal.sales||totalCash()<finalGoal.cash||
    state.pendingSale||state.feedback||state.acashVisit?.stage==='payout'||state.handover||
    state.payment||state.riderPayment||state.threat||state.haunt||state.walkout||gameView.inert||shopIntro.open)return
 const story=shopIntro.querySelector('#introStory'),button=shopIntro.querySelector('button')
 const original=story.innerHTML
 story.replaceChildren(document.querySelector('#finalLetter').content.cloneNode(true))
 button.textContent='Keep playing'
 shopIntro.addEventListener('close',()=>{
  story.innerHTML=original
  button.textContent='Close'
 },{once:true})
 shopIntro.showModal()
 shopIntro.scrollTop=0
 state.readFinalLetter=true
 pauseClock()
}
shopName.oninput=()=>shopName.setCustomValidity('')
// Rebuilds the village SVG when the intro aspect ratio changes its visible half-width.
function sizeVillage(){
 const scenery=document.querySelector('#scenery')
 if(!scenery)return
 // A 720 × 900 stage fits inside the screen with the landscape visible on either side.
 const halfWidth=Math.max(360,Math.ceil(5*intro.clientWidth/intro.clientHeight)*90)
 if(Number(scenery.dataset.width)===halfWidth)return
 scenery.dataset.width=halfWidth
 scenery.innerHTML=villageScene(halfWidth)
}
const villageSize=new ResizeObserver(sizeVillage)
// Shows the title screen: restores play/continue visibility, remembers best score and redraws village.
function showTitle(){
 const saved=localStorage.getItem(saveKey)!==null
 playButton.disabled=saved
 playButton.hidden=saved
 if(saved)highScores.remember()
 continueButton.disabled=!saved
 continueButton.hidden=!saved
 document.title=state.storeName?`${state.storeName} Sari-Sari Store`:'Sari-Sari Store'
 intro.hidden=false
 village.innerHTML=defs+gardenDefs+'<g id="scenery"></g>'+littleShop()+storeLogo()
 sizeVillage()
 villageSize.observe(intro)
}
const studio=document.querySelector('#studio')
let stopStudioChirp
// Removes the intro studio splash, reveals the title and opens High Scores if requested by hash.
function finishStudio(){
 if(!studio.isConnected)return
 stopStudioChirp?.()
 studio.remove()
 showTitle()
 if(location.hash==='#scores')document.querySelector('#scores').click()
}
setTimeout(finishStudio,reducedMotion.matches?1400:3400)
const preferences=document.querySelector('#preferences')
const uiSize=preferences.querySelector('#uiSize')
// Applies the chosen UI scale percent to CSS and updates its output label.
function applySize(){
 const percent=uiSize.valueAsNumber
 document.documentElement.style.setProperty('--uiSize',percent/100)
 document.documentElement.classList.toggle('largeCalc',percent>100)
 preferences.querySelector('output[for="uiSize"]').value=percent+'%'
}
uiSize.value=localStorage.getItem('sari-ui-size')??100
applySize()
uiSize.oninput=()=>{
 applySize()
 localStorage.setItem('sari-ui-size',uiSize.value)
}
document.querySelector('#resetSizes').onclick=()=>{
 uiSize.value=100
 uiSize.oninput()
}
// Opens the menu dialog showing the section for the given title (Settings, Credits or High Scores).
function openPreferences(title){
 document.querySelector('#menuTitle').textContent=title
 document.querySelector('#soundControls').hidden=title!=='Settings'
 document.querySelector('#attribution').hidden=title!=='Credits'
 document.querySelector('#scoreBoard').hidden=title!=='High Scores'
 preferences.showModal()
}
document.querySelector('#settings').onclick=()=>openPreferences('Settings')
document.querySelector('#scores').onclick=()=>{
 openPreferences('High Scores')
 highScores.show()
}
document.querySelector('#credits').onclick=()=>openPreferences('Credits')
document.querySelector('#seeUpdates').onclick=()=>{
 const updates=document.querySelector('#futureUpdates')
 updates.showModal()
 updates.querySelector('.updateIdeas').scrollTop=0
}
document.querySelector('#dismissMenu').onclick=()=>preferences.close()
preferences.addEventListener('click',event=>{
 const b=preferences.getBoundingClientRect()
 if(event.target===preferences&&(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom))preferences.close()
})
playButton.onclick=()=>namingDialog.showModal()
document.querySelector('#cancelName').onclick=()=>namingDialog.close()
namingDialog.querySelector('form').onsubmit=event=>{
 event.preventDefault()
 const name=shopName.value.trim().replace(/\s+/g,' ')
 if(!name){
  shopName.setCustomValidity('Enter your store name to play.')
  shopName.reportValidity()
  return
 }
 state.storeName=name
 namingDialog.close()
 enterShop()
 pauseClock()
 shopIntro.showModal()
 shopIntro.scrollTop=0
}
continueButton.onclick=enterShop
// Leaves the title screen, stops the resize observer and starts the shop with the current state.
function enterShop(){
 document.title=state.storeName?`${state.storeName} Sari-Sari Store`:'Sari-Sari Store'
 villageSize.disconnect()
 intro.hidden=true
 village.replaceChildren()
 startShop()
}

// Practice uses the same shop, purchase and checkout handlers as a normal save.
const upgradePractice=['upgrades','register','mesh','bills','acash','acashqr','acashscan','acashsend','acashload','acashin','tanod'].includes(practiceKind)
const weatherPractice=new Map([['sunny',1],['summer',31],['windy',62],['rainy',90],['bagyo',91]])
if(weatherPractice.has(practiceKind)||upgradePractice||[...hauntKinds,'robber','holdaper'].includes(practiceKind)){
 studio.remove()
 state=fresh()
 state.storeName='Mang Kanor'
 state.open=true
 state.day=2
 state.bags=20
 state.plastic=20
 for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]){
  state.layout[i<4?i:i+4]=i
  state.stock[i]=state.displayed[i]=5
 }
 if(weatherPractice.has(practiceKind)){
  state.day=weatherPractice.get(practiceKind)
  state.minute=630
  if(practiceKind==='bagyo')state.stormDay=state.day
  state.stock[iceId]=state.displayed[iceId]=5
  if(new URLSearchParams(location.search).get('street')==='1'){
   gameView.classList.add('streetPreview')
   state.arrivalWait=999
  }else if(practiceKind==='summer')state.order=[[13,1],[iceId,1],[16,1]]
 }else if(upgradePractice){
  state.level=registerLevel
  state.cash=6000
  state.minute=600
  if(practiceKind==='acash'){
   state.level=acashLevel
   state.hasAcash=true
   state.acashVisit=acashRequest('out',200)
  }else if(practiceKind==='acashqr'||practiceKind==='acashscan'){
   state.level=acashLevel
   state.hasAcash=true
   state.acash=1000
   if(practiceKind==='acashscan'){
    state.patience=60
    state.order=[[0,1]]
    state.tray=[0]
    state.qrOffer=newAcashNumber(state.acashNumber)
   }
  }else if(practiceKind==='acashsend'){
   state.level=acashLevel
   state.hasAcash=true
   state.acash=1000
   state.patience=60
   state.acashVisit={...acashRequest('send',200),number:newAcashNumber(state.acashNumber)}
   rememberAcashCustomer(state.acashVisit.number)
  }else if(practiceKind==='acashload'||practiceKind==='acashin'){
   const kind=practiceKind==='acashload'?'load':'in'
   state.level=acashLevel
   state.hasAcash=true
   state.acash=1000
   state.patience=60
   state.acashVisit={...acashRequest(kind,kind==='load'?100:200),number:newAcashNumber(state.acashNumber)}
   rememberAcashCustomer(state.acashVisit.number)
  }else if(practiceKind==='bills'){
   state.hasRegister=true
   for(let day=1;day<=30;day++){
    state.day=day
    const lit=[0,180,270,360,420,540][(day-1)%6]
    state.lightsOn=true
    meterPower(lit)
    state.lightsOn=false
    meterPower(12*60-lit)
    closePowerDay()
   }
   state.day=31
   state.lightsOn=true
   state.minute=540
  }else if(practiceKind==='register'||practiceKind==='tanod'){
   state.hasRegister=practiceKind==='register'
   state.order=[[0,2]]
   state.tray=[0,0]
   state.payment=50
   }else if(practiceKind==='mesh'){
    state.level=milestones.length+1
    state.hasFridge=true
    state.meshUpgrades=shelfCosts.length
    const extras=goods.flatMap((_,i)=>i>=17&&!isCold(i)&&canOrder(i)?[i]:[])
   state.extra=extras
   for(const i of state.extra){
    const hook=isSnack(i)?state.layout.slice(0,hookCount).indexOf(null):-1
    if(hook>=0)state.layout[hook]=i
    else state.layout.push(i)
    state.stock[i]=state.displayed[i]=5
   }
   state.stock[iceId]=state.displayed[iceId]=5
   state.order=[[state.extra[0],1]]
  }else state.open=false
 }else{
  const human=['robber','holdaper'].includes(practiceKind)
  state.minute=human?1230:90
  state.nightPlan={night:human?2:1,kind:practiceKind,at:human?1230:1533+pick(8)}
  if(practiceKind==='robber')state.arrivalWait=1
  else if(human)state.order=[[0,1]]
  else state.arrivalWait=1+pick(8)
 }
 state.stockedIds=stockedProducts()
 enterShop()
 if(practiceKind==='tanod')action('sell')
 if(practiceKind==='upgrades')openTool('upgrades')
 if(practiceKind==='upgrades'&&new URLSearchParams(location.search).has('fridge')){
  const scenario=document.createElement('script')
  scenario.src='tests/refrigerator/scenario.js'
  document.body.append(scenario)
 }
}
stopStudioChirp=customerVoice.studioChirp(studio)
