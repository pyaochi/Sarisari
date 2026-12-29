// SVG counter art. Keep hit IDs in sync with the action router and drag targets.
// Draw the level shortcut with progress toward the next milestone.
function levelBadge(){
 const goal=nextLevelGoal(),percent=levelPercent()
 const salesMet=goal&&levelSales()>=goal.sales
 const description=`Level ${state.level} · ${salesMet?'Sales goal met · Cash '+percent+'%':goal?percent+'% toward '+goal.name:'Maximum level'} · View upgrades`
 const arc=(radius,width,value,color)=>`<circle cx="32" cy="30" r="${radius}" fill="none" pathLength="100" stroke="${color}" stroke-width="${width}" stroke-dasharray="${value} 100" transform="rotate(-90 32 30)"/>`
 const ring=`<circle cx="32" cy="30" r="22" fill="#fff9e7" stroke="#e9c99b" stroke-width="6"/>`+
  (salesMet?arc(23,5,100,'#32866d')+arc(17,4,100,'#f2dfbd')+arc(17,4,percent,'#d78316'):arc(22,6,percent,goal?'#32866d':'#df9628'))
 return hit('upgrades',description,r(0,0,122,60,'transparent',0,0)+ring+
  txt(32,salesMet?37:39,state.level,salesMet?21:26,'pack','#275f50')+txt(87,23,'LEVEL',16)+
  txt(87,46,goal?percent+'%':'MAX',22,'round',goal?'#296957':'#a45a25'))
}
// Show total funds and current-day sales above the shop.
function statusBoard(){
 const balance=pesos(totalCash()),sales=pesos(state.revenue)
 return `<g id="statusBoard">`+
  hit('backToMenu','Back to main menu',r(0,4,60,61,'#945c39',22)+r(0,0,60,60,paper,22)+
   r(5,5,50,50,'#398369',17,2)+p('M29 16L15 30L29 44M16 30H45','none',7,paper))+
  '<g transform="translate(70 0)">'+
  r(0,4,600,61,'#bf895f',24)+r(0,0,600,60,'#fff4d6',24)+
  `<rect x="5" y="5" width="590" height="50" rx="19" stroke="#e6bb84" stroke-width="2" fill="none"/>`+
  levelBadge()+
  hit('cash','Total cash: '+balance,r(122,0,156,60,'transparent',0,0)+txt(200,23,'CASH',16)+txt(200,47,balance,Math.min(26,225/balance.length),'round','#8e5335'))+
  hit('cash','Sales today: '+sales,r(278,0,156,60,'transparent',0,0)+txt(356,23,'SALES TODAY',16)+txt(356,47,sales,Math.min(26,225/sales.length),'round','#49774d'))+
  p('M122 12V48M278 12V48M434 12V48','none',2,'#dda562')+
  hit('clock','Store clock',r(434,0,166,60,'transparent',0,0)+g(461,29,clock(),'scale(.34)')+
   txt(535,22,weather().toUpperCase(),16,'round','#386778')+
   `<g class="clockDigits">${txt(535,46,'',23)}</g>`)+'</g></g>'
}
// Build the wall clock face for the live time display.
function clock(){
 return e(0,3,53,53,'#74371f')+e(0,0,53,53,'#bd4930')+e(0,0,45,45,paper)+
  many(12,j=>txt(34*Math.sin(j*Math.PI/6),4-34*Math.cos(j*Math.PI/6),j||12,12))+
  `<g class="hourHand">${p('M0 2V-22','none',5)}</g><g class="minuteHand">${p('M0 3V-28')}</g>`+e(0,0,4,4,'#d44532',2)
}
// Show the game date on the tear-off calendar.
function calendar(){
 return p('M-39 -38L0 -70L39 -38')+e(0,-70,5,5,'#dad2ac',2)+
 r(-48,-40,96,104,'#c57e47',6)+r(-48,-44,96,101,paper,6)+
  r(-48,-44,96,30,'#d64832',5,2)+txt(0,-22,'MONTH '+shopDate().month,16,'round',paper)+
  txt(0,26,String(shopDate().date).padStart(2,'0'),44,'pack')+txt(0,48,dayName().toUpperCase(),14)+
 many(2,i=>r(i?27:-33,-50,6,13,'#e9dcc0',3,2))
}
// Draw the notebook shortcut for store records.
function notebook(){
 return r(-135,-46,270,112,'#8e3521',10)+
 many(2,i=>g(0,0,p('M0 -44Q21 -61 127 -51V54Q22 46 0 59Z','#e9c392')+
 p('M0 -49Q21 -67 126 -58V47Q26 39 0 54Z','#fff3d4')+
 many(6,j=>p(`M17 ${j*13-31}q30 -6 96 -3`,'none',1.5,'#c7ac8f')),`scale(${i?-1:1} 1)`))+
 many(8,i=>p(`M-10 ${i*13-42}q10 -10 20 0`,'none',5)+p(`M-10 ${i*13-43}q10 -10 20 0`,'none',2,'#e6cc9c'))+
 txt(-68,-39,'INVENTORY',17)+many(5,j=>p(`M-108 ${j*13-26}h${28+j*17%36}m20 0h9`,'none',2,'#927252'))+
 g(72,-4,r(-7,-46,14,89,'#2e584f',4,2)+r(-7,-38,14,10,'#f2b759',2,2)+p('M-7 43L0 60L7 43Z','#f2c691',2)+p('M-3 -22V31','none',2,'#81b2a3'),'rotate(31)')
}
// Preview the first four stocked products on the Presyo card.
function priceCard(){
 const items=stockedProducts().slice(0,4)
 return r(-82,-59,164,127,'#96522e',8)+r(-82,-65,164,126,'#ffdc9f',7)+
  r(-75,-59,150,113,'none',4,1.4)+txt(0,-32,'PRESYO',23,'pack','#9e3523')+p('M-62 -26H62','none',2)+
  many(4,j=>{
   const i=items[j],y=j*18-8
   if(i==null)return p(`M-60 ${y}H60`,'none',1.5,'#d4ab74')
   const name=goods[i][0],price=pesos(state.price[i])
   return txt(-25,y,name,Math.min(14,126/name.length))+txt(43,y,price,Math.min(15,73/price.length),'round',priceColor(i))
  })
}
// Keep loose paper behind the calculator, above the wooden cash cabinet.
function calc(){
  return g(-110,21,pesoSheet(100),'rotate(-15) scale(.6)')+
   g(37,1,pesoSheet(20),'rotate(18) scale(.49)')+
   r(-76,-60,152,136,'#191a1c',10)+r(-76,-67,152,136,'#383a3c',10)+
   r(-67,-60,134,42,'#b8b6ad',4,2)+r(-61,-55,122,32,'#bcc5ac',2,2)+
   `<g id="readout">${calcText()}</g>`+many(19,j=>g(j===18?32:j%4*32-48,Math.floor(j/4)*16-8,
   r(j===18?-30:-14,-7,j===18?60:28,14,j%4===3?'#222425':'#525455',3,0)+
   p('M-11 -6H11','none',1,'#82827f')+txt(0,5,[...'789÷456×123−0','00','.','+','C','←','='][j],13,'round',paper)))
}
// Shrink long expressions to fit the calculator display.
function calcText(){
 return txt(0,-28,expr||'0',Math.min(30,180/(expr.length||1)),'round','#203c30')
}
// Switch the phone illustration to its scanner pose during QR checkout.
function phone(){
 if(state.qrOffer)return r(-49,-76,98,152,'#25374e',15,4)+r(-42,-68,84,134,'#1265ab',10,0)+
  txt(0,-40,'Acash',22,'pack','white')+
  p('M-28 -11V-23H-16M16 -23H28V-11M28 17V29H16M-16 29H-28V17','none',5,'white')+
  p('M-33 3H33','none',5,'#74ffd1')+txt(0,55,'Scan',22,'round','white')
 return r(-48,-73,96,151,'#292834',13)+r(-48,-76,96,149,'#474047',13)+r(-41,-68,82,133,'#76beb7',8,2)+
  r(-18,-68,36,7,'#373135',3,1)+`<g class="clockDigits">${txt(0,-37,'',16,'round','#133e40')}</g>`+
  r(-34,-18,31,32,'#fff2b1',8,2)+p('M-29 -9H-25L-22 3H-11L-8 -6H-23','none',3,'#237469')+e(-21,8,2,2,ink,0)+e(-11,8,2,2,ink,0)+
  r(3,-18,31,32,'#ffac97',8,2)+p('M18 6V-10M10 -2L18 -10L26 -2','none',4,paper)+
   txt(0,42,'Phone',21,'round','#123f40')+p('M-10 57H10','none',3,paper)+
  (state.newCategory?e(31,-46,16,16,'#bf483d')+txt(31,-39,'!',21,'round',paper):'')+
  (acashNotify()?g(-37,-61,e(0,0,26,26,'#185c92')+txt(0,10,'₱',30,'round',paper)+
   e(19,-17,14,14,'#bf3838',2)+txt(19,-10,'1',20,'round','white')):'')
}
const bagShape='M-73 -34L-63 -84Q-54 -89 -38 -85L-36 -56Q-35 -39 -12 -41L8 -40Q35 -37 36 -56L40 -85Q54 -89 64 -84L73 -34L78 16L75 51L80 70Q46 77 12 74L-24 76L-80 71L-76 48L-79 12Z'
// Show the products inside the customer's cellophane bag.
function bagIcon(items=[]){
 // Draw the shared tingi pouch in front of the other products.
 const units=trayUnits(items)
 const contents=units.filter(u=>!u.sweets).map(u=>icon(u.v))
 for(const {sweets} of units.filter(u=>u.sweets)){
  const scale=Math.min(1,130/(118+(sweets.length-1)*62))
  contents.push(g(0,0,sweetPouch(sweets,false),`scale(${scale})`))
 }
 const packed=contents.map((art,i)=>{
  const row=Math.floor(i/3),n=Math.min(3,contents.length-row*3)
  const pos=i%3-(n-1)/2
  const scale=contents.length>3 ? .36 : n===3 ? .41 : .54
  return g(pos*(n===3?42:57),contents.length>3?row*41-3:19,art,`rotate(${pos*7}) scale(${scale})`)
 }).join('')
 return p(bagShape,'#c2edf966',3.5,'#527784')+
  p('M-69 -31Q-21 -45 9 -38Q43 -34 70 -32L59 55L-57 59Z','#e4fbff40',2,'#7fa6af99')+
  packed+p(bagShape,'#efffff26',0)+
  p('M-63 -82L-56 -46L-67 19L-57 56L-78 70L-71 6ZM62 -80L58 -43L69 1L58 57L78 69L73 13Z','#f1ffff73',1.8,'#7299a58c')+
  p('M-75 65L-56 58Q-11 66 56 58L75 66L20 70Z','#defaff66',1.7,'#67949c99')+
  p('M-54 -81L-49 -51M-65 -26L-70 8M-68 26L-65 43M49 -78L45 -54M62 -33L68 -6M64 30L62 43M-47 67L-13 69','none',4.5,'#ffffffec')+
  p('M-47 -39L-23 10L-39 -32ZM58 54L29 25L46 55ZM-65 55L-43 30L-56 57Z','#ffffff69',0)+
  p('M-37 -38Q-4 -27 35 -38M-68 64L-38 66M24 66L56 64','none',2.5,'#ffffffc9')
}
// Position the spare bag stack inside the packaging drawer.
function bags(x,y=754){
 return g(x,y,e(0,10,100,11,'#39170e55',0)+
  many(4,j=>g(j%2*4,-9-j*4,p(bagShape,'#d5f7ff55',3,'#6e949e'),'skewX(-24) scale(1 .36)'))+
  g(0,-25,bagIcon(),'skewX(-24) scale(1 .36)'))
}
// Choose the cash cabinet or upgraded register base.
function cash(){
 if(state.hasRegister)return registerBase()
 if(payingOut())return board(865,719,535,280,'#79412a')+drawerFront(865,719,535,148)+
  r(1049,792,162,22,'#b97b57',10)+r(1061,795,138,7,'#ffdb98',3,0)+drawerFront(865,867,535,132)
 const drawer=(x,y,w,h)=>drawerFront(x,y,w,h)+
  r(x+32,y+19,w-64,15,'#b07745',6,2)+r(x+35,y+20,w-70,5,'#ffe3a8',2,0)
 return board(865,719,535,280,'#8a4d2a')+
   drawer(878,736,250,100)+drawer(1136,736,250,100)+drawer(878,845,508,140)+
   e(1132,916,24,24,'#999690',2)+e(1132,916,17,17,'#ded0b9',2)+
   p('M1128 917A7 7 0 1 1 1136 917L1138 927H1126Z','#302e2d',0)+
   (state.cashOffer?`<g class="cashTarget"><rect x="865" y="718" width="535" height="148" rx="14" fill="#ffe36d22" stroke="#ffdf73" stroke-width="7" stroke-dasharray="15 9"/>`+
    g(1130,805,r(-115,-22,230,45,'#317560',15)+txt(0,8,'Cash cabinet',25,'round',paper))+'</g>':'')
}
// During a holdap the cabinet money becomes the payment source. Bills are dragged
// straight onto the holdaper; the bill that finishes the demand (or the coin dish
// for odd amounts) is outlined in gold, and bills already handed over show as paid.
function holdapCash(demand,paid=0){
 const remaining=Math.max(demand-paid,0)
 const note=holdapNotes.indexOf(remaining)
 // Amounts that match no bill get a coin dish in the two small-bill slots, so it
 // never covers the bills the player can still drag.
 const coins=note<0&&remaining>0
 const colors=['#ec9854','#ec7a76','#aa8ec4','#94b976']
 return board(865,719,535,210,'#79412a')+
  many(4,i=>g(895+i*122,721,many(3,j=>g(0,-4*j,r(0,23,108,90,colors[i],4,2)))+
   e(57,52,24,30,'#ffffff60',1)+txt(56,49,'₱'+holdapNotes[i],19))+
   (holdapNotes[i]>remaining?r(0,0,108,52,'#40202a45',5,0):''))+
  (coins?hit('holdap'+remaining,`Drag ${pesos(remaining)} to the holdaper`,
   `<rect x="889" y="720" width="238" height="59" rx="12" fill="transparent"/>`+
   `<rect class="holdapTab" x="892" y="727" width="232" height="48" rx="12"/>`+
   r(905,733,200,42,'#ffe3a7',10,3)+g(938,754,tenderArt(remaining),'scale(.44)')+
   txt(990,763,pesos(remaining),24,'round','#7c3c22')):'')+
  drawerFront(865,771,535,96)+r(1049,807,162,22,'#b97b57',10)+r(1061,810,138,7,'#ffdb98',3,0)+drawerFront(865,867,535,132)+
  g(1130,806,r(-120,-22,240,45,'#317560',15)+txt(0,9,paid?`Paid ${pesos(paid)} / ${pesos(demand)}`:'Cash cabinet',paid?19:24,'round',paper))+
  many(4,i=>{
   if(coins&&i<2)return ''
   const x=895+i*122
   return hit('holdap'+holdapNotes[i],`Drag ${pesos(holdapNotes[i])} to the holdaper`,
    `<rect x="${x-6}" y="720" width="120" height="59" rx="12" fill="transparent"/>`+
    (i===note?`<rect class="holdapTab" x="${x-4}" y="726" width="116" height="50" rx="12"/>`:''))
  })
}
// Draw the customer's phone and the target for a QR scan.
function customerQRPhone(skin){
 // In-game QR artwork; the drop target is the customer's phone.
 const finder=(x,y)=>r(x,y,7,7,'#142b48',0,0)+r(x+1,y+1,5,5,'white',0,0)+r(x+2,y+2,3,3,'#142b48',0,0)
 const marks=many(441,i=>{
  const x=i%21,y=Math.floor(i/21)
  if((x<8||x>12)&&y<8||x<8&&y>12)return ''
  return (i*13+x*y+Number(state.qrOffer))%11<5?`M${x} ${y}h1v1h-1Z`:''
 })
 return p('M66 146Q80 190 153 138L131 106L92 130Z',skin)+
  g(171,75,`<g id="customerQR" role="img" aria-label="Customer’s Acash QR code">`+
   r(-65,-88,130,176,'#243750',18,4)+r(-58,-81,116,162,'#196cb8',12,0)+
   txt(0,-56,'Acash',23,'pack','white')+r(-53,-47,106,106,'white',7,0)+
   g(-42,-36,finder(0,0)+finder(14,0)+finder(0,14)+p(marks,'#142b48',0),'scale(4)')+
   r(-16,69,32,4,'white',2,0)+'</g>'+
   g(-63,43,e(0,0,13,21,skin)+p('M-10 0H3M-9 8H2','none',2),'rotate(-16)'))
}
// Show the request to pay electronically.
function qrPaymentSpeech(){
 return g(867,191,r(-130,0,260,139,'#fffbe9',24,4)+
  p('M-128 101Q-136 118 -159 125Q-132 126 -115 119','#fffbe9')+
  txt(0,34,'Acash po!',29,'pack','#145d9e')+txt(0,69,pesos(total()),31,'round','#306951')+
  txt(0,99,'Drag your phone',22)+txt(0,125,'to my QR code.',22))
}
// Announce the amount being offered before cash collection.
function paymentSpeech(){
 return g(882,199,p('M-86 0H86Q116 0 116 30V68Q116 98 86 98H-58Q-85 129 -132 126Q-103 112 -99 96Q-116 89 -116 68V30Q-116 0 -86 0Z','#fffae8',4)+
  txt(0,40,'Bayad po!',30,'pack','#993820')+txt(0,78,pesos(state.cashOffer),32,'round','#306951'))
}
// Scale coins and bills for the customer's hand.
function tenderArt(value){
 if(value<20)return g(0,0,changePiece(value),'scale(1.29)')
 const color={20:'#ffb260',50:'#ff928b',100:'#c7a4ed',200:'#a4d586',500:'#ffe077',1000:'#91c9ef'}[value]||'#e9b46c'
 return r(-82,-38,164,76,color,7,4)+r(-75,-31,150,62,'#fff4ce55',5,2)+
  many(2,j=>g(j?60:-60,0,e(0,0,11,22,color,1.5)+flower(0,0,.58)))+
  e(0,0,47,27,'#fff8d8aa',1.5)+txt(0,10,pesos(value),value>=1000?26:31,'round','#462d27')
}
// Draw offered or returned money in the visitor's grip.
function customerCash(skin){
 const value=state.cashOffer||state.walkout.tender,grip=value<20?26:66
 const hands=art=>(wetDay()?[1]:[-1,1]).map(s=>g(0,0,art,`scale(${s} 1)`)).join('')
 const money=g(0,124,r(-91,-44,182,91,'transparent',0,0)+tenderArt(value)+
  hands(g(grip,19,e(0,0,14,18,skin,3)+p('M-7 4H6M-6 10H5','none',2))))
 return `<g class="${state.walkout?'cashReturned':'cashOffer'}">`+
   hands(p(`M85 137Q108 164 76 169L${grip} 166L${grip-9} 132L66 133Z`,skin))+
   (state.walkout?money:hit('customerCash',`Drag ${pesos(value)} to the cash ${state.hasRegister?'register':'cabinet'}`,money))+'</g>'
}
// Render a single denomination as a coin or note.
function changePiece(v){
 if(v<20)return e(0,3,29,29,'#956634')+e(0,0,29,29,v<1?'#ed996b':v===1?'#d1d0c0':'#ffcf62')+
  e(0,0,23,23,v===10?'#ffed9f':'#fff8db66',2)+txt(0,8,denomination(v),21)
 return r(-59,-27,118,58,{20:'#ffb260',50:'#f99c94',100:'#c4a2dd'}[v],5)+
  r(-53,-21,106,46,'#fff8ce44',4,1.5)+e(0,2,22,22,'#fffae580',1)+txt(0,10,'₱'+v,22)
}
// Limit the visual depth of repeated denominations while retaining their count.
function stackedChange(v,count){
 const depth=Math.min(4,count-1)
 return g(0,-depth*2,many(depth,i=>g(0,(depth-i)*5,changePiece(v)))+changePiece(v),`scale(${v<20?'.85':'.9'} .78)`)
}
// Draw the compact cash drawer used during change corrections.
function smallDrawer(){
  return g(1180,701,board(-274,-162,548,267)+r(-260,-153,520,212,'#efad63',6)+
  values.map((v,i)=>g(i<6?(i%3-1)*170:(i-8)*102,i<3?-118:i<6?-48:22,
   r(i<6?-81:-47,-31,i<6?162:94,62,'#87472b',5,3)+
   hit('repay'+v,'Drag '+pesos(v)+' to the table',r(i<6?-77:-48,-31,i<6?154:96,62,'transparent',0,0)+stackedChange(v,5)))).join('')+
  hit('cash','Close cash drawer',r(-258,62,516,39,'#d48d51',5)+txt(0,89,'Close drawer',20)),'scale(.86 1)')
}
// Print line items from the saved receipt for a disputed sale.
function receiptPaper(){
 const {lines,total}=state.receipt
 const spacing=lines.length>3?15:21
 return g(395,610,r(-94,-66,188,139,'#874b2a66',3,0)+r(-97,-70,188,138,'#fff9e5',3,2)+
  txt(-3,-47,'Resibo',20,'script','#9b3927')+
  p('M-86 -40H80M-86 28H80','none',1.5,'#ac8665')+
  lines.map(({name,qty,price},j)=>`<text x="-86" y="${-22+j*spacing}" font-family="round" font-size="14" stroke="none" fill="${ink}">${qty}× ${name}</text>`+
   txt(59,-22+j*spacing,pesos(qty*price),15)).join('')+
  txt(-3,45,'Total  '+pesos(total),17)+txt(-3,61,'Tap to review',13,'round','#963724'),'rotate(-5)')
}
// Lay out change corrections in front of the customer.
function customerTray(){
 const pieces=state.correction||[]
 const stacks=values.filter(v=>pieces.includes(v))
  return `<g tabindex="0" role="group" aria-label="Customer change">`+
 r(-170,-34,340,73,'transparent',0,0)+
 (stacks.length?stacks.map((v,i)=>g((i-(stacks.length-1)/2)*Math.min(80,315/stacks.length),-12,
  stackedChange(v,pieces.filter(p=>p===v).length)+txt(0,55,'×'+pieces.filter(p=>p===v).length,24),`scale(${Math.min(.62,2.4/stacks.length)})`)).join(''):
  txt(0,-6,state.receipt?.refunding?'Customer’s refund':'Customer’s change',23))+
  (stacks.length?'':txt(0,34,drawerOpen?'Drag money here':state.hasRegister?'Open the cash register →':'Open the cash cabinet →',19,'round','#81331f'))+'</g>'
}
// Convert individual products into visible units, grouping sweets into pouches.
function trayUnits(items){
 const units=[]
 for(let j=0;j<items.length;j++){
  const v=items[j]
  if(sweetItems.includes(v)){
   let unit=units.find(u=>u.sweets&&u.sweets.length<5)
   if(!unit){unit={sweets:[]};units.push(unit)}
   unit.sweets.push({v,j})
  }else units.push({v,j})
 }
 return units
}
// Position packed units and their controls for checkout or handover.
function trayItems(items,handing=false){
 const units=trayUnits(items)
 const gap=12,widths=units.map(u=>u.sweets?(118+(u.sweets.length-1)*62)*.68:92)
 const total=widths.reduce((a,b)=>a+b,0)+gap*(units.length-1),fit=Math.min(1,438/total)
 let cursor=-total*fit/2
 return units.map((u,k)=>{
  const width=widths[k]*fit,cx=cursor+width/2
  cursor+=width+gap*fit
  if(u.sweets)return g(cx,-6,handing?hit('give'+k,'Hand the pouch to the customer',sweetPouch(u.sweets,false)):sweetPouch(u.sweets),`scale(${.68*fit})`)
  return g(cx,-9,hit((handing?'give':'remove')+(handing?k:u.j),(handing?'Hand ':'Remove ')+goods[u.v][0],icon(u.v)),`scale(${.75*fit})`)
 }).join('')
}
// Show the total quantity held behind the displays.
function stockDrawer(){
 const count=storedItems().reduce((sum,i)=>sum+inDrawer(i),0)
 return `<g id="stockDrawer">`+hit('storage',`Stock drawer • ${count} stored`,
  r(538,721,277,144,'transparent',0,0)+
  r(612,746,134,21,'#9d5a2f',8)+r(623,749,112,9,'#f6c37f',4,2)+
  r(549,786,255,50,'#85462c',7)+r(552,785,249,46,'#ffe3a7',6,2)+
  txt(677,815,`STOCK DRAWER · ${count}`,20))+'</g>'
}
// Paginate stored products and expose their draggable stock targets.
function openStockDrawer(){
 const all=storedItems(),pages=Math.max(1,Math.ceil(all.length/20))
 drawerPage=Math.max(0,Math.min(drawerPage,pages-1))
 const items=all.slice(drawerPage*20,drawerPage*20+20)
 const columns=Math.min(10,Math.max(4,items.length))
 const spacing=Math.min(136,1360/columns)
 const w=columns*spacing+40,h=items.length>10?442:270
 const contents=items.map((i,j)=>{
  const x=20+(j%columns+.5)*spacing,y=131+Math.floor(j/columns)*172
  return g(x,y,hit('stored'+i,`${goods[i][0]} • ${inDrawer(i)} stored`,
   r(-65,-70,130,167,placing===i?'#ffdd80':'#61321e55',10,2)+
   e(0,50,48,8,'#431d1666',0)+g(0,-5,displayArt(i),`scale(${i===16?.69:.84})`)+
   r(-45,58,90,33,paper,7,2)+txt(0,82,'× '+inDrawer(i),23)),`scale(${spacing/136})`)
 }).join('')
 return `<g id="openStock">`+g((1440-w)/2,992-h,
  r(0,6,w,h,'#592c1e',15,4)+r(0,0,w,h,'#da8d4d',15,4)+
  r(12,53,w-24,h-84,'#a66337',9)+r(12,53,w-24,h-84,'url(#grain)',9,0)+
   txt(w/2,37,pages>1?`Stock Drawer · ${drawerPage+1}/${pages}`:'Stock Drawer',31,'pack',ink)+
   (drawerPage?hit('drawerPrev','Previous products',r(12,6,52,42,paper,10)+txt(38,37,'‹',36)):'')+
   (drawerPage+1<pages?hit('drawerNext','More products',r(w-126,6,52,42,paper,10)+txt(w-100,37,'›',36)):'')+
  hit('storage','Close stock drawer',e(w-30,27,21,21,'#b33d29')+txt(w-30,36,'×',30,'round',paper))+
  (contents||txt(w/2,151,'Drawer empty',27,'round',paper))+
  r(w/2-76,h-23,152,16,'#87512d',7,2)+r(w/2-68,h-21,136,6,gold,3,0))+'</g>'
}
// List cold products available with the current equipment.
function fridgePanel(){
 const ids=state.hasFridge?coldIds:coldIds.slice(0,2)
 const width=ids.length*155+24
 return g(677-width/2,702,r(0,0,width,171,'#487d94',20,4)+
  r(6,5,width-12,157,'#d6f5f5',16,2)+ids.map((i,j)=>{
   const name=goods[i][0],qty=remainingUnits(i,state.stock[i]),available=canOrder(i)
   const caption=state.stock[i]?`${pesos(state.price[i])} × ${qty}`:available?'Restock':`Level ${requiredLevel.get(i)}`
   const art=r(-74,-73,148,145,qty?'#f8ffff':'#b8d7e0',10,2)+
    txt(0,-50,name,Math.min(23,222/name.length),'pack','#21506b')+
    `<g opacity="${qty?1:.4}">${g(0,-5,icon(i),'scale(.57)')}</g>`+
    r(-70,37,140,31,qty?'#fdf1cf':'#d6f5f5',7,0)+
    txt(0,60,caption,Math.min(22,222/caption.length),'round',priceColor(i,'#204f66'))
   return g(89+j*155,84,qty||available&&!state.stock[i]?hit(qty?'buy'+i:'coldOrder'+i,`${name} · ${caption}`,art):art)
  }).join(''))
}
// Highlight the refrigerator when the next delivery belongs there.
function refrigerator(){
 const batch=state.delivery?.[0],delivery=batch?.kind==='product'&&inCooler(batch.i)
 if(state.hasFridge&&!delivery)return drawerFront(537,870,279,125)+sprig('paw',677,933,1.05)
 const filled=coldIds.filter(i=>state.stock[i]>0)
 const label=delivery?'Store frozen delivery in refrigerator':'Refrigerator · Hover or tap to view frozen stock'
 const packs=filled.slice(0,3).map((i,j)=>g(48+j*32,56,icon(i),`rotate(${j*9-9}) scale(.46)`)).join('')
 const door=g(537,870,hit(delivery?'fridge':'meshFridge',label,
  r(0,5,279,124,'#57879a',15,4)+r(0,0,279,122,'#b9eae8',15,4)+
  r(11,11,136,97,'#5f99ae',11,3)+r(16,16,126,77,'#9ad5e3',7,0)+packs+
  p('M18 94H140','none',5,'#f8ffff')+p('M25 52L54 20M67 20L49 40','none',5,'#ffffff85')+
  r(152,34,9,50,paper,5,2)+r(168,13,101,76,'#f6fffb',10,2)+
  txt(218,45,state.hasFridge?'FRIDGE':'❄ ICE',23,'pack','#29668a')+
  txt(218,74,`${filled.length}/${state.hasFridge?coldIds.length:2} ▲`,20,'round','#276386')+
  many(6,j=>r(173+j*16,98,10,10,'#6398a1',4,1))+
  (delivery?'<rect class="stockTarget" width="279" height="126" rx="15"/>':'')))
 return delivery?door:`<g class="meshSide" data-side="Fridge">${door}<g class="meshPanel"></g></g>`
}
// The same can appears in Orders, the delivery box and the bottom-right drawer.
let canMarkup,foodDrawerCache
function catFoodCan(){
 return canMarkup??='<g class="catFoodCan">'+r(-51,-46,102,94,'#30998d',12,4)+
  r(-51,29,102,16,'#ffca69',6,2)+e(0,-43,51,13,'#fff4d8',4)+
  e(0,-43,39,7,'#cfb493',2)+e(10,-44,11,4,'#fff6d3',2)+
  g(0,3,catFace(),'scale(.55)')+heart(34,16,.32)+'</g>'
}
function catFoodDrawer(){
 const fed=state.catFedDay===state.day
 // Counter redraws are frequent. Keep only the current drawer, including
 // whether a delivery has temporarily replaced its interactive hit area.
 const count=state.catFood,delivery=!!state.delivery
 if(foodDrawerCache&&foodDrawerCache.count===count&&foodDrawerCache.fed===fed&&foodDrawerCache.delivery===delivery)return foodDrawerCache.markup
 const label=fed?'Fed today':count?'Drag to cat':'Order'
 // Keep the hit area fixed while the wooden front slides down.
 const body=g(865,867,
  r(0,0,535,132,'url(#drawerWell)',9,3)+
  '<g class="catDrawerItems" pointer-events="none">'+
   many(catFoodLimit,i=>g(68+i*97,52,e(0,32,43,7,'#29130d88',0)+
    (i<count?g(0,0,catFoodCan(),'scale(.74)'):'')))+
   r(319,15,195,62,fed?'#c9ebcb':'#fff0c9',9,3)+
   txt(416,41,`Cat food · ${count}/${catFoodLimit}`,24,'pack')+
   txt(416,66,label,22,'round','#79412a')+
   r(4,74,527,17,'url(#drawerLip)',0,0)+'</g>'+
  '<g class="catDrawerFront" pointer-events="none">'+drawerFront(0,0,535,132)+'</g>'+
  '<g class="catDrawerPull" pointer-events="none">'+g(267,65,
   e(0,5,30,27,'#925630')+e(0,0,29,27,'#d89d68')+sprig('paw',0,1,.81))+'</g>')
 const markup=delivery?body:hit('feedCat',`Cat food · ${count} of ${catFoodLimit} · ${label}`,body)
 foodDrawerCache={count,fed,delivery,markup}
 return markup
}
// Assemble the tools, packaging drawer and fixtures for the active encounter.
function counter(){
 const holdaper=state.threat?.kind==='holdaper'&&state.threat.guardId==null
 return many(3,i=>board(0,712+i*105,1440,105,'#874427'))+
 postBottom(0)+postBottom(500)+postBottom(818)+postBottom(1412)+
   `<g class="packDrawer">`+
   r(42,712,448,94,'url(#drawerWell)',10,3)+p('M53 720H479','none',2,'#b87c54aa')+
   `<g class="packDrawerItems">`+
    (state.bags?bags(156,776):'')+
    (state.plastic?many(3,j=>g(363+9*j,762-j*4,sweetPouch([]),'scale(.68)')):'')+
   `</g>`+
   `<g class="packDrawerFront">`+
    r(46,736,440,24,'url(#drawerLip)',0,0)+
    drawerFront(34,758,464,106)+
    [156,372].map(cx=>r(cx-27,773,54,13,'#9d5a2f',6,2)+r(cx-21,776,42,6,'#f6c37f',3,1)).join('')+
    r(54,801,204,38,paper,9)+txt(156,827,`Cellophane · ${state.bags}`,20)+
    r(270,801,204,38,paper,9)+txt(372,827,`Tingi · ${state.plastic}`,20)+
   `</g>`+
   hit(state.bags?'bags':'orderPackaging','Cellophane bags · '+state.bags,r(36,696,230,168,'transparent',0,0))+
   hit('orderPackaging','Tingi plastic · 5 sweets per pouch',r(264,696,232,168,'transparent',0,0))+
  `</g>`+
   (holdaper?holdapCash(state.threat.demand,state.threat.paid):hit(state.feedback?'cash':'cabinet',state.hasRegister?'Register drawer':'Money cabinet',cash()))+
   drawerFront(536,720,281,147)+stockDrawer()+
  `<g id="deskTools">`+hit('book','Inventory logbook',g(161,613,notebook(),'rotate(-6) skewX(10) scale(1 .88)'))+
  (state.feedback<0&&state.receipt?hit('receipt','Review customer receipt',receiptPaper()):
   state.stock.some(Boolean)?hit('prices','Price card',g(390,613,priceCard(),'rotate(-6) skewX(9) scale(.94 .91)')):'')+
 (state.hasRegister?hit('calc','Cash register',g(1120,611,registerArt(registerReadout()))):
    hit('calc','Calculator',g(1108,610,calc(),'scale(1.13 1.12)')))+
   hit('phone',state.qrOffer?'Drag phone to customer QR code or press Enter to scan':'Cellphone • Orders and upgrades',g(1321,611,phone(),'rotate(6) skewX(-6) scale(1.34 1.09)'))+'</g>'+gardenTrim()+refrigerator()+
   (holdaper||state.cashOffer||state.payment||state.feedback||state.riderPayment||payingOut()?'':catFoodDrawer())
}
// Select the tray contents or payout target for this transaction.
function tabletop(items){
 if(payingOut())return g(725,610,r(-241,-75,482,150,'transparent',0,0))
 const space=r(-241,-75,482,150,'transparent',0,0)
 const packed=needsBag(items)&&(state.qrOffer||state.cashOffer||state.payment||state.handover||state.feedback>0)
 const goodsOnTable=packed?hit(state.handover?'give0':'pay',state.handover?'Hand the bag to the customer':'Packed order',g(0,4,bagIcon(items),'scale(.91)')):trayItems(items,!!state.handover)
 return g(725,610,
  (state.handover||state.feedback?space:hit('tray','Table • View customer order',space))+
  (state.feedback<0?customerTray():`<g class="tableGoods">${goodsOnTable}</g>`))
}
// Continue a vertical storefront beam below the countertop.
function postBottom(x){return board(x,710,32,341,'url(#beam)')}
// Switch between the customer's request and the shop's sold-out reply.
function orderConversation(){
 const missing=state.order.find(([i])=>!state.stock[i])
 if(!missing)return hit('tray','View customer order',customerBubble('order',speech()))
 if(replyingTo===state.order){
  const name=goods[missing[0]][0]
  return g(856,386,`<g class="shopReply" role="status">`+
   p('M-142 -47Q-142 -73 -116 -73H116Q142 -73 142 -47V12Q142 38 116 38H-17L-56 67L-51 38H-116Q-142 38 -142 12Z','#e2f5da',4,'#376550')+
   txt(0,-31,'Wala po kaming',28,'pack','#24573f')+
   txt(0,9,`${name} ngayon.`,Math.min(27,435/(name.length+8)),'round','#24573f')+'</g>')
 }
 return customerBubble('order',speech(state.order,state.customer,missing[0]))
}
// Size the bubble to the order and make unavailable lines selectable.
function speech(order=state.order,who=state.customer,missing){
 let lines=order.map(([i,n])=>`${n}× ${saleName(i)}`)
 const gap=missing===undefined?33:43
 let h=76+lines.length*gap
 return g(882,199,p(`M-86 0H86Q116 0 116 30V${h-30}Q116 ${h} 86 ${h}H-58Q-85 ${h+31} -132 ${h+28}Q-103 ${h+14} -99 ${h-2}Q-116 ${h-9} -116 ${h-32}V30Q-116 0 -86 0Z`,'#fffae8',4)+
  txt(0,42,state.tableOrder?(state.party?.round?'Isa pa po!':'Para sa mesa'):who%2?'Pabili po!':'Pabili po:',state.tableOrder?25:31,'pack','#993820')+
   lines.map((v,j)=>{
    const y=78+j*gap,size=Math.min(24,355/v.length)
    if(missing===undefined)return txt(0,y,v,size)
    const i=order[j][0],out=i===missing
    return hit(out?'unavailable'+i:'tray',out?`${goods[i][0]} is unavailable. Ask for another item.`:'View customer order',
     r(-110,y-30,220,42,'transparent',0,0)+txt(0,y,v,size,'round',out?'#bb2225':ink))
   }).join(''))
}
// Thank the player while the customer waits for the paid goods.
function handoverSpeech(){
 return g(882,199,p('M-86 0H86Q116 0 116 30V56Q116 86 86 86H-58Q-85 117 -132 114Q-103 100 -99 84Q-116 77 -116 54V30Q-116 0 -86 0Z','#fffae8',4)+
  txt(0,35,'Maraming',28,'pack','#993820')+txt(0,68,'salamat po!',28,'pack','#993820'))
}
// Distinguish a gate closure, expired patience and a refund request.
function walkoutSpeech(){
 const {refund,tender}=state.walkout
 if(state.walkout.reason==='mesh'&&!refund)return g(882,181,
  p('M-86 0H86Q116 0 116 30V52Q116 82 86 82H-58Q-85 113 -132 110Q-103 96 -99 80Q-116 73 -116 50V30Q-116 0 -86 0Z','#ffe5ce',4,'#a53728')+
  txt(0,51,'Sinara niyo?',30,'pack','#b42e21'))
 // After change was given, the original bill and the net refund can differ.
 const lines=refund?['Pakibalik ang',refund===tender?`${pesos(refund)} ko!`:'bayad ko!']:['Huwag na lang!']
 return g(882,199,p('M-86 0H86Q116 0 116 30V93Q116 123 86 123H-58Q-85 154 -132 151Q-103 137 -99 121Q-116 114 -116 93V30Q-116 0 -86 0Z','#ffe5ce',4,'#a53728')+
  txt(0,41,state.walkout.reason==='roach'?'May ipis!':state.walkout.reason==='mesh'?'Sinara niyo?':'Ang tagal!',33,'pack','#b42e21')+
  lines.map((line,i)=>txt(0,refund?75+i*30:86,line,24)).join(''))
}
// Only show a scheduled delivery rider during the current day's service hours.
const riderPresent=()=>state.delivery&&ordersOpen()&&state.deliveryDay===state.day
// Draw the uniformed side view for arrivals and departures.
function walkingRider(){
 const uniform='#14746c',skin='#f4b37e'
 return `<g class="riderWalk"><g class="footsteps">`+
  r(-103,66,71,117,'#12615c',12,4)+r(-104,95,70,14,gold,3,2)+
  p('M-60 185Q-64 75 -7 72Q59 65 61 185Z',uniform,4)+
  p('M26 83L41 182','none',12,gold)+
  `<g class="swing">`+p('M-29 120L-30 185Q-23 209 -2 191L4 120Z',skin,4)+
  p('M-42 127Q-44 82 -13 84Q16 85 13 130Z',uniform,4)+'</g>'+
  p('M-58 7Q-65 -93 20 -87Q81 -84 82 12L94 25Q96 31 82 33C78 91 -42 92 -58 7Z',skin,4)+
  p('M-93 32Q-119 -111 -14 -118Q74 -124 92 -38L-14 -25L-29 49Z','#199387',5)+
  p('M20 -116Q42 -96 54 -44L72 -43Q58 -91 44 -107Z',gold,0)+
  p('M-18 -38Q48 -65 115 -40L111 -26Q44 -39 -18 -17Z','#264955',4)+
  e(-31,11,26,31,'#225254',4)+e(-31,11,12,16,gold,2)+
  p('M34 -6Q46 -14 56 -6')+e(47,16,9,13,ink,1)+e(50,12,4,4,'white',0)+
  e(31,37,15,9,'#ff8b88',0)+p('M59 44Q66 51 77 45','none',3)+'</g></g>'
}
// Pair the walking pose with the rider facing the counter.
function deliveryRider(){
 return walkingRider()+'<g class="riderArrival">'+g(623,342,
  p('M-103 179Q-113 75 -34 64H34Q113 75 103 179Z','#14746c',4)+
  p('M-61 83L-47 177M61 83L47 177','none',16,gold)+
  p('M-25 75L0 110L25 75M0 110V173')+
  r(-101,-116,202,184,'#12615c',79,5)+e(0,0,81,84,'#f4b37e',4)+
  p('M-104 7C-128 -195 128 -195 104 7L84 25L76 -38H-76L-84 25Z','#199387',4)+
  p('M-19 -124Q0 -129 19 -124L12 -51H-12Z',gold,0)+
  p('M-92 -40Q0 -73 92 -40L76 -24Q0 -42 -76 -24Z','#264955',4)+
  p('M-78 -74Q-68 -97 -44 -103','none',7,'#bceadd')+
  [-1,1].map(s=>g(0,0,e(94,10,15,27,'#225254')+e(94,10,7,15,gold,1)+
   p('M21 -5Q35 -14 48 -5')+e(35,13,8,12,ink)+e(33,9,3,4,'white',0)+e(49,33,14,7,'#ef8662',0),`scale(${s} 1)`)).join('')+
  p('M-17 45Q0 51 17 45Q0 75 -17 45Z','#a64036')+p('M-12 48H12','none',4,paper))+'</g>'
}
// Show the current delivery or its pending status at the window.
function deliveryScene(){
 const present=riderPresent()
 const {kind,i,qty}=state.delivery[0]
 const product=kind==='product',food=kind==='catFood',name=food?'Cat food':product?goods[i][0]:kind==='weapon'?weaponNames[i]:kind==='bags'?'Cellophane bags':'Tingi plastic'
 const canDisplay=product&&state.layout.some((id,slot)=>fitsShelf(i,slot)&&(id==null||id===i))
 const parcel=food?catFoodCan():product?displayArt(i):kind==='weapon'?weapons[i]():kind==='bags'?bagIcon():many(3,j=>g(j*6-6,j*4,sweetPouch([])))
 const box=g(863,422,
  r(-108,-36,216,136,'#d89149',5)+p('M-108 -36L-87 -83H87L108 -36Z','#935329')+
  p('M-108 -36L-87 -83L-123 -113L-144 -64ZM108 -36L87 -83L123 -113L144 -64Z','#f5c578')+
  p('M-18 7H18V100H-18Z','#f6c883',0)+
  hit('parcel',`Unpack ${qty} × ${name}`,r(-90,-160,180,128,'transparent',0,0)+g(0,-93,parcel,`scale(${i===16?.92:1.08})`))+
  p('M-108 -36H108L127 1H-127Z','#f9c97c')+r(-93,16,186,68,paper,5,2)+
       txt(0,44,`${qty} × ${name}`,kind==='bags'?16:qty>=100?18:21,'pack')+txt(0,70,food?'Under cash ↓':product&&isCold(i)?'Drag to fridge':product?(canDisplay?'Shelf or drawer':'Drag to drawer'):kind==='weapon'?'Paw drawer':'Drag to bags',19,'round','#11635b'))
 return `<g class="delivery" role="group" aria-label="${present?'Delivery rider':'Delivered parcels'}">${box}`+
   g(863,214,state.delivery.length>1?
    hit('nextParcel','Show next item in box',r(-119,-36,238,72,'#fffbe9',25)+txt(0,-6,`${state.delivery.length} items left`,25,'pack','#993820')+txt(0,21,'Next item ›',22,'round','#11635b')):
    r(-119,-36,238,72,'#fffbe9',25)+txt(0,10,present?'Delivery po!':'Delivered',32,'pack','#993820'))+'</g>'
}
