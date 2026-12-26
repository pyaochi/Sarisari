const changeTotal=()=>coins.reduce((sum,value)=>sum+cents(value),0)/100
// Patience is saved in game minutes (one second of active play each).
const randomPatience=()=>elderKind(state.customer)?20+pick(11):35+pick(41)
function updateCustomerWait(elapsed){
 const waitingForAcash=state.acashVisit&&!payingOut()
 if(zoom.open&&(!waitingForAcash||tool==='end'))return
 if(state.haunt||hauntOmen||!state.open||state.delivery||state.feedback||drag||cashDrag||
    shop.querySelector('#customerScene').classList.contains('walking'))return
 if(state.acashVisit){
  const visit=state.acashVisit
  if(payingOut()){
   if(!payoutDue()&&(visit.collectIn-=elapsed)<=0){
    delete state.acashVisit
    completeOrder()
   }
   return
  }
  if(prepaidKinds.includes(visit.kind)){
   if(visit.stage==='done'){
    if((visit.collectIn-=elapsed)<=0){delete state.acashVisit;completeOrder()}
    return
   }
   // After accepting, the shared changeWait/Tanod timer keeps the customer here.
   if(visit.stage==='cash'||visit.stage==='ready')return
  }
  state.patience-=elapsed
  if(state.patience<=0){
   zoom.close()
   delete state.acashVisit
   cancelWaitingOrder()
  }
  return
 }
 if(state.billVisit){
  if(practiceKind==='bills')return
  state.billVisit-=elapsed
  if(state.billVisit<=0)finishBillVisit()
  return
 }
 if(!state.arrivalWait&&inviteBillWorker())return render()
 if(state.arrivalWait){
  state.arrivalWait-=elapsed
  if(state.arrivalWait>0)return
  delete state.arrivalWait
  if(!inviteBillWorker()&&(acashEnabled()||state.displayed.some(Boolean)))next()
  return render()
 }
 if(state.walkout){
  state.walkout.remaining-=elapsed
  if(state.walkout.remaining<=0){
    delete state.walkout
    if(weather()==='Bagyo')state.arrivalWait=customerDelay()
    next()
   render()
  }
  return
 }
 // Older paid orders have no record of the original shelf slots. Let them finish.
 if(!state.order.length||replyingTo===state.order||state.handover&&!state.pendingSale)return
 if(practiceKind==='acashscan'&&(state.qrOffer||state.pendingSale?.qrNumber))return
 state.patience-=elapsed
 if(state.patience>0)return
 cancelWaitingOrder()
}
function cancelWaitingOrder(){
 const sale=state.pendingSale
 const wallet=sale?.qrNumber?'acash':'cash'
 const refund=sale?.received??(state.handover||state.payment)
 const tender=sale?.tender||state.payment||state.cashOffer
 // Offered money and unconfirmed payments have not entered the balance yet.
 // Only a confirmed sale awaiting handover needs its cash and inventory reversed.
 if(sale){
  state[wallet]=rounded(state[wallet]-refund)
  if(sale.qrNumber)recordAcash('QR refund',-refund,sale.qrNumber)
  const report=state.day===sale.day?state:state.previousDay
  if(report?.day===sale.day)report.extraChange=rounded(report.extraChange-(state.handover-refund))
  state.served--
  if(state.day===sale.day){
   state.revenue=rounded(state.revenue-state.handover)
   state.sales--
  }else{
   state.salesCredit=Math.min(sale.previousBest,nextLevelGoal()?.sales??0)
   const previous=state.previousDay
   if(previous?.day===sale.day){
    previous.sales--
    previous.revenue=rounded(previous.revenue-state.handover)
    previous[wallet]=rounded(previous[wallet]-refund)
   }
  }
  state.tray.forEach((i,j)=>{
   state.stock[i]++
   state.displayed[i]++
   if(sale.slots[j]>=0)state.layout[sale.slots[j]]=i
  })
  if(state.tray.some(i=>sweetItems.includes(i)))state.plastic++
 }
 if((tender||state.qrOffer)&&needsBag(state.tray))state.bags++
 state.walkout={remaining:3,tender:sale?.qrNumber?0:tender,refund}
 delete state.qrOffer
 state.tray=[]
 state.order=[]
 state.payment=state.handover=0
 delete state.pendingSale
 delete state.cashOffer
 delete state.pendingChange
 delete state.rung
 coins=[]
 expr=''
 productCode=''
 clearMessage()
 render()
}
// Offered cash stays in the customer's hands until it reaches the cabinet.
function beginPayment(bagged=false){
 if(state.threat)return
 if(state.qrOffer||state.cashOffer||state.payment||state.feedback||state.handover||!matches())return
 if(needsBag(state.tray)&&!bagged)return
 if(acashEnabled()&&pick(4)===0){
  state.qrOffer=newAcashNumber(state.acashNumber)
  state.patience=Math.max(state.patience,20)
 }else state.cashOffer=[5,10,20,50,100,200,500,1000].find(v=>v>=total())
 coins=[]
}
function collectCash(){
 // Prepaid Acash services (Send Acash, Load, customer Cash in) are paid in cash
 // at the counter before the phone can fulfill them.
 const orderCash=acceptedAcashOrder()&&state.acashVisit.stage==='cash'
 if(!state.cashOffer||state.payment||(!orderCash&&!matches()))return
 if(orderCash){
  bankOrderCash(state.acashVisit)
  clearMessage()
  return render()
 }
 clearMessage()
 state.payment=state.cashOffer
 state.patience=Math.max(state.patience,elderKind(state.customer)?8:20)
 delete state.cashOffer
 // The existing sale path records the net cash and stock once, after change.
 if(!state.hasRegister&&state.payment===total())return action('sell')
 render()
 openTool('pay')
}
function message(text){
 toast.textContent=text;toast.className='show';clearTimeout(timer);timer=setTimeout(clearMessage,2700)
}
function clearMessage(){
 clearTimeout(timer)
 toast.className=''
 toast.textContent=''
}
function completeOrder(){
 state.order=[]
 state.tray=[]
 delete state.patience
 expr=''
 clearMessage()
 // Count only active shop time, starting once the customer has walked out.
 state.arrivalWait=customerDelay()
 render()
}
// A robber or holdaper who is due takes the next opening at the counter.
function threatDue(){
 const plan=state.nightPlan,kind=plan?.kind
 if(!state.open||kind!=='robber'&&kind!=='holdaper')return false
 const m=minutes()
 if(m>=hauntWindow[1]&&m<nightStart)return false
 const now=m<hauntWindow[1]?minutesPerDay+m:m
 if(now<plan.at)return false
 if(kind==='robber')return state.displayed.some(Boolean)&&now+escapeSeconds<nightEnd
 // The holdaper needs a demand the cabinet can cover before 4 AM.
 return now+demandSeconds+(state.order.length?escapeSeconds:0)<=nightEnd&&(state.cash>=2||[20,50,100,200].some(v=>v<=state.cash))
}
function next(){
 if(hauntOmen||state.haunt||state.threat||state.arrivalWait||state.acashVisit)return
 if(inviteBillWorker())return
 // Leave the street clear if a scheduled apparition would overlap this walk-in.
 const plan=state.nightPlan,m=minutes()
 if(!state.order.length&&m<hauntWindow[1]&&plan?.night===state.day-1&&hauntKinds.includes(plan.kind)&&
    minutesPerDay+m+2>=plan.at&&minutesPerDay+m+hauntLead<nightEnd){
  state.arrivalWait=1
  return
 }
 // Let the night visitor walk in instead of inviting another suki.
 if(threatDue()){
  arriving=true
  state.order=[]
  delete state.patience
  return
 }
 expr=''
 arriving=true
 const elder=pick(6)===0
 if(elder)state.customer=pick(2)?lolaId:loloId
 else state.customer=elderKind(state.customer)?pick(5):(state.customer+1+pick(4))%5
 state.patience=randomPatience()
 state.tray=[]
 state.look=Math.floor(Math.random()*10000)
 // Mixed checkout practice uses regular shoppers, without service-only visits.
 if(practiceKind!=='acashqr'&&inviteAcash())return
 makeCustomerOrder(elder)
 // Only ordinary customers ask for substitutions. Keep one fulfillable fallback.
 if(state.order.length&&pick(5)===0){
  const missing=missingRequest()
  if(missing!==undefined)state.order[pick(state.order.length)]=[missing,1]
 }
}
function makeCustomerOrder(elder){
 const available=state.displayed.flatMap((qty,i)=>qty>0?[i]:[])
 delete state.declined
 state.order=[]
 // Lola and Lolo buy at most two individual units, even for mixed sweets.
 const count=Math.min(available.length,1+pick(!elder&&state.bags?3:2))
 for(let j=0;j<count;j++){
  // Customers are more likely to choose items near market value.
   let weighted=available.flatMap(i=>Array(seasonalDemand(i)*Math.round(Math.max(1,Math.min(6,4+market(i)-state.price[i])))).fill(i))
  let i=weighted[pick(weighted.length)]
  const single=count===2&&(elder||!state.bags&&!sweetCategory.has(i))
  const qty=single?1:1+pick(2)
  state.order.push([i,Math.min(state.displayed[i],qty)])
  available.splice(available.indexOf(i),1)
 }
 // A mixed sweets order can include more varieties within the same packing slot.
 if(!elder&&state.order.some(([i])=>sweetCategory.has(i))){
  const more=available.filter(i=>sweetCategory.has(i))
  let remaining=6-state.order.reduce((sum,[,qty])=>sum+qty,0)
  while(remaining>0&&more.length&&state.order.length<4&&pick(2)){
   const [i]=more.splice(pick(more.length),1)
   const qty=Math.min(remaining,state.displayed[i],1+pick(2))
   state.order.push([i,qty])
   remaining-=qty
  }
 }
}
let replyingTo=null
function missingRequest(){
 const choices=state.stock.flatMap((qty,i)=>!qty&&canOrder(i)&&!state.declined?.includes(i)?[i]:[])
 return choices[pick(choices.length)]
}
function declineRequest(id){
 const order=state.order,index=order.findIndex(([i])=>i===id)
 if(replyingTo===order||index<0||state.stock[id]||!state.open||state.payment||state.handover||state.feedback)return
 replyingTo=order
 render()
 setTimeout(()=>{
  if(replyingTo!==order)return
  replyingTo=null
  if(state.order!==order||gameView.inert)return
  if(!state.stock[id]){
   ;(state.declined??=[]).push(id)
   const other=order.filter(([i])=>i!==id).flatMap(([i,n])=>Array(n).fill(i))
   const available=state.displayed.flatMap((qty,i)=>{
    if(!qty||!canOrder(i)||other.includes(i)||sweetItems.includes(i)&&!state.plastic)return []
    return state.bags||!needsBag([...other,i])?[i]:[]
   })
   const missing=available.length&&pick(3)===0?missingRequest():undefined
   if(available.length)order[index]=[missing??available[pick(available.length)],1]
   else order.splice(index,1)
   if(!order.length)state.arrivalWait=customerDelay()
   beginPayment()
  }
  render()
 },1800)
}
