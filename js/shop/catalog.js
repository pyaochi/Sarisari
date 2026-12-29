// Product IDs are saved in orders, shelves and deliveries. Keep existing IDs stable.
const categories=[
 {name:'Junk Foods',ids:goods.flatMap((_,i)=>isSnack(i)?[i]:[])},
 {name:'Candies & Sweets',ids:[4,5,6,19]},
 {name:'Beverages',ids:[13,14,15,17]},
 {name:'Powdered Drinks',ids:[10,11,12,18]},
 {name:'Canned Goods',ids:[7,8,9]},
 {name:'Ice & Ice Candy',ids:[iceId,16]}
]
const milestones=[]
// The final letter uses the same targets without adding a playable level.
const levelTargets=level=>({sales:100*(level+1),cash:1000*(level-1)-250*Math.max(0,level-9)})
// Register the next unlock and its daily sales and total cash goals.
function addMilestone(name,ids){
 const level=milestones.length+2
 const goal={name,ids,level,...levelTargets(level)}
 milestones.push(goal)
 return goal
}
// The first four snacks are available at Level 1. Level 2 expands the same category.
const moreSnacks=addMilestone('More Junk Foods',[])
// Append each product batch before assigning its IDs to a milestone.
function addLevels(levels){
 for(const [name,products] of levels){
  const ids=products.map(([label,price,color,shape])=>goods.push([label,price,color,'catalog',shape])-1)
  addMilestone(name,ids)
 }
}
addLevels([
 ['Instant Noodles',[
  ['Pancit Canton',16,'#529459','noodles'],['Cup Noodles',28,'#d5523a','cup'],['Beef Mami',13,'#d08336','noodles']]],
 ['Bread & Biscuits',[
  ['Pandesal',5,'#e6a95e','bread'],['Butter Biscuits',12,'#3988ad','cookie'],['Crackers',10,'#c05257','cookie']]],
 ['Rice & Grains',[
  ['Rice',55,'#588e63','sack'],['Flour',38,'#648dc8','sack'],['Oats',35,'#ad4946','sack']]],
 ['Condiments',[
  ['Soy Sauce',18,'#713e32','sauce'],['Vinegar',15,'#e8cb77','sauce'],['Ketchup',25,'#ce4736','sauce']]],
 ['Fresh Products',[
  ['Egg',9,'#ffdeb1','egg'],['Onion',8,'#c65c86','bulb'],['Garlic',7,'#fff2d3','bulb']]],
 ['Frozen Products',[
  ['Hotdogs',45,'#db5753','sealed'],['Tocino',65,'#bd4167','sealed']]],
 ['Dairy Products',[
  ['Milk',32,'#629dd2','carton'],['Cheese',38,'#f9bf42','box'],['Butter',35,'#e58c3b','box']]],
 ['Personal Care',[
  ['Shampoo',8,'#8f69b7','pouch'],['Soap',22,'#ecc078','box'],['Toothpaste',25,'#41aaa7','box']]],
 ['Household Supplies',[
  ['Detergent',12,'#36a092','pouch'],['Dish Soap',20,'#60a944','sauce'],['Bleach',18,'#4884be','sauce']]],
 ['Baby Essentials',[
  ['Diapers',35,'#6da9db','pouch'],['Baby Wipes',28,'#dd84a1','box']]],
 ['School Supplies',[
  ['Ballpen',10,'#3c71b4','pen'],['Pencil',7,'#f8ae30','pen'],['Notebook',20,'#67ab8d','book'],['Crayons',35,'#e0873b','box']]],
 ['Miscellaneous',[
  ['Batteries',25,'#518a9d','battery'],['Candles',15,'#e0a34d','box'],['Matches',5,'#ad5045','box']]]
])
// Append batches after all earlier releases so saved product IDs never shift.
const additions=[
 ['Junk Foods',['Puffs',12,'#be4f87','curl'],['Kanto',15,'#007f79','triangle'],['Tubi',10,'#7455b5','ring'],['Piko',14,'#cc4525','stick']],
 ['Candies & Sweets',['Polvoron',8,'#eba844','box'],['Yema Bites',10,'#e98838','pouch'],['Pastillas',12,'#798fce','box']],
 ['Beverages',['Water',12,'#abe6f4','drink'],['Buko Juice',20,'#7ab368','carton'],['Mango Juice',18,'#efa72d','carton']],
 ['Powdered Drinks',['Salabat',9,'#c47935','pouch'],['Calamansi Mix',10,'#85b43e','pouch'],['Melon Mix',10,'#f6946d','pouch']],
 ['Canned Goods',['Meat Loaf',32,'#b34351','tin'],['Pork & Beans',26,'#da752e','tin'],['Corn',35,'#53904f','tin']],
 ['Instant Noodles',['Chicken Mami',14,'#e29b2c','noodles'],['Spicy Cup',30,'#af3646','cup']],
 ['Bread & Biscuits',['Otap',15,'#ab6342','cookie'],['Barquillos',20,'#9d5b94','box']],
 ['Rice & Grains',['Malagkit',65,'#926bb7','sack'],['Brown Rice',70,'#ba7042','sack']],
 ['Condiments',['Patis',18,'#a35a2a','sauce'],['Cooking Oil',30,'#efc14a','sauce']],
 ['Fresh Products',['Tomato',6,'#ec5640','fruit'],['Calamansi',3,'#99be47','fruit']],
 ['Frozen Products',['Longganisa',55,'#be5438','sealed'],['Skinless',50,'#ed8167','sealed']],
 ['Dairy Products',['Evap Milk',32,'#569acb','tin'],['Cream',38,'#c494ca','carton']],
 ['Personal Care',['Conditioner',8,'#d56599','pouch'],['Toothbrush',20,'#4698c5','brush']],
 ['Household Supplies',['Fabric Softener',9,'#a470c6','pouch'],['Sponge',12,'#f8c648','sponge']],
 ['Baby Essentials',['Baby Oil',35,'#a9dbee','sauce'],['Baby Soap',28,'#eba6b8','box']],
 ['School Supplies',['Yellow Pad',35,'#ffcf5b','book'],['Glue',15,'#e8f4fa','glue']],
 ['Miscellaneous',['Tape',15,'#e8b666','tape'],['Rubber Bands',10,'#cc8052','pouch']]
]
for(const [name,...products] of additions){
 const category=[...categories,...milestones].find(c=>c.name===name)
 for(const [label,price,color,shape] of products){
  const type=name==='Junk Foods'?'junkfood':'catalog'
  category.ids.push(goods.push([label,price,color,type,shape])-1)
 }
}
// Levels 15–21 start after the original 100 products, including the additions above.
addLevels([
 ['Spreads & Jams',[
  ['Peanut Butter',65,'#ce8046','spread'],['Ube Jam',75,'#9851a8','spread'],['Coco Jam',55,'#aa6030','spread'],
  ['Cheese Spread',72,'#f2b438','spread'],['Guava Jelly',58,'#da6563','spread']]],
 ['Pasta & Sauces',[
  ['Spaghetti',54,'#cf5141','pasta'],['Macaroni',48,'#358864','pasta'],['Penne',62,'#4267a7','pasta'],
  ['Tomato Sauce',28,'#cc432e','pouch'],['Pesto',80,'#688246','spread']]],
 ['Dried Seafood',[
  ['Tuyo',45,'#3e9099','fish'],['Daing',65,'#507fc1','fish'],['Dilis',38,'#cc7642','fish'],
  ['Danggit',85,'#c45658','fish'],['Tinapa',60,'#b28a40','fish']]],
 ['Baking Supplies',[
  ['Cake Mix',78,'#cc679e','box'],['Baking Powder',25,'#428685','tin'],['Cocoa Powder',62,'#854f36','sack'],
  ['Yeast',18,'#c67849','pouch'],['Choco Chips',75,'#805ab1','cookie']]],
 ['Pet Supplies',[
  ['Cat Food',55,'#b45c9b','pet'],['Dog Food',62,'#467eac','pet'],['Kitten Treats',45,'#cf7153','pet'],
  ['Dog Biscuits',48,'#359081','pet'],['Fish Flakes',40,'#eb8730','tin']]],
 ['Party Supplies',[
  ['Balloons',35,'#d65379','balloons'],['Party Hats',50,'#459daf','hats'],['Paper Plates',40,'#f39658','box'],
  ['Paper Cups',35,'#5769b1','box'],['Party Kit',85,'#a8578c','gift']]],
 ['Pasalubong',[
  ['Buko Pie',88,'#54955b','pie'],['Dried Mangoes',80,'#e79227','gift'],['Pili Nuts',85,'#b86942','gift'],
  ['Ube Hopia',65,'#9562b0','gift'],['Peanut Brittle',70,'#b95744','gift']]]
])
moreSnacks.ids=categories[0].ids.slice(4)
categories.push(...milestones.slice(1))
// Append to the catalog, without renumbering existing products or milestones.
function addAdultCategory(name,products){
 const ids=products.map(([label,price,color,shape])=>goods.push([label,price,color,'catalog',shape])-1)
 categories.push({...milestones[13],name,ids})
 return ids
}
const liquorIds=addAdultCategory('Alcoholic Drinks',[
 ['Isla Lager',85,'#926128','drink'],['Bituin Beer',98,'#496136','drink'],['Gabi Rum',165,'#843819','drink']])
const tobaccoIds=addAdultCategory('Cigarettes',[
 ['Sierra Red',145,'#9e453a','smokes'],['Harbor Blue',160,'#365071','smokes'],['Luntian',175,'#416455','smokes']])
const drinkIds=[...categories.find(c=>c.name==='Beverages').ids,...liquorIds]
// Keep food outside the retail catalog and preserve the existing supply IDs.
const catFoodId=goods.length+2+weaponIds.length,catFoodLimit=3
categories.splice(6,0,{name:'Packaging Supplies',ids:[goods.length,goods.length+1]},
 {name:'Cat Food',ids:[catFoodId]},
 {name:'Defense Supplies',ids:weaponIds.map((_,i)=>goods.length+2+i)})
const requiredLevel=new Map(categories.flatMap(c=>c.ids.map(i=>[i,c.level||1])))
for(const id of moreSnacks.ids)requiredLevel.set(id,moreSnacks.level)
const fridgeLevel=6,fridgeCost=3500
const frozenCategory=categories.find(c=>c.name==='Frozen Products')
const coldIds=[...categories.find(c=>c.name==='Ice & Ice Candy').ids,...frozenCategory.ids]
// Identify products that require cold storage.
const isCold=i=>coldIds.includes(i)
// Check unlocks and refrigerator ownership before accepting wholesale orders.
const canOrder=i=>requiredLevel.get(i)<=state.level&&(!frozenCategory.ids.includes(i)||state.hasFridge)
const shelfProducts=goods.length-coldIds.length
// The fully upgraded room fits the whole catalog even with the front racks empty.
const extraSpaces=shelfProducts-drinkIds.length
const shelfCosts=Array.from({length:Math.ceil(extraSpaces/slotsPerExpansion)},(_,i)=>300+i*150)
// The level remembers the best day, but separate days never add up to a daily goal.
const levelSales=()=>Math.max(state.salesCredit,state.revenue)
// Format both requirements for a locked category.
const goalText=goal=>`${pesos(goal.sales)} in one day + ${pesos(goal.cash)} cash`
// Apply earned levels only after refundable transactions have settled.
function updateLevel(){
 state.level??=1
 // A pending notification in an older save may refer to a category that moved up.
 if(state.newCategory)state.newCategory=milestones[state.level-2]?.name
 // A sale can still be refunded before the customer receives their items.
 if(state.feedback||state.pendingSale||state.acashVisit?.stage==='payout')return
 const sales=levelSales()
 for(const goal of milestones){
  if(sales<goal.sales||totalCash()<goal.cash)break
  if(state.level<goal.level){
   state.level=goal.level
   if(goal.level===acashLevel){
    state.hasAcash=true
    state.acashAvailable=false
   }
   state.newCategory=goal.name
  }
 }
}
// Keep the completion goal separate from unlocks and leaderboard levels.
const finalGoal={name:'A letter from Lola',...levelTargets(22)}
const nextLevelGoal=()=>state.level===21&&!state.readFinalLetter?finalGoal:milestones[state.level-1]
// The lower of the two goal percentages determines progress.
function levelPercent(){
 const goal=nextLevelGoal()
 if(!goal)return 100
 // Both targets are required. Keep 100% for the fully unlocked store.
 return Math.max(0,Math.min(99,Math.floor(100*levelSales()/goal.sales),Math.floor(100*totalCash()/goal.cash)))
}
// Show today's sales alongside the credited progress toward the next unlock.
function levelCard(){
 const goal=nextLevelGoal()
 const metric=(label,value,current,target)=>`<div>${label}<strong>${value}</strong><progress aria-label="${label}" value="${Math.min(current,target)}" max="${target}"></progress></div>`
 const credited=goal&&levelSales()>=goal.sales?goal.sales:state.revenue
 const salesPercent=goal?Math.floor(cents(credited)*10000/cents(goal.sales))/100:0
 const salesGoal=goal?metric(`Sales goal · ${pesos(goal.sales)}`,`${salesPercent}%`,credited,goal.sales):''
   return `<div class="levelCard"><b>Level ${state.level} / ${milestones.length+1}</b> ${goal===finalGoal?'Final goal: '+goal.name:goal?'Next: '+goal.name:'All categories unlocked!'}
  ${goal?.level===acashLevel?'<div>Level 9: Acash installs automatically for free. Close the mesh fully and flip the sign to accept payments.</div>':''}
  <div>Total sales today<strong>${pesos(state.revenue)}</strong></div>
  ${salesGoal}${goal?metric('Total cash',`${pesos(totalCash())} / ${pesos(goal.cash)}`,totalCash(),goal.cash):''}</div>`
}
// Build the expandable category list with the caller's product rows.
function categoryMenu(rows,expanded){
 return categories.map(({name,ids,level=1,sales,cash},index)=>{
  const needsFridge=ids===frozenCategory.ids&&!state.hasFridge
  const locked=level>state.level||needsFridge
  const first=ids[0]
  const art=first===catFoodId?catFoodCan():first===goods.length?bagIcon():first===goods.length+2?weapons.cross():displayArt(first)
  const info=(level>state.level?`Level ${level} · ${goalText({sales,cash})}`:'')+
   (needsFridge?`${level>state.level?' · ':''}Requires the Level ${fridgeLevel} refrigerator upgrade`:'')
  const heading=`<svg aria-hidden="true" viewBox="-90 -95 180 180" stroke="${ink}" stroke-width="3" stroke-linejoin="round">${art}</svg>
   <span>${name}<small>${info}</small></span>`
  if(locked)return `<div class="category locked" data-category="${index}">${heading}</div>`
  const pending=ids.filter(i=>!canOrder(i))
  const preview=pending.length?`<div class="lockedProducts">Unlocks at Level ${moreSnacks.level}
   <small>${pending.map(i=>goods[i][0]).join(' · ')}</small>
   <small>${goalText(moreSnacks)}</small></div>`:''
  return `<details data-category="${index}" class="category" ${expanded.has(String(index))?'open':''}>
   <summary>${heading}</summary>${ids.filter(canOrder).map(i=>rows[i]).join('')}${preview}</details>`
 }).join('')
}
// Select the SVG package shape and color from the extended product catalog.
function catalogArt(i){
 const [name,,color,,shape]=goods[i]
 const tag=(y,w=92)=>r(-w/2,y-15,w,30,paper,7,2)+txt(0,y+6,name,Math.min(21,(w-6)*1.85/name.length),'pack')
 const shine=p('M-37 -42V-23','none',5,'#ffffff99')
  switch(shape){
  case 'smokes':return r(-40,-56,80,112,'#ebe1c6',5)+r(-40,-56,80,35,color,4)+
   p('M-40 -23H40','none',3)+tag(-2,78)+r(-35,18,70,31,ink,2)+txt(0,39,'18+',18,'pack',paper)
  case 'spread':return r(-42,-39,84,94,'url(#glass)',16)+r(-38,-31,76,81,color,13,1)+
   r(-41,-54,82,21,'#f8c15d',6)+many(9,j=>p(`M${j*8-32} -49v10`,'none',2,'#a66c37'))+
   tag(10,80)+p('M-30 -19V-9M-30 32V39','none',5,'#fff9')
  case 'pasta':return r(-39,-64,78,124,color,7)+r(-31,-54,62,104,'#ffdf8a',5,2)+
   many(8,j=>p(`M${j*8-28} -49v94`,'none',3,'#e7973e'))+tag(0,84)+shine
  case 'fish':return r(-46,-57,92,113,color,8)+r(-40,-49,80,98,'#ffefc5',6,2)+
   many(3,j=>g(-23+j*23,0,p('M0 -43Q20 -21 3 24L10 42L-10 42L-3 24Q-20 -21 0 -43Z','#c18f60',2)+e(-2,-31,2,2,ink,0)))+tag(12,88)
  case 'pet':return p('M-46 -62H46L40 -42L49 55H-49L-40 -42Z',color)+
   p('M-43 -51H43','none',3,paper)+sprig('paw',0,-19,1.05)+tag(25,88)
  case 'balloons':return many(3,j=>g((j-1)*24,j===1?-35:-12,
   p(`M0 24L${(1-j)*24} ${j===1?90:67}`,'none',2)+e(0,0,22,28,[gold,color,'#7cc7d1'][j])+e(-8,-10,5,7,'#fff9',0)))+tag(33)
  case 'hats':return p('M-45 42L0 -54L45 42Q0 59 -45 42Z',color)+
   p('M-22 -5L15 -17L23 -1L-33 18Z',gold,2)+e(0,-53,11,11,'#f48795')+tag(32,79)
  case 'gift':return r(-46,-31,92,85,color,6)+r(-49,-39,98,17,gold,5)+r(-8,-37,16,90,gold,2,2)+
   p('M0 -39Q-39 -39 -28 -58Q-16 -72 0 -39Q18 -72 28 -58Q39 -39 0 -39Z','#ffe79b',3)+tag(15,87)
  case 'pie':return r(-46,-50,92,108,color,10)+e(0,-8,37,35,'#d58b43')+e(0,-8,31,29,'#ffdf91',2)+
   many(3,j=>p(`M${j*14-17} -1l7 -15`,'none',4,'#bc7434'))+tag(34,86)
  case 'drink':return bottle(i)
  case 'tin':return r(-46,-48,92,96,color,5)+e(0,48,46,8,'url(#tin)')+e(0,-48,46,9,'url(#tin)')+e(0,-48,35,5,'none',1.5)+tag(-4,88)+p('M-40 26Q0 40 40 26','none',6,gold)
  case 'fruit':return e(0,6,40,38,color)+p('M0 -24Q-34 -31 -28 -46Q-8 -48 0 -24Q12 -48 30 -41Q24 -22 0 -24Z','#5e9946',2)+e(-20,-6,6,10,'#fff8',0)
  case 'brush':return g(0,0,r(-9,-62,18,127,color,8)+many(6,j=>r(9,-59+j*6,18,6,paper,2,1))+r(-5,4,10,49,paper,5,1),'rotate(20)')
  case 'sponge':return r(-48,-27,96,67,'#398763',9)+r(-48,-37,96,62,color,9)+many(12,j=>e(j*23%79-39,j*17%43-27,4,3,'#d78e30',0))
  case 'glue':return p('M-14 -30L-4 -65H4L14 -30Z','#f58638')+r(-20,-35,40,14,'#3179b1',4)+r(-33,-21,66,76,color,13)+tag(16,63)
  case 'tape':return e(0,8,48,43,color)+e(0,-6,48,43,'#ffdd93')+e(0,-6,28,25,paper)+e(0,-1,22,19,'#945d39')
  case 'cup':return p('M-47 -48H47L33 56H-33Z',color)+e(0,-48,49,11,paper)+e(0,-48,37,6,gold,1)+tag(-3,84)+p('M-23 28Q-16 17 -8 28T8 28T23 28','none',5,gold)
  case 'bread':return e(0,6,49,36,color)+p('M-32 0Q-28 -15 -16 -17M-9 1Q-5 -16 6 -19M13 1Q17 -13 28 -13','none',6,'#ffe5a8')
  case 'sauce':return r(-19,-68,38,19,'#dc634b',5)+p('M-16 -49H16V-34Q36 -26 36 -6V54Q0 64 -36 54V-6Q-36 -26 -16 -34Z',color)+tag(14,70)+p('M-24 -9V-17','none',5,'#fff9')
  case 'egg':return p('M0 -49C37 -49 68 51 0 51C-68 51 -37 -49 0 -49Z',color)+e(-14,-14,7,13,'#fff6dc',0)
  case 'bulb':return p('M0 -58Q3 -29 26 -17C70 19 24 58 0 48C-25 58 -68 20 -26 -17Q-6 -31 0 -58Z',color)+p('M0 -32Q-31 20 0 48Q30 14 0 -32','none',2)+e(-26,4,6,10,'#fff8',0)
  case 'pen':return g(0,0,r(-10,-62,20,106,color,3)+p('M-10 44H10L0 65Z',paper)+r(-10,-65,20,17,'#ef867b',3)+p('M-4 -40V35','none',3,paper),'rotate(17)')
  case 'book':return r(-46,-54,92,115,paper,5)+r(-46,-60,92,115,color,5)+tag(-12,78)+many(6,j=>r(-50,-46+j*17,11,5,paper,2,1))+flower(12,29,1)
  case 'battery':return many(2,j=>g(j*40-20,0,r(-9,-55,18,11,'url(#tin)',2)+r(-18,-46,36,99,color,5)+r(-18,-46,36,34,gold,4)+txt(0,-21,'+',24)+txt(0,37,'−',22,'round',paper)))
  case 'sealed':return r(-46,-55,92,110,'#a3d7df',10)+many(4,j=>r(-38+j*20,-45,16,90,color,8,2))+tag(4,88)+shine
  case 'carton':return p('M-39 -36L-24 -61H24L39 -36Z',paper)+r(-39,-36,78,92,color,3)+tag(0,76)+flower(0,34)
  case 'box':return r(-50,-34,100,73,color,8)+r(-50,-33,100,71,'url(#glaze)',8,0)+tag(3)
  default:{
   const picture=shape==='cookie'?e(0,27,19,17,'#f7bf67',2)+many(5,j=>e(j*13%23-11,j*17%20+16,3,3,ink,0)):
    shape==='noodles'?p('M-30 24Q0 69 30 24Z',paper)+many(3,j=>p(`M-26 ${13+j*6}q6 -6 13 0t13 0t13 0t13 0`,'none',4,gold)):flower(0,28,1.1)
   return p('M-48 -59H48Q41 4 49 57H-49Q-41 0 -48 -59Z',color)+shine+tag(-15)+picture+p('M-46 -50H46M-46 49H46','none',2)
  }
 }
}
