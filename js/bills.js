// Meralco typical residential advisories, April–July 2026, repeated each game year.
// https://www.meralco.com.ph/media/lower-residential-rates-may-2026
// https://www.meralco.com.ph/media/higher-residential-rates-july-2026
const monthlyTariffs=[14.3496,14.3345,14.4833,14.8261]
const electricityRate=()=>monthlyTariffs[shopDate().month-1]
// Average input power. The freezer's 27 W includes compressor off cycles.
const appliances=[
 {name:'Store lights',watts:18,usage:'Two 9 W LEDs while on'},
 {name:'Phone charging',watts:10,usage:'2 hours per day',dailyHours:2},
 {name:'Ice freezer',watts:27,usage:'24 hours per day, average draw',dailyHours:24},
 {name:'Cash register',watts:10,usage:'During open hours once installed',active:()=>state.hasRegister&&state.open,requires:'hasRegister'}
]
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
function meterPower(elapsed){
 const meter=powerMeter()
 if(state.lightsOn!==false)state.lightMinutesToday=(state.lightMinutesToday||0)+elapsed
 for(const item of appliances){
  if(item.active?.())meter[item.name]=(meter[item.name]||0)+elapsed
 }
}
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
function powerTime(minutes){
 return `${Math.floor(minutes/60)}h${minutes%60?' '+minutes%60+'m':''}`
}
function billLine(line){
 const entry=row(`${line.name}<small>${line.detail}</small>`,pesos(line.cost))
 if(!line.daily)return entry
 return `${entry}<details class="lightUsage"><summary>Daily light usage</summary>
  ${line.previous?row('Earlier usage',powerTime(line.previous)):''}
  ${Object.entries(line.daily).map(([day,minutes])=>row('Day '+day,powerTime(minutes))).join('')}
 </details>`
}
function billButton(){
 const count=state.bills?.length||0
 return `<button class="billButton" data-act="bills">${boltIcon()} Bills${count?` · ${count} unpaid`:''}</button>`
}
function boltIcon(){
 return `<svg viewBox="-20 -22 40 44" width="27" height="29" aria-hidden="true">${p('M1 -19H14L5 -4H16L-8 20L-3 4H-15Z','#ffce54',2.4)}</svg>`
}
function showBills(){
 const bill=state.bills?.[0],receipt=state.lastPowerBill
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
function inviteBillWorker(){
 if(state.billVisit)return true
 if(!state.open||minutes()<480||minutes()>=1080||state.delivery||state.order.length||
    state.walkout||state.feedback||state.payment||state.handover||state.tray.length||
    state.threat||state.haunt||hauntOmen||!state.bills?.some(bill=>!bill.delivered))return false
 for(const bill of state.bills)bill.delivered=true
 state.billVisit=15
 state.customer=2
 state.look=workerLook
 arriving=true
 return true
}
function finishBillVisit(){
 delete state.billVisit
 state.arrivalWait=customerDelay()
 render()
}
function workerCap(){
 return p('M-96 -42Q-86 -128 0 -128Q90 -128 96 -42Z','#386d98',4)+
  p('M-100 -44Q0 -70 100 -44L110 -25Q0 -40 -100 -25Z','#274968',4)+
  g(0,-89,e(0,0,26,26,paper,3)+p('M1 -19H14L5 -4H16L-8 20L-3 4H-15Z','#ffbd42',2))
}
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
