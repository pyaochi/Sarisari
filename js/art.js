const ink='#70483e', paper='#fff4d9', gold='#ffd478'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const g=(x,y,body,t='')=>`<g transform="translate(${x} ${y}) ${t}">${body}</g>`
const r=(x,y,w,h,f,a=0,s=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${a}" fill="${f}" stroke-width="${s}"/>`
const e=(x,y,w,h,f,s=3)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke-width="${s}"/>`
const p=(d,f='none',s=3,c=ink)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${s}"/>`
const txt=(x,y,v,size,font='round',color=ink,out='none',sw=0)=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}" font-family="${font}" stroke="${out}" stroke-width="${sw}" paint-order="stroke">${v}</text>`
const hit=(id,name,body)=>`<g role="button" tabindex="0" aria-label="${name}" data-id="${id}"><title>${name}</title>${body}</g>`
const grad=(id,a,b,c,vertical=false)=>`<linearGradient id="${id}" ${vertical?'x2="0" y2="1"':''}><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
const defs=`<defs>
${grad('wood','#ffe6b5','#f8d29c','#e8b47e',true)}
${grad('beam','#bf895f','#edbd8a','#bb805b')}
${grad('cabinet','#f6cd97','#ebbb88','#d69e74',true)}
${grad('sky','#b7dfd8','#fff6d5','#ffdfa9',true)}
${grad('upperSky','#7ac9ea','#b7e5f2','#faefd3',true)}
${grad('noon','#379eda','#ace4fa','#fff0bc',true)}
${grad('sunset','#976298','#ff9968','#ffde80',true)}
${grad('night','#171b49','#454c91','#a17797',true)}
${grad('tin','#858a86','#fff8df','#a1a9a2')}
${grad('glaze','#6c241e66','#ffffff20','#56281855')}
${grad('hair','#87432e','#5a2b23','#3c2020',true)}
${grad('glass','#c5e4db','#fffce1','#8ebfc0')}
<pattern id="grain" width="260" height="62" patternUnits="userSpaceOnUse">
${many(9,i=>p(`M${i*73%260-50} ${i*19%63} q34 -5 73 -1 t85 -1`,'none',1.6,i%3?'#84381942':'#fff4b675'))}
${e(132,32,18,3,'#913c2330',0)+e(131,32,8,1.6,'#82341555',0)}</pattern>
<pattern id="bars" width="46" height="46" patternUnits="userSpaceOnUse">${p('M0 46V0H46','none',9,'#534b3c')+p('M0 46V0H46','none',5,'#94a193')}</pattern>
<filter id="noise"><feTurbulence baseFrequency=".58" numOctaves="3" stitchTiles="stitch"/></filter></defs>`
function board(x,y,w,h,f='url(#wood)'){
 return r(x,y,w,h,f,3)+r(x,y,w,h,'url(#grain)',3,0)+p(`M${x+4} ${y+4}h${w-8}`,'none',3,'#ffdc93aa')
}
function post(x,w){
 return r(x,75,w,470,'url(#beam)')+g(x+w,75,r(0,0,470,w,'url(#grain)',0,0),'rotate(90)')+p(`M${x+6} 80v455`,'none',3,'#ffcb88')
}
function flower(x,y,size=1){
 return g(x,y,many(5,i=>g(0,0,e(0,-8,5,8,'#fff3cb',0),`rotate(${i*72})`))+e(0,0,5,5,'#ffae28',0),`scale(${size})`)
}
function tree(x,y,k){
 return g(x,y,p('M-12 200Q40 60 0 0Q55 60 10 200Z','#b78753',2,'#977249')+many(8,i=>g(0,0,p('M0 0Q40 -68 129 -4Q100 -16 85 -12L70 -28L76 -12L51 -14L39 -28L42 -12Z',i%2?'#80b560':'#579561',1,'#527e4a')+p('M0 0Q36 -40 105 -13','none',2,'#b4cf71'),`rotate(${i*45})`)),`scale(${k})`)
}
function house(x,y,k,roof,wall){
 return g(x,y,r(0,0,245,144,wall)+r(0,0,245,16,'#995c4033',0,0)+many(3,i=>g(18+i*78,27,r(0,0,48,68,'#ffeed2')+r(5,6,38,54,'#80b6b6')+p('M24 6V60M5 33H43','none',4,'#f9dcaa')))+p('M-24 0L20 -60H217L266 0Z',roof)+many(13,i=>p(`M${i*15+26} -58L${i*21-7} -1`,'none',4,'#fff4b54d'))+r(-24,-2,290,10,'#ffce8b'),`scale(${k})`)
}
const nightHour=19
function background(){
 const hour=minutes()/60
 const fade=(start,end)=>Math.min(1,Math.max(0,(hour-start)/(end-start)))
 const noon=fade(8,12),dusk=fade(14,17.5),night=fade(17.5,nightHour)
 const layer=(opacity,body)=>opacity?`<g opacity="${opacity}">${body}</g>`:''
 const sky=id=>r(-5,65,1450,480,`url(#${id})`)
 const sunX=604+(hour-8)*17,sunY=181+3*(hour-12)**2
 const cloud=p('M0 0Q0 -23 40 -20C38 -69 105 -76 117 -37Q153 -58 165 -18Q209 -19 212 0Z',dusk>.5?'#ffcf92':'#fffce6',0)
 const skyScene=sky('sky')+layer(noon,sky('noon'))+layer(dusk,sky('sunset'))+layer(night,sky('night'))
 const skyDetails=
  layer(1-night,e(sunX,sunY,41,41,'#fff6af55',0)+e(sunX,sunY,25,25,'#fff5b9',0))+
  layer(night,many(91,i=>e(i*197%1440,102+i*61%165,1+i%3*.55,1+i%3*.55,'#fff7cd',0))+
  g(729,190,p('M-6 -24A25 25 0 1 0 23 9A23 23 0 0 1 -6 -24','#fff5c7',0)))+
  layer(.94*(.88-night*.8),many(6,i=>g(i*304-90+hour*5,190+i%3*30,cloud)))
 // The upper display looks above the rooftops and shares the window's daylight cycle.
 const shelfSky='<defs><g id="shelfSky"><use href="#skyScene"/>'+
  layer(1-dusk,sky('upperSky'))+'<use href="#skyDetails"/>'+
  layer(.86*(1-night),many(5,i=>g(i*345-hour*4,420+i%2*65,cloud,'scale(1.4)')))+
  layer(night,many(44,i=>e(i*197%1440,280+i*61%230,1+i%3*.55,1+i%3*.55,'#fff7cd',0)))+'</g></defs>'
 return r(-200,-200,1840,1300,'#84462b')+shelfSky+
  `<g id="neighborhood"><g id="skyScene">${skyScene}</g><g id="skyDetails">${skyDetails}</g><g opacity=".94" stroke="#936f4c">`+
 `<g opacity="${1-night*.88}">`+
 p('M0 360Q180 180 410 300T740 296T1140 294T1500 296V450H0','#99caa1',0)+
 `</g>`+
 r(0,445,1440,86,'#f8d599',0,0)+p('M754 453L850 540H383L660 453','#ffebbc',0)+
 tree(527,237,.97)+tree(962,228,1.12)+tree(884,267,.6)+
 house(295,335,1.05,'#e17952','#ffdfa4')+house(805,332,1.04,'#e6734d','#ffe5b1')+
 house(23,343,.92,'#67ada3','#ffffc5')+house(1115,320,1.1,'#d96e44','#ffdda1')+
 many(100,i=>e(i*157%1470,416+i*39%48,26,22,['#81af52','#59965c','#b9cb59'][i%3],0))+
 many(32,i=>r(i*48,454,45,20,'#dca67b',2,1))+
 many(2,i=>g(526+i*420,453,p('M-24 0H24L17 45H-17Z','#cf7451')+many(9,j=>g(0,0,p('M0 0Q-24 -26 0 -73Q18 -27 0 0',j%2?'#57965b':'#92b849',1,'#497447'),`rotate(${j*17-68}) scale(${.65+j%3*.2})`))+r(-28,-3,56,11,'#ef9365')))+`</g>`+
 layer(.24*dusk*(1-night),r(0,90,1440,445,'#fa732b',0,0))+
 layer(.62*night,r(0,90,1440,445,'#141444',0,0))+
 layer(night,[[295,335,1.05],[805,332,1.04],[23,343,.92],[1115,320,1.1]].map(([x,y,k])=>g(x,y,many(3,i=>g(23+i*78,33,r(0,0,38,54,'#ffdb81',1,0)+p('M19 0V54M0 27H38','none',4,'#996042'))),`scale(${k})`)).join(''))+
  '</g>'+r(0,90,408,445,'url(#bars)')+r(1020,90,425,445,'url(#bars)')+
 post(367,122)+post(1007,44)+board(475,510,538,32)+
  cottageRoof()+
 many(2,i=>g(i?1050:-12,0,board(0,344,i?415:380,20)+board(0,510,i?415:380,24)))+
  `<g id="tableBoards">`+board(-200,535,1840,151)+board(-200,686,1840,25,'#bf6f3a')+
  p('M0 601H1440M0 662H1440','none',2,'#ac5c33aa')+'</g>'
}
function heart(x,y,size=1,color='#ff8091'){
 return g(x,y,p('M0 15C-43 -8 -12 -26 0 -10C12 -26 43 -8 0 15Z',color,2.6),`scale(${size})`)
}
let catArrivalStart=null
function catFace(){
 const cream='#fff4d9',ginger='#f6a459'
 return p('M-57 -6L-56 -48Q-55 -58 -46 -53L-22 -35Q0 -42 22 -35L46 -53Q55 -58 56 -48L57 -6C77 55 -77 55 -57 -6Z',cream,4)+
  p('M-53 -46L-53 -9Q-27 -9 -14 -33L-23 -31L-48 -50Q-53 -53 -53 -46M53 -46L53 -17Q34 -17 22 -31L47 -50Q53 -53 53 -46',ginger,0)+
  p('M-47 -40L-34 -30L-47 -23ZM47 -40L34 -30L47 -23Z','#f38983',0)+
  many(3,j=>e(-10+j*10,-31,3,j===1?8:5,ginger,0))+
  [-1,1].map(s=>g(0,0,e(34,12,10,6,'#ffad9c',0)+
   `<g class="blink">${e(22,1,6,8,ink,0)+e(20,-2,2.5,2.5,'white',0)}</g>`+
   p('M45 9L67 6M45 15L65 20','none',2.6),`scale(${s} 1)`)).join('')+
  p('M-10 11Q-8 19 0 11Q8 19 10 11','none',3)+p('M-4 6H4L0 10Z','#e57774',2)
}
function shopCat(){
 if(minutes()>=nightHour*60)return ''
 const cream='#fff4d9',ginger='#f6a459',head=catFace()
 // Keep the same animation phase when the shop redraws after a sale or drag.
 const now=document.timeline.currentTime??0
 if(minutes()===480&&state.catArrivalDay!==state.day){
  state.catArrivalDay=state.day
  catArrivalStart=now
 }
 const elapsed=now-catArrivalStart
 const arriving=catArrivalStart!==null&&elapsed<2400&&!state.delivery
 const phase=-now
 const tail='M29 33C65 43 94 42 98 1'
 return `<g id="shopCat" pointer-events="none" aria-hidden="true" style="--cat-phase:${phase}ms;--trot-delay:${-elapsed}ms">`+g(state.delivery?620:875,474,
  `<g class="${arriving?'catArrival':''}">`+
  e(0,43,83,10,'#70342d55',0)+
  `<g class="catTail">${p(tail,'none',26)+p(tail,'none',19,ginger)}
   <path d="${tail}" fill="none" stroke="${cream}" stroke-width="19" pathLength="100" stroke-dasharray="0 84 16 1"/></g>`+
  `<g class="catBreath">${e(0,28,47,21,ginger)}<g class="catHead">${head}</g></g>`+
  [-1,1].map(s=>g(30*s,40,`<g class="catPaw ${s<0?'left':'right'}">`+e(0,0,15,11,cream)+p('M-4 5V10M4 5V10','none',2)+'</g>')).join('')+
  heart(0,40,.55)+'</g>')+'</g>'
}
function rearHead(long,skin){
 const hair=long?
  p('M-89 0C-99 -138 99 -138 89 0Q86 61 104 103Q85 131 45 129L49 115Q23 144 -28 133L-39 120L-36 132Q-84 130 -104 105Q-86 54 -89 0Z','url(#hair)',4)+
  p('M-54 18Q-49 79 -69 107M-21 66Q-16 94 -30 115M57 9Q52 76 74 104','none',4,'#85442e')+flower(71,-39,1.08):
  e(-81,16,15,19,skin)+e(81,16,15,19,skin)+
  p('M-83 8Q-103 -30 -85 -61L-98 -60Q-78 -92 -33 -99L-48 -111Q-13 -119 14 -102Q81 -101 92 -43L98 -14L89 -19L81 18L69 10Q67 44 42 56L42 47Q26 65 6 62L-1 54Q-23 67 -48 50L-43 60Q-72 49 -73 10Z','url(#hair)',4)
 return hair+p('M-60 -55Q-40 -82 -5 -82M8 -82L21 -80','none',9,'#a95636')
}
function faceTraits(c,seed=0){
 const n=(Math.imul((seed|0)+17,2654435761)+Math.imul((c|0)+3,40503))>>>0
 const t=(shift,count)=>Math.floor(n/2**shift)%count
 return {long:t(0,2)===0,eyes:t(3,4),brows:t(6,3),nose:t(9,3),mouth:t(12,4),extra:t(16,6)}
}
function customer(c,walking=false,rear=false,mood='',seed=0){
 const traits=faceTraits(c,seed)
 const skin=['#ffcc9f','#e8aa76','#f7ba8a','#da9564','#ffd3a3'][c],shirt=['#fe8569','#5abfc1','#f3b642','#87ad65','#ba91dc'][c],long=traits.long
 const brows=[-1,1].map(i=>g(i*39,16,p(mood==='angry'?
  (i<0?'M-12 -27L12 -14':'M-12 -14L12 -27'):
  mood==='sneaky'?
   (i<0?'M-12 -21H12':'M-12 -29Q0 -37 12 -29'):
   ['M-11 -22Q0 -30 11 -22','M-12 -24H12','M-12 -23Q0 -31 12 -23'][traits.brows],
  'none',mood==='angry'?4.2:mood==='sneaky'?3.2:[3,3.4,4.4][traits.brows],mood?'#3b1f1a':ink))).join('')
  const eyes=traits.eyes===3?p('M-11 4Q0 -12 11 4','none',5):
   e(0,0,[10,12,13][traits.eyes],[14,12,15][traits.eyes],'#40202a',1)+
   e(0,7,7,4,'#97534b',0)+e(-3,-5,4.7,4.7,'#fff',0)+e(4,4,2.5,2.5,'#fff5cf',0)
 const openEye=mood==='angry'?
  e(0,1,8,9.5,'#3e201f',1)+e(-2,-2,3,3,'white',0)+e(2,6,2.8,1.8,'#985335',0):
  mood==='sneaky'?
   e(4,2,8,9,'#3e201f',1)+e(2,-1,2.8,2.8,'white',0)+e(6,6,2.6,1.8,'#985335',0):eyes
 const lid=mood==='angry'?p('M-10 -5H10','none',3.2,'#3b1f1a'):mood==='sneaky'?p('M-5 -5H13','none',3.2,'#3b1f1a'):''
 const nose=[p('M-2 27L2 30Q1 33 -2 32','none',2.6),p('M-3 31Q0 34 3 31','none',2.6),p('M0 25V31Q0 34 4 32','none',2.4)][traits.nose]
 const mouth=mood==='angry'?
  p('M-14 50Q0 38 14 50','none',3.4):
  mood==='sneaky'?
   p('M-14 46Q2 56 15 42M15 39Q19 40 18 44','none',3.2):
   [p('M-12 43Q0 55 12 43','none',3),
    p('M-13 42Q0 46 13 42Q9 60 0 60Q-9 60 -13 42Z','#7c3327',3.2)+p('M-8 44H8','none',3,'#fff4dd'),
    p('M-8 44Q0 52 8 44','none',3),
    e(0,46,4.5,5.5,'#7c3327',2.4)][traits.mouth]
 const freckles=traits.extra===1||traits.extra===5?
  many(3,j=>e(-27-j*7,30+(j%2)*4,2.1,2.1,'#b4643f',0)+e(27+j*7,30+(j%2)*4,2.1,2.1,'#b4643f',0)):''
 const glasses=traits.extra===2||traits.extra===5?
  e(-39,16,21,19,'none',2.8)+e(39,16,21,19,'none',2.8)+p('M-18 16H18M-60 14L-80 10M60 14L80 10','none',2.6):''
 const earrings=traits.extra===3?e(-83,36,4.5,4.5,'#ffd65e',2.2)+e(83,36,4.5,4.5,'#ffd65e',2.2):''
 const mole=traits.extra===4?e(24,35,2.6,2.6,'#5a3120',0):''
 const moodMark=mood==='angry'?
  g(98,-42,p('M-11 -2Q-4 -5 0 0M3 -11Q5 -4 0 0M11 2Q4 5 0 0M-3 11Q-5 4 0 0','none',3,'#c63c2a'),'rotate(12)'):
  mood==='sneaky'?
   g(102,-42,p('M0 -12Q2 -2 12 0Q2 2 0 12Q-2 2 -12 0Q-2 -2 0 -12Z','#ffd45c',2.4,'#9a5a21')):''
 const head=rear?rearHead(long,skin):
 [-1,1].map(i=>e(82*i,14,16,20,skin)+e(85*i,14,7,9,'#c5664e',0)).join('')+
 p('M-84 -9Q-87 -90 0 -91Q87 -90 84 -9L81 23C76 99 -74 99 -81 23Z',skin,4)+
 p('M-79 4Q-27 -3 5 -43Q37 0 81 6V-39L-2 -78L-79 -39Z','#b356383b',0)+
 p(long?'M-85 7C-106 -49 -61 -111 -5 -104C65 -111 105 -52 85 6Q62 -6 55 -30Q56 -18 65 -11Q28 -20 14 -52Q11 -26 -26 -15Q-14 -29 -13 -41Q-38 -7 -71 -4L-66 -17Z':'M-85 8Q-101 -20 -86 -58L-100 -57Q-86 -89 -49 -94L-60 -107Q-18 -124 7 -104Q89 -100 94 -37L101 -13L79 9L66 -29L42 -22L48 -42Q18 -15 -26 -16L-13 -35L-60 -17L-59 -29Z','url(#hair)',4)+
 p('M-64 -54Q-42 -87 -5 -84M7 -85L19 -83','none',9,'#a95636')+
 brows+
  [-1,1].map(i=>g(i*39,16,e(11*i,22,17,10,mood==='angry'?'#ef6c5c':'#ff8b88',0)+g(11*i,22,p('M-7 2L-5 -2M-1 2L1 -2M5 2L7 -2','none',2,'#ffd0b2'))+`<g class="blink">${openEye}</g>`+lid)).join('')+
 nose+mouth+moodMark+freckles+glasses+earrings+mole+
 (long?flower(-70,-39,1.08):'')
 const limbs=walking?[-1,1].map(i=>g(0,0,
  `<g class="stride ${i<0?'left':''}">`+
  p('M4 184H50L44 296H14Z','#446278',4)+
  (rear?r(9,281,41,28,paper,9,4)+p('M11 300H48'):p('M13 283H45Q78 289 69 308H11Z',paper,4)+p('M13 300H68'))+
  `</g><g class="swing ${i<0?'left':''}">`+
  p('M60 122L87 120L94 202Q108 235 79 233Q66 231 67 207Z',skin,4)+
  `</g>`,`scale(${i} 1)`)).join('')+r(-55,152,110,61,'#446278',13,4):''
 return g(walking?0:658,walking?0:356,limbs+(long&&!rear?p('M-88 5L-107 121Q-100 154 0 154Q100 154 107 121L88 5Z','#48201e'):'')+
 p('M-64 169L-67 147L-97 132Q-85 84 -32 79H32Q85 84 97 132L67 147L64 169Z',shirt,4)+
  (rear?p('M-34 79Q0 101 34 79L23 69H-23Z',paper)+p('M-24 38V77Q0 87 24 77V38Z',skin):
   p('M-37 79Q0 128 37 79L24 73H-24Z',paper)+p('M-24 57V80Q0 105 24 80V57Z',skin)+flower(34,126,.72))+
  p('M-58 122L-54 150M58 122L54 150')+
 head+
  (walking?'':state.cashOffer?customerCash(skin):[-1,1].map(i=>g(0,0,p('M85 137Q108 164 76 169L21 169Q6 171 3 160Q2 151 17 150L49 148L62 144L66 133Z',skin)+p('M15 162L16 168M25 162V168','none',2),`scale(${i} 1)`)).join('')))
}
