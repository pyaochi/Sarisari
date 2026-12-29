// Weather and calendar: seasons, the saved multi-day forecast, customer arrival
// pacing, seasonal order demand, and all weather visuals/rain gear as SVG strings.
// Globals: seasons, monthLengths, yearLength, shopDate, extendOutlook,
// prepareWeather, weather, wetDay, rollWeather, customerDelay, seasonalDemand,
// weatherSky, summerKite, windUmbrella, flyingNeighbor, stormRoof, stormWalker,
// windFlights, summerFlock, sunnyButterflies, swirlingLeaves, flyingSlippers,
// streetWeather, coatColor, umbrellaArm, rainGear.
// Load order: loaded before art.js and before the state/clock scripts; top level
// only defines constants and functions, while state, minutes, pick, categories
// and the SVG helpers are resolved when called after all scripts have loaded.
// prepareWeather/rollWeather mutate state.weatherPlan; rollWeather runs on day
// rollover. Rain gear is emitted only when wetDay() is true.
// Keep the elapsed day as the save's clock; only the calendar wraps each year.
const seasons=['Sunny','Summer','Cold Winds','Rainy']
// Four month lengths (119 days total) make up one shop year.
const monthLengths=[30,31,28,30]
// Total days in a shop year; shopDate() wraps the day counter with it.
const yearLength=monthLengths.reduce((a,b)=>a+b)
// Map an elapsed day number to year, month, date, length and season (wraps each year).
function shopDate(day=state.day||1){
 let date=(day-1)%yearLength+1,month=0
 while(date>monthLengths[month])date-=monthLengths[month++]
 return {year:1+Math.floor((day-1)/yearLength),month:month+1,date,length:monthLengths[month],season:seasons[month]}
}
// The season sets the usual weather. Keep the outlook in the save so opening
// the phone or reloading cannot reroll a spell of rain or cold winds.
function extendOutlook(plan){
 while(plan.days.length<5){
  const day=plan.day+plan.days.length,usual=shopDate(day).season
  if(pick(4)!==0){
   plan.days.push(usual)
   continue
  }
  const alternatives=seasons.filter(kind=>kind!==usual)
  const change=alternatives[pick(alternatives.length)]
  const duration=1+pick(2)
  for(let i=0;i<duration;i++)plan.days.push(change)
  plan.days.push(shopDate(day+duration).season)
 }
}
// Start or reset the saved forecast for this day; a pending stormDay forces Bagyo then Rainy.
function prepareWeather(){
 if(state.weatherPlan?.day===state.day)return
 const storm=state.stormDay===state.day
 state.weatherPlan={day:state.day,days:storm?['Bagyo','Rainy']:[shopDate().season]}
 delete state.stormDay
 extendOutlook(state.weatherPlan)
}
// Today's forecast (plan.days[0]), falling back to the calendar season before a plan exists.
function weather(){
 return state.weatherPlan?.day===state.day?state.weatherPlan.days[0]:shopDate().season
}
// True on Rainy or Bagyo days; switches rain gear, umbrellas, rain visuals and indoor neighbor visits.
const wetDay=()=>['Rainy','Bagyo'].includes(weather())
// Advance the forecast on day rollover; after a Rainy day it may add a Bagyo followed by Rainy.
function rollWeather(){
 const plan=state.weatherPlan
 if(plan?.day!==state.day-1)return prepareWeather()
 const yesterday=plan.days.shift()
 plan.day=state.day
 // Only decide on a storm at daybreak, after a rainy day in any season.
 // A storm never appears in advance and always leaves a full day of rain.
 if(yesterday==='Rainy'&&pick(6)===0){
  plan.days[0]='Bagyo'
  plan.days[1]='Rainy'
 }
 extendOutlook(plan)
}
// The quiet shift crosses midnight. Use the saved minute even during save migration.
const quietShift=()=>state.minute>=1080||state.minute<240
const customerDelay=()=>quietShift()?
 (weather()==='Bagyo'?80+pick(41):35+pick(31)):
 (weather()==='Bagyo'?45+pick(46):5+pick(11))
// Order-weight multiplier: in Summer, beverages, ice/ice candy and iced tea are five times as likely.
function seasonalDemand(i){
 if(weather()!=='Summer')return 1
 return categories[2].ids.includes(i)||categories[5].ids.includes(i)||i===18?5:1
}
// Overcast sky tint and drifting cloud banks layered into #weatherSky for wet or windy weather.
function weatherSky(night){
 const kind=weather()
 if(kind==='Sunny')return ''
 if(kind==='Summer')return `<g opacity="${.22*(1-night)}">${r(0,65,1440,480,'#ffcb51',0,0)}</g>`
 const storm=kind==='Bagyo',wet=wetDay()
 const tint=storm?'#354863':wet?'#758da7':'#abc9d9'
 const clouds=many(2,j=>`<g class="cloudBank bank${j}">`+many(10,i=>
  g(i*248-770,190+j*60+(i*71)%54,p('M-154 18Q-146 -26 -90 -21C-84 -102 31 -120 52 -52Q121 -71 127 -13Q169 -15 177 18Z',
   j?'#e5f2f7':'#fcffff',0),`scale(${1+i%3*.18})`))+'</g>')
 return `<g id="overcast" opacity="${1-night*.72}">${r(0,65,1440,480,tint,0,0)}<g opacity="${storm?.19:wet?.32:.58}">${clouds}</g></g>`
}
// Filled path using currentColor, for weather silhouette shapes.
const weatherShape=d=>p(d,'currentColor',0)
// Stroked path using currentColor, for weather silhouette limbs and lines.
const weatherLine=(d,w)=>p(d,'none',w,'currentColor')
// Kite with string, diamond body and fluttering tail for summer skies; used by background().
function summerKite(anchor,dx,height,scale){
 const tail=weatherLine('M0 32Q-12 47 3 61T-5 99',3)+
  [[-4,47],[6,66],[6,84]].map(([x,y],i)=>g(x,y,weatherShape('M-8 -5L8 4V-5L-8 4Z'),`rotate(${i===1?20:-15})`)).join('')
 const line=weatherLine(`M0 0Q${dx*.66} ${-height*.32} ${dx} ${-height}`,1.2)
 const kite=`<g class="kiteTail">${tail}</g>`+weatherShape('M0 -33L27 -6L0 35L-27 -6Z')
 return g(anchor,390,`<g class="summerKite">${line}${g(dx,-height,kite,`scale(${scale})`)}</g>`)
}
// Tilted umbrella silhouette; reused by the rain walker, wind flights and storm walker.
function windUmbrella(){
 return weatherLine('M0 -39V26Q0 41 12 36Q17 34 15 27',5)+
  weatherShape('M-49 0Q-43 -32 0 -33Q42 -32 49 0Q35 -9 24 0Q11 -9 0 0Q-12 -9 -24 0Q-37 -9 -49 0Z')
}
// Neighbor blown through the air holding an umbrella; used in Bagyo by windFlights().
function flyingNeighbor(){
 // The hand and the umbrella handle share the origin. Legs kick from the hips.
 const leg=i=>`<g class="stormLeg ${i?'otherLeg':''}">${weatherLine('M0 0L-22 4L-38 -7L-42 -1',9)}</g>`
 return g(0,-33,windUmbrella())+g(-52,31,leg(0)+leg(1))+
  weatherLine('M-29 21L-37 49L-57 54M-23 24L-8 14L0 0M-29 19L-31 5',7)+
  weatherShape('M-56 20L-28 9Q-10 16 -19 31L-51 44Z')+
  g(-32,0,e(0,0,11,13,'currentColor',0)+weatherShape('M-10 2L-20 -6L-13 -5L-19 -14L-7 -12Q0 -19 11 -7L14 3L7 4Z'))
}
// Loose corrugated roof sheet lifted by Bagyo wind; flying prop in windFlights().
function stormRoof(){
 return weatherShape('M-71 18V10L-48 -22V-26H49V-22L71 10V18Z')+
  many(9,i=>p(`M${i*11-44} -19L${i*15-60} 10`,'none',3,'#ffffff24'))
}
// Scarfed figure leaning into Bagyo gusts at the bottom of the street; used by streetWeather().
function stormWalker(){
 const leg=side=>`<g class="bracedLeg ${side}">`+
  weatherLine('M0 0L-5 17L1 34L-8 34',8)+'</g>'
 return g(0,440,`<g class="stormWalker">`+e(0,39,34,4,'#34244255',0)+
  g(4,0,leg('rear'))+g(-4,0,leg('front'))+
  `<g class="bracing">`+
  weatherShape('M-13 -34Q6 -34 16 -5L25 5Q0 10 -16 4Z')+
  weatherLine('M-12 -30L-39 -23L-44 -45M-8 -21L-25 -13L-33 -34M-10 -29L-16 -45',7)+
  e(-17,-49,12,14,'currentColor',0)+weatherShape('M-27 -50L-34 -46L-25 -44M-29 -53L-36 -58L-14 -63L-6 -55Z')+
  g(-5,-31,`<g class="stormScarf">`+weatherShape('M-6 -4Q10 -13 25 -6T54 -7L47 0L56 4Q37 11 23 4T-4 5Z')+'</g>')+'</g></g>')
}
// Blown props crossing the street; storm=true adds the roof, second umbrella and flying neighbor.
function windFlights(storm){
 const fly=(cls,y,art,scale)=>g(0,y,`<g class="windFlight ${cls}"><g class="windSpin">${g(0,0,art,`scale(${scale})`)}</g></g>`)
 return fly('looseUmbrella',262,windUmbrella(),.72)+
  (storm?fly('looseRoof',229,stormRoof(),.8)+fly('secondUmbrella',349,windUmbrella(),.55)+
   fly('flyingNeighbor',290,flyingNeighbor(),.82):'')
}
// Flock of summer birds crossing the sky; background() adds it during summer daylight.
function summerFlock(){
 const wings=weatherShape('M0 3Q-6 -4 -16 -6Q-6 -8 0 -1Q6 -8 16 -6Q6 -4 0 3')
 return `<g class="summerFlock" color="#384851">${[[0,0],[-39,19],[-69,-8],[-110,11]].map(([x,y],i)=>
  g(x,y,`<g class="birdWings" style="animation-delay:-${i*.16}s">${wings}</g>`,`scale(${1-i*.1})`)).join('')}</g>`
}
// Two butterflies fluttering over the street on Sunny days; used by streetWeather().
function sunnyButterflies(){
 const wing=weatherShape('M0 2C-20 -24 -22 1 -11 2C-15 13 -4 14 0 2C4 14 15 13 11 2C22 1 20 -24 0 2')
 return `<g class="sunnyButterflies">${['#ad4d26','#286f91'].map((color,i)=>
  g(i?921:528,411,`<g class="butterfly" color="${color}" style="animation-delay:-${i*4}s">`+
   `<g class="butterflyWings">${wing}</g>${weatherLine('M0 6V-4M-4 -9L0 -4L4 -9',2)}</g>`,`scale(${i?-.66:.8} .75)`)).join('')}</g>`
}
// Dry leaves tumbling in the wind on non-wet weather days; used by streetWeather().
function swirlingLeaves(){
 return many(7,i=>g(0,248+(i*73)%184,`<g class="windLeaf" style="animation-delay:-${i*1.23}s">`+
  `<g class="windSpin">${p('M-16 0Q-5 -14 15 -3Q3 10 -16 0', ['#bd6a35','#936039','#c79b36'][i%3],0)+
  p('M-17 1L7 -3','none',1.6,'#ffe8a1')}</g></g>`))
}
// Pair of slippers blown across the street during a Bagyo; used by streetWeather().
function flyingSlippers(){
 const slipper=weatherShape('M-9 -8C-12 -28 12 -28 10 -7L7 15C6 25 -9 23 -8 13Z')+
  p('M-8 2L0 -12L8 2','none',2,'#a2baca')
 return many(2,i=>g(0,333+i*33,`<g class="windFlight slipper" style="animation-delay:-${3+i*.38}s"><g class="windSpin">${slipper}</g></g>`))
}
// Street weather overlay for #streetWeather: butterflies (Sunny), gusts/leaves/flights (dry), or rain, rings and storm props (wet). Fewer particles on compact/coarse screens.
function streetWeather(){
 const kind=weather(),storm=kind==='Bagyo'
 if(kind==='Sunny')return sunnyButterflies()
 if(kind==='Summer')return ''
 const compact=matchMedia('(pointer:coarse), (max-width:1024px)').matches
 const gusts=many(compact?3:storm?8:4,i=>`<g class="gust" style="animation-delay:-${i*1.37}s">`+
  g(i%3*240,286+i*31%180,p('M0 0H108Q138 0 132 -16Q124 -30 112 -17M36 9H166','none',2,'#eefaff88')+
  p('M184 -7Q195 -19 210 -5Q197 4 184 -7','#bed57d',0))+'</g>')
 if(!wetDay())return gusts+windFlights(false)+swirlingLeaves()
 const drops=compact?(storm?146:80):(storm?205:110)
 const rain='<g id="skyRain">'+many(compact?2:3,j=>`<g class="rainFall" style="animation-delay:-${j*.27}s;opacity:${.43+j*.14}">`+
  p(many(drops,i=>`M${(i*347+j*113)%2070-600} ${(i*97+j*251)%960-390}l${storm?31:7} ${storm?26:20}`),'none',compact?3:2.3,'#def6ff')+'</g>')+'</g>'
 const ripples=many(compact?6:14,i=>`<g class="rainRing" stroke="#e9faff" style="animation-delay:-${i*.31}s">${e(compact?492+i*92:37+i*103,470+i*17%36,12,2,'none',1.6)}</g>`)
 return r(0,90,1440,425,storm?'#192d5366':'#31527a33',0,0)+(storm?windFlights(true)+flyingSlippers()+stormWalker()+gusts:'')+rain+ripples
}
// Stable raincoat color for a look seed (three choices); shared by customers, walkers and queue torsos.
const coatColor=seed=>['#ffc543','#62cfc3','#ff8264'][seed%3]||'#ffc543'
// Raincoat sleeve and hand holding an umbrella; empty unless wetDay() is true. profile=true is the walking side view.
function umbrellaArm(seed,skin,profile=false){
 if(!wetDay())return ''
 const sleeve=profile?'M-21 83Q-54 77 -84 111L-110 82L-134 100Q-105 155 -78 150L-22 127Z':
  'M-58 84Q-81 86 -95 111L-109 83L-135 98Q-115 158 -91 155Q-78 155 -66 135Z'
 return '<g class="umbrellaGrip" pointer-events="none">'+
  p(sleeve,coatColor(seed),4)+p('M-131 107L-106 92','none',4,'#fff3c1')+
  p('M-126 43V114Q-126 137 -106 134Q-94 132 -94 116','none',7,'#523650')+
  p('M-134 94Q-145 86 -141 71Q-140 60 -130 60H-118Q-109 60 -113 70Q-101 78 -112 89L-119 94Z',skin,3)+
  p('M-139 71H-126M-139 80H-126M-112 70Q-127 70 -121 82','none',2)+'</g>'
}
// Rain gear drawn behind a customer: front=true gives the raincoat body, otherwise the open umbrella shaft/canopy. Empty unless wetDay().
function rainGear(seed,front=false){
 if(!wetDay())return ''
 const color=coatColor(seed)
 if(front)return `<g class="raincoat">`+
  p('M-100 133Q-91 85 -42 72L0 100L42 72Q91 85 100 133L63 145L60 157H-60L-63 145Z',color,4)+
  p('M-50 72L-24 113L0 100L24 113L50 72L0 90Z',color,3)+
  p('M0 101V151M-62 125L-57 145M62 125L57 145','none',3)+
  many(3,i=>e(7,111+i*14,3,3,paper,1))+'</g>'
 return `<g class="umbrella">`+
  p('M-126 -157V48','none',7,'#523650')+
  '<g class="canopy" transform="translate(0 -99) scale(1 .58)">'+
  p('M-37 -170V-183','none',8)+
  p('M-212 -77Q-186 -172 -37 -172Q100 -172 138 -77Q96 -99 53 -77Q11 -98 -37 -77Q-88 -97 -126 -77Q-173 -98 -212 -77Z',color,4)+
  p('M-126 -77Q-119 -145 -37 -172Q39 -150 53 -77Q11 -98 -37 -77Q-88 -97 -126 -77Z','#fff2bf',3)+
  p('M-37 -172V-77','none',3)+p('M-181 -107Q-157 -140 -112 -145','none',6,'#ffffff99')+'</g></g>'+
  p('M-99 61Q-137 -121 0 -124Q118 -125 99 64L62 104H-67Z',color,4)
}
