// Ambient street life drawn as silhouettes inside #streetLife (street layer,
// behind #visitors, #passers and the storefront): timed neighbor visits (chat,
// play, sweep, drinks), crossing pedestrians, a rain walker, summer ball
// players, and the audio cue for street voices.
// Exposes one global: neighborhoodLife = {sync}. sync() is called from
// render(), clock rollover (advanceClock) and every state refresh; it reads
// state, minutes(), weather(), wetDay(), hauntOmen and reducedMotion.
// Rendering is cached on street.dataset (period/change/walk/activity), so
// existing walkers and visits keep running while unrelated layers redraw.
// Load order: after weather.js/art.js/voices and before layout.js/render.js;
// uses p/e/g/r/many, pick, state and minutes at call time, and CSS in
// css/world/neighborhood.css plus weather.css.
// The street has its own layers so a sky update or a sale never restarts a walk.
const neighborhoodLife=(()=>{
 // Wrap art in a group carrying the given CSS class.
 const block=(cls,art)=>`<g class="${cls}">${art}</g>`
 // Filled currentColor path for street silhouettes.
 const silhouette=d=>p(d,'currentColor',0)
 // Stroked currentColor path for limbs and line details.
 const stroke=(d,w=6)=>p(d,'none',w,'currentColor')
 // Filled currentColor dot/ellipse for heads, hands and balls.
 const dot=(x,y,w,h=w)=>e(x,y,w,h,'currentColor',0)
 // Soft ground shadow ellipse; w is the half-width.
 const shadow=w=>e(0,0,w,3.5,'#241e3455',0)
 // Articulated arm raising a glass for the 'drinks' visit pose; joints animate through CSS.
 function drinkingArm(){
  // Keep each joint at its group's local origin, including on the mirrored figure.
  const glass=block('streetGlass',silhouette('M-5 -12H5L4 3H-4Z')+dot(0,0,3.5))
  const forearm=block('streetForearm',stroke('M0 0L17 -5')+g(17,-5,glass))
  return g(5,-61,block('raiseGlass',stroke('M0 0L12 14')+dot(12,14,3)+g(12,14,forearm)))
 }
 // Build one silhouette neighbor in a pose (walk, carry, sip, sweep, play) with a hair variant; reused by walkers, visits and weather props.
 function person(pose,hair='short'){
  const walking=pose==='walk'||pose==='carry',sitting=pose==='sip',playing=pose==='play'
  const head=dot(0,-84,10,12)+silhouette('M8 -88L13 -81L8 -80Z')+
   (hair==='bun'?dot(-9,-94,6):hair==='pony'?silhouette('M-6 -92Q-18 -100 -18 -82L-23 -71Q-8 -74 -6 -92'):
    hair==='cap'?silhouette('M-11 -87Q-10 -104 9 -92L18 -88Z'):silhouette('M-11 -84L-12 -94L-6 -92L-7 -97Q9 -101 10 -88Z'))
  const body=stroke('M0 -75V-66',8)+silhouette('M-12 -38L-11 -61Q-10 -73 3 -71Q13 -69 12 -53L13 -36Z')
  const leg=stroke('M-3 -39L1 -19L-2 -4L6 -3',8)
  const legs=sitting?stroke('M-5 -40L25 -36L27 -4L35 -3M-6 -40L17 -35L12 -4L20 -3',9):
   walking?block('streetLeg',leg)+block('streetLeg opposite',leg):
   stroke('M-6 -39L-11 -4L-5 -3M6 -39L11 -4L17 -3',8)
  const arms=pose==='carry'?stroke('M3 -62L12 -47L27 -50M-4 -62L-16 -52L-17 -43'):
   pose==='sweep'?block('walis',stroke('M-4 -62L9 -49L23 -57M6 -61L12 -41L26 -42')+
    stroke('M17 -78L32 -19',3)+silhouette('M29 -25L36 -26L53 -3L26 -1Z')+
    stroke('M32 -17L22 -1M37 -17L56 -3',2)):
   walking?['',' opposite'].map(side=>block('streetArm'+side,stroke('M0 -62L-1 -46L5 -32'))).join(''):
   sitting?stroke('M-4 -62L5 -44L25 -39')+drinkingArm():
   playing?block('catchBall',stroke('M0 -62L17 -49L35 -58M4 -58L15 -43L33 -49')):
   stroke('M-6 -64L-21 -48L-9 -39')+block('streetGesture',stroke('M7 -62L17 -49L31 -65')+dot(32,-67,4))
  return legs+block('streetTorso',body+arms+block('streetHead',head))
 }
 // Random pedestrian walking across the street (.streetWalk) with random side, speed, hair and scale; inserted into .pedestrians.
 function walker(){
  const left=pick(2),speed=18+pick(8)
  const hair=['short','bun','pony','cap'][pick(4)]
  const art=shadow(22)+block('streetBob',person('walk',hair))
  return `<g transform="translate(${left?1440:0} 490) scale(${left?-1:1} 1)">
   <g class="streetWalk" style="--walkTime:${speed}s;--step:${speed/21}s;--pause:${pick(4)}s">${g(0,0,art,`scale(${.81+pick(17)/100})`)}</g></g>`
 }
 // Folding chair silhouette carried by drinking-visit neighbors.
 const chair=stroke('M-15 -56L-11 -4M-11 -34H12V-4',5)
 // Small table with bottles for the 'drinks' visit pose.
 const table=stroke('M-32 -42H32M-20 -42V-3M20 -42V-3',6)+
  [-6,5].map(x=>g(x,-44,silhouette('M-4 0V-13L-2 -16V-24H2V-16L4 -13V0Z'))).join('')
 // Build a neighbor gathering for kind chat, play, sweep or drinks: each side walks in from home, visits with its own poses/props, then returns.
 function visit(kind){
  const kids=kind==='play',men=kind==='drinks',sweep=kind==='sweep'
  const pose=men?'sip':kind
  const spacing=kids?44:men?55:sweep?0:34
  const neighbors=(sweep?[-1]:[-1,1]).map(side=>{
   const hair=kids?(side===1?'pony':'cap'):men?(side===1?'cap':'short'):(side===1?'pony':'bun')
   const carry=men||sweep||kids&&side===-1
   const walk=block('travelPose',block('faceHome',block('streetBob',person(carry?'carry':'walk',hair))))
   const idle=block('visitPose',kids?block('kidJump',person(pose,hair)):person(pose,hair))
   const props=men?block('carryChair',chair)+(side===-1?block('carryTable',g(55,0,table)):''):
    sweep?block('travelPose',stroke('M12 -76L30 -32',3)+silhouette('M26 -38H33L47 -13H24Z')):
    kids&&side===-1?block('travelPose',dot(28,-50,10)):''
   const size=kids ? .69 : 1
   // Face the meeting point on arrival. Each person returns to their own side.
   return g(side*spacing,0,block('visitRoute',g(0,0,shadow(men?29:21)+props+walk+idle,`scale(${size})`)),`scale(${-side} 1)`)
  }).join('')
  return neighbors+(kids?block('visitPose',block('streetBall',dot(0,0,7))):'')
 }
 // Day schedule [endHour, periodName, allowedActivities] used by sync() to choose street activity from minutes().
 const periods=[
  [5,'late',['quiet']],
  [7,'dawn',['quiet','sweep','sweep']],
  [12,'morning',['chat','play','chat','sweep','sweep']],
  [18,'afternoon',['play','chat','play','sweep']],
  [21,'evening',['drinks','chat','quiet','drinks']],
  [24,'night',['quiet','quiet','drinks','quiet']]
 ]
 // Refresh the street-life layer for the current clock: switch period, spawn visits, rain walker, summer players and walkers on timers, hush everything during a haunt/threat, and update customerVoice.outdoors ambience (activity, danger, door).
 function sync(){
  const street=shop.querySelector('#streetLife')
  if(!street)return
  const [,period,options]=periods.find(([until])=>minutes()<until*60)
  const late=period==='late',night=late||period==='night'
  const now=state.day*1440+minutes()
  const apparition=hauntOmen||!!state.haunt
  const danger=apparition||!!state.threat
  if(window.sarisariPerf&&window.sarisariPerf.lite){
   // Lite mode: no ambient street walkers, visits or loops.
   if(street.firstChild||street.dataset.lite!=='1'){
    street.replaceChildren()
    street.dataset.lite='1'
   }
   street.classList.remove('apparitionApproach')
   street.classList.add('hushed')
   customerVoice.outdoors(now,period,'quiet',danger,doorPosition())
   return
  }
  street.classList.toggle('apparitionApproach',apparition)
  street.classList.toggle('hushed',danger)
  if(danger){
   customerVoice.outdoors(now,period,'quiet',true,doorPosition())
   return
  }
  if(!street.firstChild){
   street.innerHTML='<g class="rainWalk"></g><g class="summerPlayers"></g><g class="neighbors"></g><g class="pedestrians"></g>'
   street.addEventListener('animationend',event=>{
    if(event.animationName==='crossStreet')event.target.parentNode.remove()
    if(event.animationName==='visitRoute')event.target.closest('.streetGathering')?.parentNode?.remove()
   })
  }
  if(street.dataset.period!==period){
   street.dataset.period=period
   street.dataset.change=street.dataset.walk=0
  }
  const neighbors=street.querySelector('.neighbors')
  const rainy=weather()==='Rainy'&&!late&&!night
  const rainWalk=street.querySelector('.rainWalk')
  if(rainy!==!!rainWalk.firstChild){
   // The umbrella shaft passes through the adult's raised hand.
   rainWalk.innerHTML=rainy?g(0,482,shadow(49)+block('streetBob',
    person('carry','bun')+g(27,-92,windUmbrella(),'scale(1.28 1.18)')+
    g(46,0,person('walk','cap'),'scale(.64)')),'scale(.87)'):''
  }
  const summer=weather()==='Summer'&&(period==='morning'||period==='afternoon')
  const players=street.querySelector('.summerPlayers')
  if(summer!==!!players.firstChild){
   // A second game of catch on the left keeps the regular visit route free.
   players.innerHTML=summer?g(631,477,block('streetGathering',
    [-1,1].map(side=>g(side*44,0,shadow(20)+block('kidJump',person('play',side===1?'pony':'cap')),`scale(${-side*.69} .69)`)).join('')+
    block('streetBall',dot(0,0,7)))):''
  }
  if(now>=Number(street.dataset.change)&&(!neighbors.firstChild||reducedMotion.matches)){
   const choices=(summer?[...options,'play','play','play']:options).filter(item=>item==='quiet'||item!==street.dataset.activity)
   const kind=wetDay()?'quiet':choices.length?choices[pick(choices.length)]:options[0]
   const duration=kind==='quiet'?22+pick(15):48+pick(10)
   street.dataset.change=now+duration
   street.dataset.activity=kind
   neighbors.style.setProperty('--visit',duration+'s')
   // Leave the cat's seat clear and keep the neighbors below order bubbles.
   const x=catIsHere()?801+pick(5):842+pick(25)
   const scale=catIsHere() ? .81 : 1
   neighbors.style.setProperty('--distance',`${-980/scale}px`)
   neighbors.innerHTML=kind==='quiet'?'':g(x,kind==='drinks'?484:475,block('streetGathering',visit(kind)),`scale(${pick(2)?scale:-scale} ${scale})`)
  }
  if(now>=Number(street.dataset.walk)){
   const walkers=street.querySelector('.pedestrians')
   if(reducedMotion.matches)walkers.replaceChildren()
   if(!wetDay()&&(!late||pick(5)===0)){
    walkers.insertAdjacentHTML('beforeend',walker())
   }
   street.dataset.walk=now+(night?45+pick(40):period==='evening'?23+pick(12):10+pick(8))
  }
  // Read the animation timeline without forcing style and layout for the entire shop.
  const route=neighbors.querySelector('.visitRoute')
  const progress=route?.getAnimations?.()[0]?.effect?.getComputedTiming().progress
  const active=route&&(reducedMotion.matches||progress>=.2&&progress<.8)
  customerVoice.outdoors(now,period,active?street.dataset.activity:'quiet',danger,doorPosition())
 }
 return {sync}
})()
