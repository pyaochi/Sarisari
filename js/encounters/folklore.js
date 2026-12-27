// SVG character builders for the Filipino folklore apparitions: santelmo, kapre,
// tikbalang, creep, monster and mananggal. Pure drawing module; shared SVG
// helpers are called inside the returned builders at render time. Consumed via
// folklore[name]() by art.js apparitionScene/omenBuilders and by tests.
// Both the distant figure and the visitor use this same animated drawing.
const folklore=(()=>{
 const black='#090a11',fur='url(#nightFur)',skin='url(#ashen)',blue='url(#moonHide)'
 // Draws a filled path with the default dark folklore stroke and width.
 const shape=(d,fill=fur,w=2.5)=>p(d,fill,w,black)
 // Draws a stroked path in the given color and width.
 const line=(d,c='#93b4c5',w=2)=>p(d,'none',w,c)
 // Mirrors a drawing group across the vertical axis for symmetrical limbs.
 const pair=body=>body+g(0,0,body,'scale(-1 1)')
 // Wraps body markup in a named class group so CSS animations can target it.
 const motion=(name,body)=>`<g class="${name}">${body}</g>`
 // Draws a glowing eye highlight with an outer halo and white core.
 const shine=(x,y,c,size)=>e(x,y,size*2,size*2,c+'44',0)+e(x,y,size,size,c,0)+e(x,y,size*.48,size*.56,'#fff',0)
 // Draws a row of curved strands for hair, fur or mane.
 const locks=(x,y,n,dx,length,c='#526170')=>g(x,y,many(n,i=>{
  const h=length*(.64+.36*Math.sin(i*11)**2),bend=12*Math.cos(i*5)
  return g(dx*i,Math.sin(i*9)*6,shape(`M-6 8Q-2 -10 5 3C${bend} ${h*.4} -5 ${h*.6} ${bend} ${h}Q-15 ${h*.5} -6 8`,black,0)+
   line(`M-4 3Q-10 ${h*.48} ${bend} ${h*.96}M1 2C${bend+5} ${h*.3} -7 ${h*.6} ${bend+6} ${h*.85}`,c,1))
 }))
 // Builds the flame-covered santelmo spirit with embers and trailing fire.
 function santelmo(){
  const tongue='M-76 66C-140 -17 -68 -64 -89 -114Q-64 -96 -62 -54C-83 -150 7 -142 -12 -210Q26 -182 10 -117C40 -153 95 -166 77 -215C151 -157 68 -117 93 -59Q95 -88 119 -101C92 -29 159 7 67 98L0 153Z'
  return motion('fireSpirit',shape(tongue,'url(#wildfire)',0)+
   g(0,10,shape(tongue,'#ffcf36',0),'scale(.88 .88)')+
   g(-4,10,shape(tongue,'#fff9ab',0),'scale(.72 .73)')+
   many(14,i=>g((i%2?1:-1)*(68+i*4),90-i*16,motion('ember',e(0,0,2+i%3,6,'#ffad26',0)))))+
   g(0,40,shape('M-83 5C-114 -126 105 -151 85 0L73 45L48 71L38 104L13 121L-18 119L-43 96L-51 70L-75 48Z','url(#charcoal)')+
    pair(shape('M-74 -7Q-61 -28 -14 4L-21 41L-49 46L-68 24Z',black)+
     line('M-74 -8L-55 -27L-22 -15M-50 49L-34 65L-29 92','#f58232',3)+
     shine(-39,14,'#ff9e09',9))+
    shape('M-6 22L-20 66L-3 60L13 67L7 22',black)+
    line('M-29 82L-8 89L26 80M-14 93L17 92',black,6)+
    [10,4].map(w=>line('M26 -103L3 -67L13 -44L-8 -14L-2 6L-23 22M8 -39L44 -51L73 -71M-60 22L-43 51L-43 74L-20 108M75 8L57 36L62 55L33 89',w===10?'#ff5100':'#fff978',w)).join('')+
    line('M-59 -68L-34 -39L-37 -22L-13 2M33 -50L45 -28L37 -17L49 3M-38 16L-53 -8L-51 -28','#ff7820',2),'rotate(-12)')
 }
 // Builds the tree-dwelling kapre with cigar smoke, glowing eyes and pacing limbs.
 function kapre(){
  const hand=many(4,i=>g(i*10,i*4,line('M0 0L-6 22L-14 26',black,13)+line('M0 0L-6 22L-14 26','#304854',7)))
  return motion('perch',shape('M-184 129Q-95 166 50 114L190 87L185 122Q-33 205 -184 151Z','#1c1720')+
   line('M-148 145Q-26 174 157 104','#644a43',4))+
   locks(-23,98,11,12,98)+
   shape('M-86 -103Q-56 -158 35 -140Q142 -149 155 -33L128 68L91 56L75 -12L65 76L-73 80L-87 -32L-105 13L-143 30L-160 -3Z',blue)+
   pair(shape('M-12 -85Q-90 -119 -89 -37Q-80 -9 -12 -25Z',blue)+
    line('M-76 -61Q-66 -94 -22 -74M-61 -14L-19 -4M-58 3L-15 12M-50 21L-12 28','#517685',3))+
   motion('paceLeft',shape('M-66 34Q-169 5 -140 76L-74 155L-116 171Q-117 200 -37 175L-47 127L-85 73Q-3 143 64 90L68 45Z',blue)+line('M-130 53Q-127 28 -76 44','#61818e',4))+
   motion('paceRight',shape('M7 93Q25 -18 77 8Q115 22 82 94L58 167L41 136L19 155Z',blue)+
   locks(24,80,7,10,98)+line('M26 46Q42 5 78 21','#61818e',4))+
   shape('M91 -102Q170 -84 163 -9Q188 19 136 91L99 80Q106 43 125 5L94 -49Z',blue)+
   line('M110 -87Q148 -67 145 -24M147 2L122 61','#74a0af',4)+g(104,73,hand)+
   motion('kapreHead',shape('M-85 -104Q-90 -201 -21 -185Q37 -184 98 -129L51 -139L65 -114L12 -118L29 -58L-40 -12L-80 -61Z')+
    shape('M-76 -145L-26 -163L-6 -120L-22 -89L-64 -87L-85 -121Z',blue)+
    line('M-75 -145L-39 -155M-71 -138L-31 -147','#7396a5',2)+
    shape('M-81 -133L-57 -127L-23 -141L-33 -119L-73 -117Z',black)+
    shine(-70,-126,'#b7d5f9',3)+shine(-40,-129,'#b7d5f9',3)+
    shape('M-56 -131L-68 -109L-46 -111',blue)+
    shape('M-82 -102Q-55 -122 -26 -101L-13 -119L0 -74L-15 -84L-27 -16L-44 -42L-49 -9L-60 -50L-76 -39Z')+
    locks(-72,-91,7,9,71)+line('M-66 -97L-48 -99',black,6))+
   shape('M-61 -99L-55 -94L-105 -43L-119 -54Z','#ddc7a3')+e(-111,-49,8,7,'#fe5d28',0)+
   shape('M-154 26Q-196 2 -132 -69L-115 -81L-94 -54L-112 14Z',blue)+
   many(4,i=>g(-133-i*3,-73+i*10,line('M0 0Q17 -12 34 2',black,14)+line('M0 0Q17 -12 34 2','#375261',8)))+
   motion('cigarSmoke',line('M-114 -56C-118 -84 -172 -66 -151 -108S-195 -147 -174 -188','#b4eaff99',9)+
    line('M-117 -56C-127 -82 -172 -81 -160 -120S-191 -162 -158 -192','#e8faff88',3))
 }
 // Builds the horse-headed tikbalang with mane, horse head and pacing legs.
 function tikbalang(){
  const arm=shape('M-52 -123Q-113 -107 -136 -23L-147 72L-133 82L-106 -12L-55 -60Z')+
   line('M-74 -105L-112 -55L-132 24','#52606c',3)+
   many(4,i=>g(-146+i*6,65,line(`M0 0Q${i*5-20} ${46-i*6} ${i*7-2} ${63-i*7}`,black,7)))
  const leg=shape('M-21 -33Q-82 -8 -81 32L-54 89L-78 171L-62 165L-74 184L-23 182L-36 98L-35 44L-8 4Z')+
   shape('M-69 166L-35 167L-18 194L-77 194Z','#292733')+line('M-65 176L-68 188M-62 8L-73 31L-53 79','#656575',2)
  return motion('paceLeft',leg)+motion('paceRight',g(0,0,leg,'scale(-1 1)'))+shape('M-71 -93Q-65 -157 12 -150L75 -109L39 -12L8 26L-51 0Z')+
   locks(-41,-19,9,9,113)+pair(arm)+
   g(24,-79,motion('horseHead',motion('horseMane',shape('M-51 -31Q-100 -51 -78 -94L-56 -78Q-29 -123 5 -104Q52 -107 63 -59L84 82L57 44L52 102L-43 99L-58 67L-81 93Z')+
    pair(locks(-67,-58,5,7,169)))+
    pair(shape('M-25 -64Q-74 -82 -78 -112L-37 -95L-17 -75Z',blue))+
    shape('M-45 -59Q-3 -94 44 -62L49 -23L32 21L30 70Q0 109 -31 70L-33 21L-51 -15Z','url(#horseFace)')+
    pair(shape('M-49 -40L-24 -18L-42 -8Z',black)+shine(-36,-21,'#ca9349',3)+
     line('M-24 -7L-17 34M-38 -42L-22 -30','#73717c',2))+
    shape('M-24 56L23 56L18 79Q0 91 -19 76Z',black)+
    many(7,i=>r(-19+i*5.5,63,5,11, '#d8c290',1,0))+
    shape('M-33 30Q0 11 33 30L27 58Q0 71 -28 57Z',blue)+
    pair(shape('M-24 30Q-5 29 -13 54Q-30 51 -24 30',black))+
    locks(-30,-89,8,8,64)))
 }
 // Builds the long-haired hovering creep creature with clawed limbs.
 function creep(){
  return motion('creepSway',
   shape('M-125 95Q-130 4 -63 -108Q-12 -157 53 -99L64 47L14 116Q-137 157 -125 95Z')+
   shape('M-119 101Q-133 3 -66 -95Q-30 -126 5 -84L-79 31Z',skin)+
   motion('paceRight',shape('M-19 71Q52 -57 85 -13Q96 4 64 36L18 133L60 148L-4 150L-23 128Z',skin))+
   locks(-31,-102,11,10,242,'#36494b')+
   motion('paceLeft',shape('M-81 132Q-123 43 -95 -5Q-59 -59 -48 14L-68 115L-58 137L-18 154L-88 151Z',skin)+
   line('M-89 9Q-78 -10 -62 0M-84 36L-80 98','#30333f',4))+
   shape('M-62 -81Q-55 -126 -25 -96L-36 22L21 131L47 143L21 157L-6 139L-61 42Z',skin)+
   many(5,i=>g(i*9,138,line(`M0 0L${i*4} 21L${i*5-5} ${36-i*3}`,black,9)+line(`M0 0L${i*4} 21L${i*5-5} ${36-i*3}`,'#929899',5)))+
   g(21,-108,shape('M-47 24Q-53 -73 1 -75Q65 -74 55 54L37 24L-36 35Z')+
    shape('M-38 -11Q-32 -77 25 -49Q57 -32 36 20Q31 43 6 51Q-28 47 -38 -11Z',skin)+
    pair(shape('M-35 -14Q-10 -27 -3 3L-16 31L-16 10Q-34 16 -35 -14Z',black)+shine(-19,-3,'#c8ffff',7))+
    line('M-8 28L-3 21L0 31L5 18L12 26',black,3)+
    pair(locks(-50,-41,3,7,158))+locks(-28,-61,8,8,47),'rotate(5)'))
 }
 // Builds the masked monster apparition with a bone mask and clawed hands.
 function monster(){
  const hand=shape('M-18 -18L16 -24L36 25L-20 21Z')+
   many(5,i=>g(-20+12*i,12,shape(`M-5 0L${i*9-25} 29L${i*12-43} ${55+14*Math.sin(i)}L${i*9-13} 30L6 0Z`)))
  const leg=shape('M-22 -21Q-98 1 -75 36L-23 107L-28 142L-16 144L-11 101L-51 31L12 7Z')
  const foot=g(-23,125,hand,'scale(.6 .57)')
  return g(0,-8,motion('paceLeft',leg+foot)+motion('paceRight',g(-3,0,leg+foot,'scale(-1 .93)'))+
   shape('M-71 -90Q-35 -190 46 -137L111 -108L88 -75L11 -41L31 1L-67 -2Z')+
   locks(-52,-125,10,12,90)+
   shape('M-25 -143Q-79 -158 -154 -27L-121 119L-100 108L-129 -25L-46 -101Z')+
   shape('M69 -112L90 -105L108 -5L156 114L129 121L83 1Z')+
   g(-114,106,hand)+g(139,103,hand,'scale(-1 1)')+
   line('M-42 -133L-94 -96L-142 -28L-117 72M88 -74L100 0L144 98','#3e3745',2)+
   g(91,-114,motion('monsterHead',
    shape('M-55 18Q-77 -46 -18 -65Q52 -93 73 32L53 14L66 79L33 35L-29 55Z')+
    locks(39,-41,6,7,140)+
    shape('M-48 -12Q-43 -51 2 -50Q49 -48 51 0Q42 53 2 58Q-43 53 -48 -12Z','url(#maskBone)')+
    pair(e(-22,-7,16,19,'#030104',0))+
    shape('M-40 9Q-1 45 41 8Q6 90 -40 9Z','#060407')+
    many(13,i=>g((i-6)*5.1,28-(i-6)**2*.34,r(-2,0,4,7,'#e3d3b8',1,0)+r(-2,8,4,5,'#b5a08e',1,0),`rotate(${(6-i)*6})`))+
    locks(-39,-57,11,8,33)),'rotate(36)'),'scale(-1 1)')
 }
 // Builds the winged manananggal with bat wings, torn rags and fangs.
 function mananggal(){
  const wing=shape('M-14 -24L-91 -131Q-132 -178 -210 -179Q-187 -149 -200 -107Q-168 -87 -171 -37Q-125 -58 -110 1Q-67 -29 -36 34Z','url(#batMembrane)')+
   line('M-15 -26L-92 -132Q-136 -170 -209 -179M-92 -132Q-155 -149 -199 -107M-92 -132Q-145 -93 -171 -37M-92 -132Q-115 -48 -110 1','#15121e',8)+
   line('M-15 -29L-92 -135Q-137 -172 -210 -179M-92 -134Q-154 -151 -198 -108M-92 -132Q-143 -90 -170 -38M-92 -132L-110 -1','#adb2c1',2)
  return pair(motion('wing',wing))+
   motion('manangHair',shape('M-75 -58C-108 -150 8 -114 65 -199Q53 -158 31 -145L89 -176Q54 -118 23 -112L62 -117L-15 -50Z')+
    line('M-62 -93Q21 -128 39 -166M-46 -83Q15 -100 66 -151','#616379',2))+
   motion('creepRags',many(4,i=>g(i*6,27+i*4,
    line(`M0 0C-41 59 ${153-i*12} 11 82 93S${-33+i*13} ${103+i*11} ${-59+i*6} ${176-i*12}`,black,13-i*2)+
    line(`M0 0C-41 59 ${153-i*12} 11 82 93S${-33+i*13} ${103+i*11} ${-59+i*6} ${176-i*12}`,i%2?'#cf8584':'#86343f',9-i*2))))+
   g(-10,-24,pair(shape('M-52 -6L-82 37L-111 91L-96 90L-63 51L-31 24Z',skin)+
    many(4,i=>g(-109+i*5,84,line('M0 0L-5 13L1 23',black,5)+line('M0 0L-5 13L1 23','#bbb3ae',3))))+
    shape('M-74 11Q-64 -29 -14 -30L42 -27L69 8L45 26L32 19L40 58L-25 52L-46 20Z','url(#linen)')+
    line('M-45 20L-26 41L29 32M-29 47L35 41M9 -21L-19 16L24 -10','#696276',3)+
    shape('M-41 -51L-7 -52L6 -19L-16 3L-37 -22Z',skin)+
    g(-34,-50,shape('M-34 -28Q-8 -58 31 -27L25 8L5 38L-14 32L-35 4Z',skin)+
     pair(shape('M-31 -13L-4 -3L-18 4Z',black)+shine(-16,-4,'#ff6843',3))+
     shape('M-15 13Q0 4 15 12L5 30L-6 30Z','#3e111c')+
     pair(shape('M-12 13L-6 23L-5 12Z','#fff',0))+
     shape('M-38 18Q-70 -58 16 -52Q49 -43 34 18L17 -25L-1 -16L-19 -22Z')),'rotate(-16)')
 }
 return {mananggal,monster,creep,tikbalang,kapre,santelmo}
})()
