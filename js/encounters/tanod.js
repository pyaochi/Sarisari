// One game minute is one active second. Partial repayments don't restart the wait.
const changeWait=30,callLength=3
const tanodPresent=()=>state.feedback<0&&state.changeWait<=-callLength
function tickChangeCase(elapsed,visit=state){
 const before=visit.changeWait??changeWait
 if(before<=-callLength)return
 visit.changeWait=Math.max(-callLength,before-elapsed)
 const arrived=visit.changeWait===-callLength
 if(before>0&&visit.changeWait<=0||arrived){
  if(visit!==state){visit.number??=newAcashNumber(state.acashNumber);rememberAcashCustomer(visit.number)}
  if(zoom.open&&(tool==='receipt'||visit!==state&&!panel.querySelector('.acashSend')))zoom.close()
  render()
  if(arrived&&!reducedMotion.matches){
   shop.querySelector('#passers').insertAdjacentHTML('beforeend',
    `<g class="tanodArrival"><g class="footsteps">${walkingTanod(true)}</g></g>`)
  }
 }
}
function callTanodScene(){
 const skin=faceTraits(state.customer,state.look).skin
 const phone=r(-17,-36,34,70,'#324354',7,3)+r(-12,-31,24,51,'#a2dfe1',4,1)+
  e(0,27,3,3,paper,0)+p('M-4 -4Q-9 3 5 9','none',5,'#24765a')
 const arm=g(733,496,`<g class="callTanod">`+
  p('M0 0L20 -87','none',32)+p('M0 0L20 -87','none',25,skin)+
  g(18,-105,phone,'rotate(10)')+e(27,-87,14,17,skin,3)+
  p('M35 -99L46 -115M43 -88L62 -92M40 -77L57 -69','none',5,'#fff2a2')+'</g>')
 const bubble=g(881,197,r(-117,0,234,114,'#fffbe9',22,4)+
  p('M-116 77Q-118 101 -146 115Q-117 117 -94 100','#fffbe9')+
  txt(0,39,'Kuya Tanod!',28,'pack','#a6331e')+
  (payingOut()?txt(0,72,'Nasaan na po',23)+txt(0,99,'ang cash ko?',23):
   acceptedAcashOrder()?
    txt(0,72,'Nasaan na po',23)+txt(0,99,
     state.acashVisit.kind==='load'?'ang load ko?':state.acashVisit.kind==='in'?'ang cash in ko?':'ang Acash ko?',23):
   txt(0,72,'Kulang po ang',23)+txt(0,99,'sukli ko!',23)))
 return customer('angry',state,true)+arm+customerBubble('short',bubble)
}
function walkingTanod(left=false){
 const navy='#253d62',blue='#416799',lime='#d7eb67',skin='#e8ab79'
 const uniform=p('M-62 176Q-65 66 -10 62Q56 56 62 176Z',navy,4)+
  p('M7 68L30 76L51 165H19Z',lime,2)+p('M-54 143H58','none',11,lime)+
  p('M15 104H37','none',8,paper)+
  `<g class="swing">${p('M-32 116L-30 186Q-14 210 1 186L4 116Z',skin,4)+
   p('M-43 127Q-44 80 -13 82Q16 84 14 127Z',blue,4)+
   p('M-27 97H-4V110L-15 120L-27 110Z',gold,2)}</g>`
 const head=p('M-69 0Q-66 -84 8 -83Q73 -81 73 12L88 25Q91 33 73 33Q66 83 4 72Q-68 65 -69 0Z',skin,4)+
  p('M-74 -34L-64 38L-36 29L-20 -6L3 -16V-38Z','#422822')+
  e(-29,14,15,19,skin)+p('M-36 16Q-30 5 -24 16','none',3,'#b16d46')+
  p('M30 -7Q43 -14 55 -6','none',4)+e(46,12,8,11,'#422822',1)+e(49,8,3,3,'white',0)+
  p('M74 36Q57 31 43 46Q62 47 74 42Z','#422822',2)+p('M55 53L67 52')+
  p('M-78 -29Q-75 -103 0 -100Q69 -101 77 -30Z',navy,4)+
  p('M-79 -36Q4 -46 79 -34L115 -20Q114 -12 69 -17Q-14 -27 -79 -16Z',blue,4)
 return g(0,0,uniform+head,`scale(${left?-.8:.8} .8)`)+
  txt(left?-8:8,-43,'TANOD',19,'pack','#ffe286')
}
function tanodArt(){
 const navy='#253d62',blue='#416799',lime='#d7eb67',skin='#e8ab79'
 const cap=p('M-81 -32Q-78 -104 0 -100Q78 -104 81 -32Z',navy,4)+
  p('M-87 -37Q0 -53 87 -37L96 -19Q0 -29 -96 -19Z',blue,4)+
  txt(0,-54,'TANOD',27,'pack','#ffe286')
 const vest=p('M-94 140Q-87 69 -36 64H36Q87 69 94 140V158H-94Z',navy,4)+
  [-1,1].map(s=>g(0,0,p('M22 66L44 69L61 143H31Z',lime,2)+
   p('M30 100H50','none',8,paper)+e(69,137,22,19,skin,3),'scale('+s+' 1)')).join('')+
  p('M-15 85H15V105L0 117L-15 105Z','#ffc941',2)+
  p('M-92 143H92','none',10,lime)
 const head=e(-73,11,16,20,skin)+e(73,11,16,20,skin)+e(0,0,77,75,skin,4)+
  [-1,1].map(s=>g(s*33,0,p('M-13 -7Q0 -13 12 -7','none',4)+
   `<g class="blink">${e(0,10,8,11,'#422822',1)+e(-2,6,3,3,'white',0)}</g>`)).join('')+
  p('M-3 22L-6 27L1 28','none',2)+
  p('M0 36Q-12 28 -29 44Q-9 46 0 41Q9 46 29 44Q12 28 0 36','#422822',2)+
  p('M-8 52Q0 48 8 52','none',3)+cap
 return `<g id="tanod" role="img" aria-label="Barangay tanod">${g(863,400,vest+head,'scale(.8)')}</g>`
}
function tanodPair(mood='angry'){
 return g(608,525,customer(mood),'scale(.76) translate(-658 -525)')+
  `<g clip-path="url(#doorOpening)">${tanodArt()}</g>`
}
function tanodScene(){
 const refund=state.receipt?.refunding
 const due=pesos(-state.feedback)
 const choice=refund||!state.receipt?'':hit('returnSale','Return items for a full refund',
  g(0,91,r(-166,-25,332,49,'#9b4735',15,3)+txt(0,8,'Return items &amp; refund',23,'round',paper)))
 const speech=g(749,167,r(-236,0,472,choice?126:91,'#fffbe9',19,4)+
  p(choice?'M98 124L122 143L125 124':'M98 89L122 108L125 89','#fffbe9')+
  txt(0,choice?26:33,'Barangay Tanod',24,'pack','#284e77')+
  txt(0,choice?54:68,refund?`Ibalik ang ${due} na natitira.`:`Ibigay ang kulang na ${due} na sukli.`,22)+choice)
 return tanodPair()+`<g class="tanodSpeech">${speech}</g>`
}
function reviewReturn(){
 const receipt=state.receipt
 if(!tanodPresent()||!receipt||receipt.refunding)return
 const change=rounded(receipt.paid-receipt.total+state.feedback)
 show('receipt','Return &amp; refund',
  receipt.lines.map(line=>row(line.name,'× '+line.qty)).join('')+
  (change?row('Change returned by customer',pesos(change)):'')+
  row('Full refund',pesos(receipt.paid))+
  '<p>Take back the items and any change already given. Then drag the full payment from the drawer to the table.</p>'+
  primary('Accept return','acceptReturn')+button('Keep sale and give change','back'))
}
function acceptReturn(){
 const receipt=state.receipt
 if(!tanodPresent()||!receipt||receipt.refunding)return
 // A return reverses the sale once. The customer hands back their change,
 // including partial corrections, before we repay the original tender.
 const items=[]
 for(const line of receipt.lines){
  const id=line.id??goods.findIndex(item=>item[0]===line.name)
  if(id<0)return message('This receipt has an unknown product.')
  items.push({...line,id})
 }
 for(const {id,qty,slot} of items){
  state.stock[id]+=qty
  if(id===iceId)continue
  let pos=state.layout.indexOf(id)
  if(pos<0)pos=slot>=0&&state.layout[slot]==null?slot:state.layout.findIndex((v,j)=>v==null&&fitsShelf(id,j))
  if(pos>=0){
   state.layout[pos]=id
   state.displayed[id]+=qty
  }
 }
 const units=items.flatMap(({id,qty})=>Array(qty).fill(id))
 if(needsBag(units))state.bags++
 if(units.some(id=>sweetItems.includes(id)))state.plastic++
 const report=receipt.day==null||receipt.day===state.day?state:state.previousDay
 if(report&&(receipt.day==null||report.day===receipt.day)){
  report.sales=Math.max(0,report.sales-1)
  report.revenue=Math.max(0,rounded(report.revenue-receipt.total))
 }
 if(receipt.day<state.day)state.salesCredit=Math.min(receipt.previousBest,nextLevelGoal()?.sales??0)
 state.served=Math.max(0,state.served-1)
 state.cash=rounded(state.cash+receipt.paid-receipt.total+state.feedback)
 state.shortChange=rounded(state.shortChange+state.feedback+receipt.paid)
 state.feedback=-receipt.paid
 state.correction=[]
 receipt.refunding=true
 drawerOpen=true
 zoom.close()
 render()
}
