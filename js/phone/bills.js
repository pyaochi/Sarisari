// Electricity bills: appliance wattages, power metering, monthly bill closing,
// the Bills phone screen, paying bills and the visiting bill collector.
// Loaded before state.js and acash.js; functions read state and helpers only
// when called. Entry points: closePowerDay, powerMeter/meterPower (clock/render),
// billButton and showBills/payPower (phone/actions.js), inviteBillWorker and
// finishBillVisit (orders.js/actions.js), billWorkerScene/workerCap (layout.js).
// Save fields: state.powerMinutes, state.dailyLights, state.lightMinutesToday,
// state.bills, state.lastPowerBill, state.powerPaid, state.billVisit, plus
// legacy state.lightMinutes and state.powerDays migrated by powerMeter.
// Meralco typical residential advisories, April–July 2026, repeated each game year.
// https://www.meralco.com.ph/media/lower-residential-rates-may-2026
// https://www.meralco.com.ph/media/higher-residential-rates-july-2026
const monthlyTariffs=[14.3496,14.3345,14.4833,14.8261]
// Returns the current month's electricity rate per kWh from the shop date.
const electricityRate=()=>monthlyTariffs[shopDate().month-1]
// Average input power. The freezer's 27 W includes compressor off cycles.
const appliances=[
 {name:'Store lights',watts:18,usage:'Two 9 W LEDs while on'},
 {name:'Phone charging',watts:10,usage:'2 hours per day',dailyHours:2},
 {name:'Ice freezer',watts:27,usage:'24 hours per day, average draw',dailyHours:24},
 {name:'Cash register',watts:10,usage:'During open hours once installed',active:()=>state.hasRegister&&state.open,requires:'hasRegister'}
]
// Returns the running power meter map, migrating legacy save fields on first use.
function powerMeter(){
 if(!state.powerMinutes){
  // Convert existing partial months. Older saves only recorded days for the register.
  state.powerMinutes={'Store lights':state.lightMinutes||0}
  for(const [name,days] of Object.entries(state.powerDays||{})){
   const hours=appliances.find(item=>item.name===name)?.dailyHours??12
   state.powerMinutes[name]=days*hours*60
  }
  delete state.lightMinutes
  delete state.powerDays
 }
 return state.powerMinutes
}
// Adds elapsed in-use minutes to the lights and each currently active appliance.
function meterPower(elapsed){
 const meter=powerMeter()
 if(state.lightsOn!==false)state.lightMinutesToday=(state.lightMinutesToday||0)+elapsed
 for(const item of appliances){
  if(item.active?.())meter[item.name]=(meter[item.name]||0)+elapsed
 }
}
// Records the day's light usage and closes a monthly bill on the last day of the month.
function closePowerDay(){
 const meter=powerMeter()
 const {date,length,month,year}=shopDate()
 const daily=state.dailyLights??={}
 daily[date]=state.lightMinutesToday||0
 state.lightMinutesToday=0
 for(const {name,dailyHours} of appliances){
  if(dailyHours)meter[name]=(meter[name]||0)+dailyHours*60
 }
 if(date!==length)return
 // Older saves may have a partial month's total without individual dates.
 const previous=meter['Store lights']||0
 meter['Store lights']=previous+Object.values(daily).reduce((sum,value)=>sum+value,0)
 const rate=electricityRate(),lines=[]
 let wattMinutes=0
 for(const {name,watts,requires} of appliances){
  const minutes=meter[name]||0
  if(!minutes&&requires&&!state[requires])continue
  const kWh=minutes*watts/60000
  wattMinutes+=minutes*watts
  const line={name,minutes,watts,detail:`${watts} W × ${powerTime(minutes)} · ${kWh.toFixed(3)} kWh`,cost:rounded(kWh*rate)}
  if(name==='Store lights')Object.assign(line,{daily,previous})
  lines.push(line)
 }
 const amount=rounded(lines.reduce((sum,line)=>sum+line.cost,0))
 state.bills??=[]
 state.bills.push({id:state.day,month,year,lines,amount,rate,kWh:wattMinutes/60000})
 state.powerMinutes={}
 state.dailyLights={}
}
// Formats a minute count as hours and minutes such as '3h 20m'.
function powerTime(minutes){
 return `${Math.floor(minutes/60)}h${minutes%60?' '+minutes%60+'m':''}`
}
// Renders one bill line and, for store lights, a collapsible daily usage list.
function billLine(line){
 const entry=row(`${line.name}<small>${line.detail}</small>`,pesos(line.cost))
 if(!line.daily)return entry
 return `${entry}<details class="lightUsage"><summary>Daily light usage</summary>
  ${line.previous?row('Earlier usage',powerTime(line.previous)):''}
  ${Object.entries(line.daily).map(([day,minutes])=>row('Day '+day,powerTime(minutes))).join('')}
 </details>`
}
// Returns the phone home app button for Bills with the unpaid bill count badge.
function billButton(){
 return phoneApp('bills','Bills',state.bills?.length)
}
// Returns the small lightning bolt SVG used on bill cards.
function boltIcon(){
 return `<svg viewBox="-20 -22 40 44" width="27" height="29" aria-hidden="true">${p('M1 -19H14L5 -4H16L-8 20L-3 4H-15Z','#ffce54',2.4)}</svg>`
}
// Shows the Bills phone screen with the oldest unpaid bill and the last paid bill.
function showBills(){
 const bill=state.bills?.[0],receipt=state.lastPowerBill
 // Builds the bill card markup for an unpaid bill or a paid receipt entry.
 const card=(item,paid)=>`<div class="powerBill">
  <small>Year ${item.year} · Month ${item.month}</small>
  <h3>${boltIcon()} Electricity</h3>
  ${item.rate?`<small>${item.kWh.toFixed(3)} kWh · ₱${item.rate.toFixed(4)}/kWh</small>`:''}
  ${item.lines.map(billLine).join('')}
  ${row(paid?'Paid · Day '+item.paidDay:'Amount due',`<strong>${pesos(item.amount)}</strong>`)}
  ${paid?'':`<p>Wallet: ${pesos(state.cash)}</p>
   ${button('Pay '+pesos(item.amount),'payPower'+item.id,'primary',state.cash<item.amount)}
   ${state.cash<item.amount?`<p>Short by ${pesos(rounded(item.amount-state.cash))}. You can pay later.</p>`:''}`}
  </div>`
 phoneScreen('Bills',`<div class="billList">
  ${bill?(state.bills.length>1?`<p>${state.bills.length} unpaid bills · Oldest first</p>`:'')+card(bill,false):'<p>All caught up. No bills due.</p>'}
  ${receipt?`<h3>Last payment</h3>${card(receipt,true)}`:''}
 </div>`)
}
// Pays the oldest unpaid bill from the Cash Box and refreshes the Bills screen.
function payPower(id){
 const bill=state.bills?.[0]
 if(!bill||bill.id!==id||state.cash<bill.amount)return showBills()
 state.cash=rounded(state.cash-bill.amount)
 state.powerPaid=rounded((state.powerPaid||0)+bill.amount)
 state.lastPowerBill={...state.bills.shift(),paidDay:state.day}
 render()
 showBills()
}
// Normal customer looks are generated in the range 0–9999.
const workerLook=10008
// Starts the bill collector visit during daytime open hours when a bill is due.
function inviteBillWorker(){
 if(state.billVisit)return true
 if(!state.open||meshClosed()||state.line?.length||minutes()<480||minutes()>=1080||state.delivery||state.order.length||state.acashVisit||
    state.walkout||state.feedback||state.payment||state.handover||state.tray.length||
    state.threat||state.haunt||hauntOmen||!state.bills?.some(bill=>!bill.delivered))return false
 for(const bill of state.bills)bill.delivered=true
 state.billVisit=15
 state.customer=2
 state.look=workerLook
 arriving=true
 return true
}
// Clears the bill collector visit and schedules the next arrival; renders.
function finishBillVisit(){
 delete state.billVisit
 state.arrivalWait=customerDelay()
 render()
}
// Draws the bill collector's cap with the lightning badge.
function workerCap(){
 return p('M-96 -42Q-86 -128 0 -128Q90 -128 96 -42Z','#386d98',4)+
  p('M-100 -44Q0 -70 100 -44L110 -25Q0 -40 -100 -25Z','#274968',4)+
  g(0,-89,e(0,0,26,26,paper,3)+p('M1 -19H14L5 -4H16L-8 20L-3 4H-15Z','#ffbd42',2))
}
// Builds the bill collector scene with the letter and a View bills hit area.
function billWorkerScene(){
 const letter=g(658,480,r(-68,-37,136,76,paper,7,4)+p('M-66 -32L0 9L66 -32','none',3,'#b98d63')+
  e(0,4,18,18,'#ffd563',2)+p('M0 -8H9L3 2H10L-5 17L-2 6H-9Z',ink,1)+
  [-1,1].map(s=>g(s*63,19,e(0,0,14,18,faceTraits(state.customer,state.look).skin,3)+p('M-7 4H6M-6 10H5','none',2))).join(''))
 const note=g(877,204,r(-121,0,242,158,'#fffbe9',24,4)+
  p('M-119 94Q-124 119 -149 131Q-116 133 -100 115','#fffbe9')+
  txt(0,38,'Tao po!',29,'pack','#a6331e')+txt(0,70,'Bill po sa kuryente.',22)+
  r(-97,90,194,48,'#32755f',16)+txt(0,121,'View bills',22,'round',paper))
 return customer()+g(658,356,workerCap())+hit('viewBill','View electricity bills on phone',letter+customerBubble('bill',note))
}
