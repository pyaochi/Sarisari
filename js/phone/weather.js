// Weather phone app: SVG weather icons, the home-screen weather button and
// the five-day outlook screen. Depends on weather(), state.weatherPlan.days,
// state.day, dayName and phoneScreen helpers; loaded before phone.js and
// clock-market.js but only called at runtime. Entry points: weatherIcon,
// phoneWeather (phoneHome and clock-market refresh), showWeather (actions.js
// and clock-market refresh).
// Returns the SVG weather icon for a kind (Sunny, Summer, Cold Winds, Rainy, Bagyo).
function weatherIcon(kind){
 const sunny=kind==='Sunny'||kind==='Summer',storm=kind==='Bagyo'
 const sun=kind==='Summer'?'#ff944f':'#ffce52'
 const art=sunny?many(8,i=>g(0,0,p('M0 -24V-31','none',5,'#c97124'),`rotate(${45*i})`))+
  e(0,0,18,18,sun,3)+e(-6,-6,5,4,'#fff2a8',0):
  kind==='Cold Winds'?p('M-28 -12H10C28 -12 20 -33 9 -24M-22 0H23Q35 0 30 -11M-29 12H9C27 12 19 33 8 24','none',5,'#39799b'):
  p('M-19 6C-36 6 -35 -16 -20 -16C-15 -34 11 -34 15 -17C33 -21 37 6 19 6Z',storm?'#73859c':'#effbff')+
  p('M-16 14L-21 25M20 14L15 25'+(storm?'':'M2 14L-3 25'),'none',5,'#2874b2')+
  (storm?p('M1 0L-10 16H-2L-6 32L11 11H4L10 0Z','#ffde63',2):'')
 return `<svg viewBox="-36 -36 72 72" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art}</svg>`
}
// Home-screen weather button showing current weather; opens the weather report.
function phoneWeather(){
 const kind=weather()
 return `<button class="phoneWeather" data-act="weather" aria-label="Weather: ${kind}. View five-day outlook">${weatherIcon(kind)}${kind} ›</button>`
}
// Phone screen with today's weather tip and a five-day outlook from state.weatherPlan.
function showWeather(){
 const kind=weather()
 const tip={
  Sunny:'Clear skies and regular customer traffic.',
  Summer:'Cold drinks, ice and ice candy are in high demand.',
  'Cold Winds':'Expect gusts of wind and regular customer traffic.',
  Rainy:'Customers bring umbrellas and wear raincoats.',
  Bagyo:'Fewer customers today. Expect longer waits between visits.'
 }[kind]
 const outlook=many(5,i=>{
  const day=state.day+i,condition=state.weatherPlan.days[i]
  const label=i?dayName(day).slice(0,3):'Today'
  return `<div class="forecastDay"><b>${label}<small>Day ${day}</small></b>${weatherIcon(condition)}
   <div>${condition}</div></div>`
 })
 phoneScreen('Weather',`<div class="weatherReport">
  <div class="weatherToday">${weatherIcon(kind)}<div>${dayName()} · Day ${state.day}<strong>${kind}</strong></div></div>
  <p>${tip}</p><h3>Five-day outlook</h3>${outlook}</div>`)
}
