// Core SVG art kit and character/backdrop builders for the shop scene.
// Globals: palette constants (ink, paper, gold), primitive helpers (many, g, r,
// e, p, txt, hit, grad), shared <defs> gradients/patterns (defs), backdrop art
// (board, post, flower, tree, house, nightHour, streetHouses, catIsHere,
// background), storefront pieces (postNotice, creditNotice, storefront,
// frontDoors, lightSwitch), cat art (catFace, walkingCat, runningCat, shopCat,
// catArrivalStart) and people/visitors (faceTraits, elderHair, elderDetails,
// hicBubbles, walkingCustomer, fleeFromCounter, customer, whiteLady,
// ghostApparition, apparition, hauntWindow, hauntLead, hauntLines, hauntQuotes,
// customerShout, spiritPosition, outsideVisitor, hauntScene,
// omenGhostSilhouette, omenBuilders, omenScene).
// Coordinates: the desktop shop is 1440x1075; the street opening/window is
// x 0..1440, y 90..510, the sill/counter sits around y 510..716, and the counter
// customer is drawn around (658, 356) / scared at (911, 401) scale(.75). Most
// builders return SVG markup strings anchored at local (0,0) and placed by g().
// Drunk-party visuals: customer(..., 'drunk') and walkingCustomer(..., drunk=true)
// add .drunkSway, hicBubbles (.hicBubble circles) and flushed features; their
// CSS keyframes (drunkSway, hicFloat, stagger, tipsy) live in css/style.css.
// Layer/owner notes: buildShop() injects defs once per SVG root; ids here are
// referenced via url(#...) across files and must stay stable. background()
// calls weather helpers (weather, weatherSky, summerKite, summerFlock) and
// shelfSky references #skyScene/#skyDetails/#weatherSky; apparitions delegate
// to folklore[kind]() from encounters/folklore.js.
// Load order: after weather.js and folklore.js, before garden.js/neighborhood/
// layout/render; all cross-script globals resolve at call time.
// Shared palette: outline ink, cream paper and gold accent.
const ink='#70483e', paper='#fff4d9', gold='#ffd478'
// Build n SVG fragments with a callback and concatenate them (no separator).
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
// Wrap body in a <g> translated to (x,y), with optional extra transform and class.
const g=(x,y,body,t='',cls='')=>`<g${cls?` class="${cls}"`:''} transform="translate(${x} ${y}) ${t}">${body}</g>`
// Rounded <rect> with fill, corner radius a and stroke width s.
const r=(x,y,w,h,f,a=0,s=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${a}" fill="${f}" stroke-width="${s}"/>`
// <ellipse> centered at (x,y) with radii w/h, fill f and stroke width s.
const e=(x,y,w,h,f,s=3)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke-width="${s}"/>`
// <path> with fill (default none), stroke color (default ink) and stroke width s.
const p=(d,f='none',s=3,c=ink)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${s}"/>`
// Centered <text> with size, font, fill color and optional outline color/width.
const txt=(x,y,v,size,font='round',color=ink,out='none',sw=0)=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}" font-family="${font}" stroke="${out}" stroke-width="${sw}" paint-order="stroke">${v}</text>`
// Wrap art in a focusable button group (role, tabindex, aria-label, data-id, title).
const hit=(id,name,body)=>`<g role="button" tabindex="0" aria-label="${name}" data-id="${id}"><title>${name}</title>${body}</g>`
// Three-stop linearGradient; vertical=true makes it top-to-bottom instead of left-to-right.
const grad=(id,a,b,c,vertical=false)=>`<linearGradient id="${id}" ${vertical?'x2="0" y2="1"':''}><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
// Shared gradients and patterns (sky, wood, glass, hair, creature fills, glows, grain, bars).
// buildShop() injects this once before gardenDefs; gradient/pattern ids are global references.
const defs=`<defs>
${grad('wood','#ffe6b5','#f8d29c','#e8b47e',true)}
${grad('beam','#bf895f','#edbd8a','#bb805b')}
${grad('cabinet','#f6cd97','#ebbb88','#d69e74',true)}
${grad('drawerWell','#3c1e14','#6b3b26','#935b3a',true)}
${grad('drawerLip','#2c140c00','#2c140c38','#2c140c78',true)}
${grad('sky','#b7dfd8','#fff6d5','#ffdfa9',true)}
${grad('upperSky','#7ac9ea','#b7e5f2','#faefd3',true)}
${grad('noon','#379eda','#ace4fa','#fff0bc',true)}
${grad('sunset','#976298','#ff9968','#ffde80',true)}
${grad('night','#171b49','#454c91','#a17797',true)}
${grad('tin','#858a86','#fff8df','#a1a9a2')}
${grad('glaze','#6c241e66','#ffffff20','#56281855')}
${grad('hair','#87432e','#5a2b23','#3c2020',true)}
${grad('silverHair','#fff8e6','#d8d4c9','#97949a',true)}
${grad('glass','#c5e4db','#fffce1','#8ebfc0')}
${grad('nightFur','#323444','#090810','#201d28')}
${grad('ashen','#464454','#c9cbcc','#616473')}
${grad('moonHide','#111421','#426578','#070a13',true)}
${grad('wildfire','#ff9525','#ff4210','#8c1008',true)}
${grad('charcoal','#65322b','#19141c','#412523')}
${grad('horseFace','#13131c','#565461','#14131a')}
${grad('maskBone','#6c5e62','#dfd0be','#776662')}
${grad('batMembrane','#1c1926','#716b7a','#201b2a',true)}
${grad('linen','#d0ced1','#f6f6ed','#71697b',true)}
<radialGradient id="hauntGlow">
 <stop stop-color="#fff5c4"/><stop offset=".5" stop-color="#ffb13b" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a2f" stop-opacity="0"/>
</radialGradient>
<radialGradient id="coldGlow">
 <stop stop-color="#d8f6ff" stop-opacity=".85"/><stop offset=".6" stop-color="#8dc7ff" stop-opacity=".22"/><stop offset="1" stop-color="#6f9cff" stop-opacity="0"/>
</radialGradient>
<radialGradient id="warmGlow">
 <stop stop-color="#ffd0d8" stop-opacity=".72"/><stop offset=".5" stop-color="#e3456d" stop-opacity=".3"/><stop offset="1" stop-color="#a51d47" stop-opacity="0"/>
</radialGradient>
<radialGradient id="violetGlow">
 <stop stop-color="#e4c4ff" stop-opacity=".72"/><stop offset=".5" stop-color="#9256ff" stop-opacity=".28"/><stop offset="1" stop-color="#5422ad" stop-opacity="0"/>
</radialGradient>
<pattern id="grain" width="260" height="62" patternUnits="userSpaceOnUse">
${many(9,i=>p(`M${i*73%260-50} ${i*19%63} q34 -5 73 -1 t85 -1`,'none',1.6,i%3?'#84381942':'#fff4b675'))}
${e(132,32,18,3,'#913c2330',0)+e(131,32,8,1.6,'#82341555',0)}</pattern>
<pattern id="bars" width="46" height="46" patternUnits="userSpaceOnUse">${p('M0 46V0H46','none',9,'#534b3c')+p('M0 46V0H46','none',5,'#94a193')}</pattern>
</defs>`
// Wooden board: rounded rect filled with f, grain overlay and top highlight; used for shelves, signs and furniture.
function board(x,y,w,h,f='url(#wood)'){
 return r(x,y,w,h,f,3)+r(x,y,w,h,'url(#grain)',3,0)+p(`M${x+4} ${y+4}h${w-8}`,'none',3,'#ffdc93aa')
}
// Vertical beam post with rotated grain overlay; frames the storefront opening.
function post(x,w){
 return r(x,75,w,470,'url(#beam)')+g(x+w,75,r(0,0,470,w,'url(#grain)',0,0),'rotate(90)')+p(`M${x+6} 80v455`,'none',3,'#ffcb88')
}
// Five-petal flower accent; used for hair, shirt pockets, the sign and staff art.
function flower(x,y,size=1){
 return g(x,y,many(5,i=>g(0,0,e(0,-8,5,8,'#fff3cb',0),`rotate(${i*72})`))+e(0,0,5,5,'#ffae28',0),`scale(${size})`)
}
// Painted palm tree; background() wraps it in .windPalm so it bends with the weather CSS vars.
function tree(x,y,k){
 return g(x,y,p('M-12 200Q40 60 0 0Q55 60 10 200Z','#b78753',2,'#977249')+many(8,i=>g(0,0,p('M0 0Q40 -68 129 -4Q100 -16 85 -12L70 -28L76 -12L51 -14L39 -28L42 -12Z',i%2?'#80b560':'#579561',1,'#527e4a')+p('M0 0Q36 -40 105 -13','none',2,'#b4cf71'),`rotate(${i*45})`)),`scale(${k})`)
}
// Background neighbor house with roof, three window frames and wall strips; scaled by k around its base.
function house(x,y,k,roof,wall){
 return g(x,y,r(0,0,245,144,wall)+r(0,0,245,16,'#995c4033',0,0)+many(3,i=>g(18+i*78,27,r(0,0,48,68,'#ffeed2')+r(5,6,38,54,'#80b6b6')+p('M24 6V60M5 33H43','none',4,'#f9dcaa')))+p('M-24 0L20 -60H217L266 0Z',roof)+many(13,i=>p(`M${i*15+26} -58L${i*21-7} -1`,'none',4,'#fff4b54d'))+r(-24,-2,290,10,'#ffce8b'),`scale(${k})`)
}
// Hour (19:00) when the night sky and lit house windows are fully in, and the window cat's day ends.
const nightHour=19
// Anchor the houses and their lit windows to the same ground line behind the curb.
const streetHouses=[
 [322,.82,'#e17952','#ffdfa4'],[826,.83,'#e6734d','#ffe5b1'],
 [45,.74,'#67ada3','#ffffc5'],[1140,.88,'#d96e44','#ffdda1']
].map(([x,k,roof,wall])=>[x,439-144*k,k,roof,wall])
// True during the window cat's hours (08:00 up to 19:00); used by shopCat(), syncCat() and street-life placement.
const catIsHere=()=>minutes()>=480&&minutes()<nightHour*60
// Street backdrop for #backdrop: layered sky gradients, sun/moon/stars, clouds, hills, wind palms, houses, hedges, summer kites/flock and #weatherSky. Also embeds #skyScene/#skyDetails reused by shelfSky; called by refreshStreetTime().
function background(){
 const hour=minutes()/60
 // Linear 0..1 ramp of the current hour between start and end, clamped at both ends.
 const fade=(start,end)=>Math.min(1,Math.max(0,(hour-start)/(end-start)))
 const noon=fade(8,12),dusk=hour<8?1-fade(5,7.5):fade(14,17.5)
 const night=hour<8?1-fade(5,6.5):fade(17.5,nightHour)
 // Wrap body in a group with opacity, or return an empty string when opacity is 0.
 const layer=(opacity,body)=>opacity?`<g opacity="${opacity}">${body}</g>`:''
 // Full-width sky gradient rectangle for a palette id in defs.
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
   layer(night,many(44,i=>e(i*197%1440,280+i*61%230,1+i%3*.55,1+i%3*.55,'#fff7cd',0)))+'<use href="#weatherSky"/><use href="#skyRain"/></g></defs>'
  return r(-200,-200,1840,1300,'#84462b')+shelfSky+
   `<g id="skyScene">${skyScene}</g><g id="skyDetails">${skyDetails}</g><g id="weatherSky">${weatherSky(night)}</g><g opacity=".94" stroke="#936f4c">`+
 `<g opacity="${1-night*.88}">`+
 p('M0 360Q180 180 410 300T740 296T1140 294T1500 296V450H0','#99caa1',0)+
  `</g></g>`+
  (weather()==='Summer'&&hour>=7&&hour<18?`<g class="summerSky" pointer-events="none">${summerKite(460,186,179,.42)}${summerKite(927,-145,162,.32)}</g>`:'')+
  (weather()==='Summer'&&hour>=7&&hour<18?summerFlock():'')+
  `<g stroke="#936f4c">`+
  r(0,445,1440,86,'#f8d599',0,0)+p('M754 453L850 540H383L660 453','#ffebbc',0)+
  [[527,237,.97],[962,228,1.12],[884,267,.6]].map(([x,y,k])=>g(x,y,`<g class="windPalm">${tree(0,0,1)}</g>`,`scale(${k})`)).join('')+
  streetHouses.map(args=>house(...args)).join('')+
  r(0,438,1440,6,'#59965c',0,0)+
  many(100,i=>e(i*157%1470,419+i*39%12,19,14,['#81af52','#59965c','#b9cb59'][i%3],0))+
  many(32,i=>r(i*48,442,45,20,'#dca67b',2,1))+
  r(0,462,1440,4,'#9a623a55',0,0)+`</g>`+
  `<defs><g id="streetPots" stroke="#936f4c">`+
   many(2,i=>g(526+i*420,468,e(0,45,29,4,'#54332344',0)+p('M-24 0H24L17 45H-17Z','#cf7451')+'<g class="windPlant">'+many(9,j=>g(0,0,p('M0 0Q-24 -26 0 -73Q18 -27 0 0',j%2?'#57965b':'#92b849',1,'#497447'),`rotate(${j*17-68}) scale(${.65+j%3*.2})`))+'</g>'+r(-28,-3,56,11,'#ef9365'),'scale(.66)'))+
  `</g><g id="streetPlanters"><use href="#streetPots"/><use href="#streetPots" opacity="${night*.64}" style="filter:brightness(.23)"/></g></defs>`+
 layer(.24*dusk*(1-night),r(0,90,1440,445,'#fa732b',0,0))+
 layer(.62*night,r(0,90,1440,445,'#141444',0,0))+
   layer(night,streetHouses.map(([x,y,k])=>g(x,y,many(3,i=>g(23+i*78,33,r(0,0,38,54,'#ffdb81',1,0)+p('M19 0V54M0 27H38','none',4,'#996042'))),`scale(${k})`)).join(''))
}
// Paper notice board on a wooden post with role="img" and aria-label; body is drawn over the paper. Also reused by the Acash sign.
function postNotice(label,body,half=26,paint='#fff0c1',trim=ink){
 return `<g role="img" aria-label="${label}" pointer-events="none">`+
  r(-55,2-half,110,half*2+1,'#955435',6,2)+r(-55,-half,110,half*2-1,paint,6,3)+
  `<g stroke="${trim}">${r(-51,4-half,102,half*2-9,'none',4,1)}</g>`+
  [-46,46].map(x=>e(x,0,2.4,2.4,trim,0)).join('')+
  body+'</g>'
}
// Tilted "WALANG UUTANG" (no credit) signed notice hung near the left storefront post.
function creditNotice(){
 return g(428,354,postNotice('Walang uutang',
  txt(0,-3,'WALANG',18,'pack','#843b29')+txt(0,17,'UUTANG',21,'pack','#ad3428')),'rotate(-3)')
}
// Storefront shell: mesh side walls, beam posts, credit notice, board strips and #tableBoards; called once by buildShop().
function storefront(){
 return r(0,90,408,445,'url(#bars)')+r(1020,90,425,445,'url(#bars)')+
  post(367,122)+post(1007,44)+creditNotice()+board(475,510,538,32)+
 many(2,i=>g(i?1050:-12,0,board(0,344,i?415:380,20)+board(0,510,i?415:380,24)))+
  `<g id="tableBoards">`+board(-200,535,1840,151)+board(-200,686,1840,25,'#bf6f3a')+
  p('M0 601H1440M0 662H1440','none',2,'#ac5c33aa')+'</g>'
}
// Sliding mesh door panel, top board and grab handle (#frontDoors, .slidingDoor) clipped to #doorOpening; CSS moves it via --door-position, layout.js drags it.
function frontDoors(){
 const panel='<g class="slidingDoor meshDoor">'+
  r(0,0,518,380,'url(#bars)',0,0)+
  board(0,0,518,14,'#805133')+board(0,366,518,14,'#805133')+
  board(0,0,14,380,'#805133')+board(504,0,14,380,'#805133')+'</g>'
 return '<g id="frontDoors" pointer-events="none"><defs><clipPath id="doorOpening"><rect x="489" y="130" width="518" height="380"/></clipPath></defs>'+
  '<g clip-path="url(#doorOpening)">'+g(489,130,panel)+'</g>'+
  board(483,128,530,12,'#72452f')+
  '<g class="doorGrip grip-left" data-door="left" role="slider" tabindex="0" aria-label="Sliding mesh door" aria-valuemin="0" aria-valuemax="100" pointer-events="all">'+
   r(490,282,24,90,'#714833',8,3)+r(497,298,10,56,'#edc384',5,2)+
   '</g></g>'
}
// Wall light switch (data-id=toggleLights) with rocker/indicator and an oversized invisible #lightTarget hit rect resized in resize().
function lightSwitch(){
 return hit('toggleLights','Toggle shop lights',
  '<g id="lightSwitch">'+r(1012,359,35,65,'#fff0d1',7,3)+
  r(1019,372,21,34,'#6b513c',4,2)+
  '<rect class="lightRocker" x="1022" y="375" width="15" height="13" rx="3" fill="#fff9df"/>'+
  '<circle class="lightIndicator" cx="1029.5" cy="415" r="5" fill="#ffcc23"/></g>'+
  '<rect id="lightTarget" x="1007" y="350" width="44" height="83" fill="transparent" pointer-events="all"/>')
}
// Small heart accent path scaled by size; used on the shop cat and in staff art.
function heart(x,y,size=1,color='#ff8091'){
 return g(x,y,p('M0 15C-43 -8 -12 -26 0 -10C12 -26 43 -8 0 15Z',color,2.6),`scale(${size})`)
}
// Timeline timestamp (ms) when the window cat began arriving; null means no arrival animation.
let catArrivalStart=null
const tabby={coat:'#f6a459',stripe:'#d87a36',white:'#fff4d9',outline:ink,ear:'#f38983'}
function tabbyTail(path,width=13){
 return p(path,'none',width+4,tabby.outline)+p(path,'none',width,tabby.coat)+
  `<path d="${path}" fill="none" stroke="${tabby.stripe}" stroke-width="${width}" stroke-linecap="butt" pathLength="100" stroke-dasharray="9 10"/>`
}
// Front-facing tabby, also used on the can label and welcome sign.
function catFace(smiling=false){
 const {coat,stripe,white,outline,ear}=tabby
 return p('M-48 -17Q-49 -42 -40 -68Q-38 -72 -35 -68L-15 -39Q0 -43 15 -39L35 -68Q38 -72 40 -68Q49 -42 48 -17C80 52 -80 52 -48 -17Z',coat,3.5,outline)+
  p('M-44 -25L-38 -60L-26 -36ZM44 -25L38 -60L26 -36Z',ear,0)+
  p('M-44 18Q-35 7 -19 8Q0 1 19 8Q35 7 44 18Q32 33 0 33Q-32 33 -44 18Z',white,0)+
  p('M0 -33V-19M-15 -31L-10 -20M15 -31L10 -20M-34 -18L-29 -14M34 -18L29 -14','none',7,stripe)+
  [-1,1].map(s=>g(0,0,(smiling?
   e(26,10,7,3.6,'#f59072',0)+p('M13 4Q18 -4 24 4','none',3.8,'#39251f'):
   `<g class="blink">${e(19,4,4.5,7,'#181619',0)}</g>`)+
   p('M46 -6L36 -3M46 5L39 6','none',5,stripe)+
   p('M32 11L62 7M33 16L60 22','none',1.8,outline),`scale(${s} 1)`)).join('')+
  (smiling?p('M-8 17Q0 20 8 17Q6 28 0 28Q-6 28 -8 17Z','#f18b81',2.2,outline)+
   p('M-11 15Q-7 22 0 15Q7 22 11 15','none',2.5,outline):
   p('M-7 17Q-5 21 0 15Q5 21 7 17','none',2,outline))+
  p('M-4 12H4L0 16Z',outline,1,outline)
}
// Right-facing profile, mirrored with the body for leftward travel.
function catProfile(){
 const {coat,stripe,white,outline,ear}=tabby
 return p('M15 -25Q24 -37 36 -44Q39 -45 37 -36L32 -14Z',stripe,2.2,outline)+
  p('M26 -25L35 -38L31 -19Z',ear,0)+
  p('M-33 -9Q-23 -29 -6 -33Q0 -49 9 -55Q11 -55 12 -50L18 -29'+
    'Q42 -14 30 11Q33 21 24 29Q19 35 3 32Q-17 31 -29 18Q-39 5 -33 -9Z',coat,2.5,outline)+
  p('M-5 -27Q1 -44 9 -53L15 -27Z',stripe,0)+p('M8 -47L13 -28L7 -30Z',ear,0)+
  p('M-5 29Q-1 12 15 14Q24 16 30 10Q31 22 23 28Q18 34 3 31Z',white,0)+
  p('M-23 -14L-19 -11M-11 -21L-8 -17M-6 -10L1 -4M4 -18L9 -9M16 -15L19 -6M-27 1L-24 4M-20 13L-16 15','none',5.2,stripe)+
  `<g class="blink">${g(15,10,e(0,0,2.35,4.6,'#141315',0),'rotate(21)')+g(29,10,e(0,0,1.5,3.5,'#141315',0),'rotate(17)')}</g>`+
  p('M-29 6Q-16 5 0 13M-28 17Q-12 15 1 17','none',1.6,outline)
}
// Reuse the same markings and white socks through the walking and turning poses.
function tabbyBody(){
 const {coat,stripe,outline,white}=tabby
 return p('M-45 19Q-55 -7 -35 -21Q-22 -31 5 -21Q52 -24 44 7Q43 31 26 35Q9 39 -8 27Q-32 39 -45 19Z',coat,2.3,outline)+
  p('M-13 23Q3 14 20 32Q10 35 -13 23',white,0)+
  p('M-33 -15L-27 -8M-19 -21L-15 -12M-6 -19L-4 -11M8 -16L6 -8M23 -10L18 -5M35 -6L31 0'+
   'M-41 -3L-36 0M-25 0L-19 5M-10 -4L-8 1M1 4L5 10M12 1L15 4M26 6L31 10'+
   'M-37 11L-32 15M-20 15L-15 18M-8 11L-4 15M12 15L17 21M29 20L35 17','none',5.5,stripe)
}
function tabbyLeg(far,front){
 const {coat,stripe,outline,white}=tabby
 return p(front?'M-8 0Q-10 16 -5 28Q-4 37 10 34Q15 32 8 27L8 0':
  'M-11 -4Q-15 8 -7 18L-10 27Q-9 36 6 36Q14 35 3 27Q1 21 8 14Q14 6 11 -4',far?'#d98d51':coat,2,outline)+
  p(front?'M-6 17L7 14V27Q14 33 8 33Q-3 36 -4 27Z':'M-6 19L3 21L2 27Q12 36 5 35Q-8 34 -9 27Z',far?'#f1dfbf':white,0)+
  p('M-5 4L0 7M1 12L5 10','none',3.8,stripe)
}
function walkingCat(back=false){
 const leg=(x,near,front)=>g(x,18,`<g class="catWalkLeg ${near?'near':'far'} ${front?'frontLeg':'backLeg'}">`+
  tabbyLeg(!near,front)+'</g>')
 return `<g class="catRunner ${back?'rearView':'frontView'}">`+
  e(0,52,59,6,'#36262544',0)+leg(-20,false,false)+leg(37,false,true)+
  '<g class="catWalkBody">'+
  tabbyTail('M-40 -9C-76 1 -85 -45 -60 -65')+tabbyBody()+'</g>'+
  leg(-31,true,false)+leg(29,true,true)+
  g(46,-27,catProfile())+'</g>'
}
// Running cat with front/rear views and alternating legs for cat run art; not currently called by shopCat() (kept for reuse).
function runningCat(back=false){
 const cream='#fff4d9',ginger='#f6a459'
 const legs=(rear)=>[-1,1].map((side,i)=>g(side*(rear?25:20),rear?6:21,
  `<g class="catRunLeg ${rear?'hind':'fore'} leg-${i}">`+
  r(-8,-5,16,39,rear?ginger:cream,8,2)+e(0,34,11,7,cream,2)+'</g>')).join('')
 const ears=p('M-30 -39L-32 -64L-12 -52Q0 -58 12 -52L32 -64L30 -39Z',ginger,3)
 const rearHead=ears+e(0,-33,34,27,ginger,3)+
  p('M-10 -56L-7 -42M10 -56L7 -42','none',5,'#d87a36')
 return `<g class="catRunner ${back?'rearView':'frontView'}">`+
  e(0,49,43,8,'#70342d44',0)+legs(true)+
  '<g class="catRunTorso">'+e(0,6,31,39,ginger,3)+
  (back?p('M-23 -5L-13 -1M23 -5L13 -1M-25 9L-15 13M25 9L15 13','none',5,'#d87a36'):
   e(0,15,22,28,cream,0))+'</g>'+
  legs(false)+(back?rearHead:g(0,-31,catFace(),'scale(.65)'))+
  (back?'<g class="catRunTail">'+p('M0 20Q32 6 18 -25Q8 -43 25 -52','none',15,ink)+
   p('M0 20Q32 6 18 -25Q8 -43 25 -52','none',10,ginger)+'</g>':'')+'</g>'
}
// Mount the dish only during a meal. The seated pose survives counter redraws.
function serveCat(pose){
 pose.classList.remove('catArrival')
 const seated=pose.querySelector('.catSeated')
 seated.classList.add('eating')
 seated.insertAdjacentHTML('beforeend',`<g class="petPlate">`+
  e(0,31,51,6,'#70342d55',0)+
  p('M-44 16L-37 29Q0 40 37 29L44 16Z','#30998d',3)+
  e(0,16,44,11,'#ffefc8',3)+e(0,16,36,7,'#c18458',1)+
  `<g class="kibble">${many(11,i=>e((i%6-2.5)*10+(i>5?5:0),i>5?9:16,6,5,i%2?'#ac542b':'#ee9443',1.5))}</g>`+
  heart(0,27,.23)+'</g>')
 setTimeout(()=>{
  seated.classList.remove('eating')
  seated.querySelector('.petPlate')?.remove()
 },2600)
}
// Window cat with seated, arrival and departure poses.
function shopCat(){
 if(!catIsHere())return ''
 const {coat,white,stripe,outline}=tabby
 // Keep the same animation phase when the shop redraws after a sale or drag.
 const now=document.timeline.currentTime??0
 if(minutes()===480&&state.catArrivalDay!==state.day){
  state.catArrivalDay=state.day
  catArrivalStart=now
 }
 const elapsed=now-catArrivalStart
 const arriving=catArrivalStart!==null&&elapsed<2400
 const phase=-now
 const tail='M29 33C75 47 101 21 85 -16'
 return `<g id="shopCat" pointer-events="none" style="--cat-phase:${phase}ms;--trot-delay:${-elapsed}ms">`+g(875,474,
   '<clipPath id="catSill"><rect x="-140" y="-120" width="280" height="156"/></clipPath>'+
   `<g class="catPose ${arriving?'catArrival':''}">`+
   '<g class="catSeated">'+e(0,43,83,10,'#70342d55',0)+
  `<g class="catTail">${tabbyTail(tail,17)}</g>`+
   `<g class="catBreath"><g class="catBody" stroke="${outline}">${e(0,13,36,35,coat)+
    e(0,19,24,28,white,0)+e(-28,33,20,16,coat)+e(28,33,20,16,coat)+
    p('M-31 2L-25 5M31 2L25 5M-38 23L-32 26M38 23L32 26M-28 19L-24 22M28 19L24 22','none',5,stripe)+
    r(-23,10,16,37,white,8,2)+r(7,10,16,37,white,8,2)}</g>`+
    g(0,-28,`<g class="catHead">${catFace()}</g>`,'scale(.8)')+'</g>'+
  [-1,1].map(s=>g(30*s,40,`<g class="catPaw ${s<0?'left':'right'}" stroke="${outline}">`+e(0,0,15,11,white)+p('M-4 5V10M4 5V10','none',2,outline)+'</g>')).join('')+
   heart(0,40,.55)+
   '<rect class="petCat" role="button" aria-label="Pet the cat" tabindex="0" x="-55" y="-82" width="120" height="130" rx="32" fill="transparent" stroke="none"/>'+
   '</g>'+walkingCat(true)+'</g>')+'</g>'
}
// Reserved customer ids 5 (lola) and 6 (lolo) for the two elder neighbors; regular ids are 0-4.
const lolaId=5,loloId=6
// Return 'lola' or 'lolo' for the elder customer ids, otherwise null.
const elderKind=id=>id===lolaId?'lola':id===loloId?'lolo':null
// Deterministically derive skin, shirt, hair length, eyes, brows, nose, mouth and extra traits from customer id and look seed; elder ids return lola/lolo traits instead.
function faceTraits(c,seed=0){
 const n=(Math.imul((seed|0)+17,2654435761)+Math.imul((c|0)+3,40503))>>>0
 const t=(shift,count)=>Math.floor(n/2**shift)%count
 const elder=elderKind(c)
 const skin=['#ffcc9f','#e8aa76','#f7ba8a','#da9564','#ffd3a3'][elder?t(8,5):c]
 if(elder){
  const lola=elder==='lola'
  const shirt=(lola?['#c47794','#9377bc','#da765c']:['#69a7a1','#8094bc','#96a568'])[t(12,3)]
  return {elder,skin,shirt,long:lola,eyes:0,brows:2,nose:1,mouth:0,extra:2}
 }
 const shirt=['#fe8569','#5abfc1','#f3b642','#87ad65','#ba91dc'][c]
 return {skin,shirt,long:t(0,2)===0,eyes:t(3,4),brows:t(6,3),nose:t(9,3),mouth:t(12,4),extra:t(16,6)}
}
// Silver hair for lola (top bun) or lolo (short side tufts), with profile variants for walking poses.
function elderHair(kind,profile=false){
 const silver='url(#silverHair)',shine='#fff9ed'
 if(kind==='lola'){
  const bun=profile?g(-80,-68,e(0,0,34,33,silver,4)+p('M-24 -3Q-20 -21 0 -23','none',6,shine)):
   g(-21,-94,e(0,0,36,34,silver,4)+p('M-25 -5Q-20 -23 3 -25','none',6,shine))
  return bun+(profile?
   p('M-43 22C-91 48 -108 -14 -87 -57C-58 -117 50 -119 78 -56Q89 -34 82 -14Q60 -17 43 -49Q17 -11 -23 -8L-30 13Z',silver,4)+
   p('M-65 -57Q-40 -91 12 -82M-42 -27Q-7 -36 13 -58','none',6,shine):
   p('M-85 10C-108 -40 -70 -117 -4 -99C53 -119 104 -57 85 10L74 -14Q26 -14 0 -61Q-26 -14 -74 -14Z',silver,4)+
   [-1,1].map(s=>g(0,0,p('M13 -79Q35 -42 67 -40M32 -81Q57 -70 67 -56','none',6,shine),`scale(${s} 1)`)).join(''))
 }
 return profile?
  p('M-44 40Q-86 31 -78 -33Q-69 -66 -41 -73Q-45 -44 -12 -38L-24 -3L-39 3Z',silver,4)+
  p('M-62 -24L-56 5','none',6,shine):
  [-1,1].map(s=>g(0,0,p('M76 16Q58 -26 60 -54Q72 -51 79 -39L83 -52Q103 -25 87 11Z',silver,4)+
   p('M76 -28L80 -11','none',5,shine),`scale(${s} 1)`)).join('')
}
// Wrinkles plus lola's earrings or lolo's mustache; profile=true uses the side-view face offsets.
function elderDetails(kind,profile=false){
 const wrinkles='#a55b43'
 if(profile)return p('M22 -24Q39 -29 57 -24M16 24L22 22M18 29L24 26','none',2,wrinkles)+
  (kind==='lola'?e(-29,37,6,6,paper,2):
   p('M79 34Q59 29 50 46Q69 46 77 40L85 43Z','url(#silverHair)',2))
 return p('M-22 -30Q0 -26 22 -30M-16 -39Q0 -36 16 -39M-65 18L-72 16M-64 23L-71 25M65 18L72 16M64 23L71 25','none',2,wrinkles)+
  (kind==='lola'?[-1,1].map(s=>e(s*82,34,6,6,paper,2)).join(''):
   p('M0 37C-12 28 -23 43 -35 40Q-22 54 0 42Q22 54 35 40C23 43 12 28 0 37Z','url(#silverHair)',2.2))
}
// Three rising bubbles beside the head read as a tipsy hiccup.
function hicBubbles(x,y,scale=1){
 return g(x,y,many(3,i=>`<circle class="hicBubble b${i}" cx="${i*13}" cy="${-i*17}" r="${7-i*1.6}" fill="#fff7dc" fill-opacity=".92" stroke="#8a5f4a" stroke-width="2"/>`),`scale(${scale})`)
}
// The window sill hides the lower body as customers pass from left to right.
// Pass drunk=true for guests who have already finished an alcoholic round.
function walkingCustomer(c,seed,scared=false,angry=false,drunk=false){
  const {skin,shirt:top,long,eyes,extra,elder}=faceTraits(c,seed)
  const shirt=wetDay()?coatColor(seed):top
 const hair=long?
  'M-29 52Q-39 12 -24 -3Q20 -13 41 -50Q52 -22 86 -12C84 -117 -64 -135 -91 -39Q-103 -4 -91 29Q-90 82 -117 112Q-86 144 -38 127L-20 91Z':
  'M-30 50L-35 3Q14 -5 37 -47Q43 -22 77 -9L72 -28L94 -10Q94 -87 14 -104L-4 -117L-37 -98L-72 -99L-64 -87Q-97 -68 -98 -29L-108 -12L-95 -16Q-94 32 -59 55L-56 39Z'
  const art=rainGear(seed)+umbrellaArm(seed,skin,true)+p('M-60 172Q-64 75 -7 72Q59 65 61 172Z',shirt,4)+
  p('M-15 66Q12 104 37 81L37 58Z',paper)+flower(42,122,.64)+
  `<g class="swing">`+p('M-29 120L-30 185Q-23 209 -2 191L4 120Z',skin,4)+
  p('M-42 127Q-44 82 -13 84Q16 85 13 130Z',shirt,4)+'</g>'+
  p('M-58 7Q-65 -93 20 -87Q81 -84 82 12L94 25Q96 31 82 33C78 91 -42 92 -58 7Z',skin,4)+
  (elder?elderHair(elder,true):p(hair,'url(#hair)',4)+p('M-75 -46Q-56 -82 -17 -83M-5 -84L7 -83','none',8,'#a95636'))+
  e(-29,18,15,19,skin)+p('M-36 19Q-32 8 -24 19','none',3,'#c5664e')+
  (drunk?
   p('M32 -2Q44 -12 58 -7','none',3.4)+
   e(47,17,12,11,'#fffdf3',2.6)+e(52,21,5,5,'#40202a',1)+e(50,18,2,2,'white',0)+
   p('M35 13Q48 20 60 11','none',3.6,'#3b1f1a')+
   e(31,37,15,9,'#ff5f74',0)+e(8,36,12,8,'#ff5f7499',0)+
   p('M56 46Q63 37 70 46Q76 56 86 43','none',3.6)+p('M66 50Q70 58 76 51','#ff8b88',1.6):
   p(angry?'M32 -13Q43 -3 60 1':scared?'M32 -18Q39 -10 57 -12':'M34 -6Q46 -14 56 -6','none',angry?5:3)+
   (scared?e(47,16,17,19,'white',3)+e(54,16,7,10,'#30182a',0):
    eyes===3&&!angry?p('M37 19Q46 6 55 19','none',4):e(47,16,10,13,'#40202a',1)+e(50,12,4,4,'white',0))+
   e(31,37,15,9,'#ff8b88',0)+(scared?e(63,48,9,11,'#512038',3):p(angry?'M55 51Q64 40 77 46':'M59 44Q66 51 77 45','none',3)))+
  ([2,5].includes(extra)?e(49,16,20,19,'none',3)+p('M29 15L-17 11'):'')+
  ([1,5].includes(extra)?many(3,i=>e(23+i*8,34+i%2*4,2,2,'#b4643f',0)):'')+
  (extra===3?e(-29,37,5,5,'#ffd65e',2):extra===4?e(24,35,2.6,2.6,'#5a3120',0):'')+
  (elder?elderDetails(elder,true):long?flower(-57,-35,1.08):'')
 return drunk?`<g class="drunkSway">${art+hicBubbles(96,-34,.9)}</g>`:art
}
// Face the shop on the final approach. Swing each arm with the opposite foot.
function frontWalker(who,drunk){
 const {skin}=faceTraits(who.customer,who.look)
 const sides=[-1,1].map(side=>{
  const leg=r(10,168,44,110,'#526b91',16,4)+r(9,253,46,13,'#92aaca',4,3)+
   r(8,270,52,32,'#e56b44',14,4)+p('M21 278H43M21 286H43','none',4,paper)+r(6,295,56,11,paper,5,3)
  const arm=r(65,115,28,78,skin,14,4)+e(79,190,16,18,skin,3)
  return g(0,0,`<g class="frontStep">${leg}</g><g class="frontArm">${arm}</g>`,`scale(${side} 1)`,side<0?'leftStride':'rightStride')
 }).join('')
 const face=customer(drunk?'drunk':'',{customer:who.customer,look:who.look},false,true)
 return `<g class="frontWalk"><g class="frontBob">${sides}${r(-60,154,120,45,'#364361',14,4)}${g(-658,-356,face)}</g></g>`
}
// Table walks start far enough from the sill to see both shoes. Mirror the
// whole figure for leftward travel so the knees and toes always point forward.
function tableWalker(who,facing,drunk,scared=false){
 const leg=(far)=>{
  const denim=far?'#364361':'#526b91'
  return `<g class="stepLeg ${far?'far':'near'}">`+
   r(-20,-10,40,76,denim,15,4)+
   `<g transform="translate(0 55)"><g class="stepKnee">`+
   r(-18,-12,36,69,denim,12,4)+r(-19,39,38,12,'#92aaca',4,3)+
   p('M-17 52H14L26 59Q44 59 41 74H-20Z',far?'#994635':'#e56b44',4)+
   p('M9 55L5 61M19 59L16 65','none',4,paper)+
   r(-21,69,63,10,paper,4,3)+'</g></g></g>'
 }
 return `<g transform="scale(${facing} 1)"><g class="footsteps">`+
  g(0,175,g(-12,0,leg(true))+r(-53,-20,106,44,'#364361',17,4)+g(12,0,leg(false)))+
   walkingCustomer(who.customer,who.look,scared,false,drunk)+'</g></g>'
}
// Clear #passers and play the frightened run (or static frames with reduced motion) after a haunt or non-robber threat; removes the temporary .startled and .shout nodes as they finish.
function fleeFromCounter(svg){
 const passers=svg.querySelector('#passers')
 passers.replaceChildren()
 const scared=svg.querySelector('.startled')
 if(!scared)return
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  // Switch between still frames so the shout and the visitor's line stay readable.
  const shout=svg.querySelector('.shout'),speech=svg.querySelector('.hauntSpeech,.threatBubble')
  shout.style.visibility='visible'
  if(speech)speech.style.display='none'
  setTimeout(()=>{
   scared.remove()
   shout.remove()
   if(speech)speech.style.display=''
  },1170)
  return
 }
 passers.innerHTML=`<g class="panicRun"><g class="footsteps">`+
  p('M-130 -20H-202M-116 36H-176M-131 84H-227','none',6,'#fff4be')+
  walkingCustomer(state.customer,state.look,true)+'</g></g>'
 const runner=passers.firstElementChild
 runner.addEventListener('animationend',event=>{
  if(event.animationName==='dashAway')runner.remove()
 })
}
// Draw the same bent fist for either participant, mirrored by the caller.
function swingingArm(skin){
 return r(-65,-12,70,24,skin,12,4)+e(-69,0,17,17,skin,4)+
  p('M-78 -6H-68M-79 2H-70','none',2)
}
// Build the rumble around a local origin so the dust can roll independently
// of the fists, shoes and stars bursting through its outline.
function rumbleCloud(skin,otherSkin){
 const shoe=r(-48,-12,54,24,'#536d95',5,4)+
  p('M-43 -15H-66Q-77 -14 -76 -4V24Q-74 37 -61 35Q-51 34 -51 22L-43 9Z','#dc5836',4)+
  r(-79,-15,8,50,paper,4,3)+p('M-55 -4H-47M-57 4H-49','none',3,paper)
 const limbs=[[-78,-47,37,swingingArm(skin)],[67,36,207,swingingArm(otherSkin)],
  [44,-65,119,shoe],[-69,36,-35,shoe]].map(([x,y,angle,art],i)=>
   g(x,y,`<g class="rumbleLimb" style="animation-delay:${-i*.17}s">${art}</g>`,`rotate(${angle})`)).join('')
 const dust=p('M-102 30C-139 14 -124 -43 -90 -42C-95 -79 -50 -104 -26 -82C-7 -119 58 -97 57 -66C98 -80 125 -37 104 -12C147 13 117 62 87 59C78 94 34 102 13 81C-9 112 -63 93 -61 68C-94 88 -126 57 -102 30Z','#dfbea1',5)+
  p('M-102 30C-139 14 -124 -43 -90 -42C-95 -79 -50 -104 -26 -82C-7 -119 58 -97 57 -66C98 -80 125 -37 104 -12Q120 14 83 27Q78 62 38 50Q0 89 -36 46Q-64 58 -81 27Z','#fff1cf',0)+
  p('M-91 -42Q-74 -41 -69 -24M-26 -82Q-12 -74 -12 -63M57 -66Q39 -59 44 -44M-72 15Q-53 -3 -40 17T-9 23M22 -21Q51 -30 64 1M12 81Q19 64 38 64','none',4,'#bc8866')+
  p('M-75 -53Q-70 -72 -49 -71M2 -84Q24 -92 37 -77M72 -53Q88 -52 91 -35','none',8,'#fffefa')
 const sparks=many(8,i=>g(0,0,`<g class="rumbleSpark" style="animation-delay:${-i*.24}s">`+
  (i%2?e(0,0,13,10,'#ffefce',3)+e(23,7,6,5,paper,2):
   p('M0 -23L7 -7L23 -5L11 6L15 22L0 13L-15 22L-11 6L-23 -5L-7 -7Z','#ffcf37',3))+'</g>',`rotate(${i*45+18})`))
 return g(-8,22,`<g class="rumbleCloud" pointer-events="none">${limbs}<g class="rumbleDust">${dust}</g>${sparks}</g>`)
}
// Reuse the angry face and drunk balance. The arm reaches the first queue
// position on the left; the recoil and small impact mark share that timing.
function drunkOutburst(){
 if(state.walkout.bruised)return g(74,0,customer('bruised'),'','drunkOutburst bruisedGuest')
 const skin=faceTraits(state.customer,state.look).skin
 const arm=state.walkout.hit?g(-71,120,`<g class="shoveArm">${swingingArm(skin)}</g>`):''
 const impact=state.walkout.hit?g(-126,53,`<g class="impactMark">`+
  p('M-14 -6L-34 -15M-6 -15L-14 -36M8 -14L18 -32','none',7,'#ffcc53')+'</g>'):''
 // Only the first shopper joins the scuffle; the others keep their places.
 const target=state.line?.[0]
 const cloud=state.walkout.fight&&target?rumbleCloud(skin,faceTraits(target.customer,target.look).skin):''
 const guest=`<g class="drunkOutburst">${g(-658,-356,customer('angry'))}${hicBubbles(98,-58)}${arm}</g>`
 return g(658,356,guest+impact+cloud)
}
// Draw a customer with mood, clothing and the current payment or waiting pose.
function customer(mood='',who=state,calling=false,waiting=false){
 const traits=faceTraits(who.customer,who.look)
 const {skin,shirt,long,elder}=traits
 const scared=mood==='scared'||mood==='surprised'||mood==='witness'
 const bruised=mood==='bruised'
 const hurt=mood==='hurt'||bruised
 const brows=[-1,1].map(i=>g(i*39,16,p(scared||hurt?
  (i<0?'M-15 -26Q-1 -26 11 -38':'M-11 -38Q1 -26 15 -26'):mood==='angry'?
  (i<0?'M-12 -27L12 -14':'M-12 -14L12 -27'):
  mood==='sneaky'?
   (i<0?'M-12 -21H12':'M-12 -29Q0 -37 12 -29'):
  mood==='drunk'?
   (i<0?'M-11 -17Q0 -28 11 -22':'M-11 -22Q0 -28 11 -17'):
   ['M-11 -22Q0 -30 11 -22','M-12 -24H12','M-12 -23Q0 -31 12 -23'][traits.brows],
  'none',mood==='angry'?4.2:mood==='sneaky'?3.2:mood==='drunk'?3.4:[3,3.4,4.4][traits.brows],mood?'#3b1f1a':ink))).join('')
  const eyes=traits.eyes===3?p('M-11 4Q0 -12 11 4','none',5):
   e(0,0,[10,12,13][traits.eyes],[14,12,15][traits.eyes],'#40202a',1)+
   e(0,7,7,4,'#97534b',0)+e(-3,-5,4.7,4.7,'#fff',0)+e(4,4,2.5,2.5,'#fff5cf',0)
 const openEye=hurt?p('M-12 -8L10 0L-12 8','none',5)+
  p('M-14 9Q-27 26 -14 27Q-3 26 -14 9Z','#97e4ff',2):mood==='drunk'?
  e(0,3,12,9,'#fffdf3',2.6)+e(1,5,5,5,'#3e201f',1)+e(-1,3,2,2,'white',0):scared?
  e(0,0,17,20,'#fffdf3',3)+e(-6,0,7,10,'#30182a',1)+e(-8,-5,2.7,3,'white',0):mood==='angry'?
  e(0,1,8,9.5,'#3e201f',1)+e(-2,-2,3,3,'white',0)+e(2,6,2.8,1.8,'#985335',0):
  mood==='sneaky'?
   e(4,2,8,9,'#3e201f',1)+e(2,-1,2.8,2.8,'white',0)+e(6,6,2.6,1.8,'#985335',0):eyes
 const lid=mood==='drunk'?p('M-11 -2Q0 4 11 -2','none',3.4,'#3b1f1a'):mood==='angry'?p('M-10 -5H10','none',3.2,'#3b1f1a'):mood==='sneaky'?p('M-5 -5H13','none',3.2,'#3b1f1a'):''
 const nose=[p('M-2 27L2 30Q1 33 -2 32','none',2.6),p('M-3 31Q0 34 3 31','none',2.6),p('M0 25V31Q0 34 4 32','none',2.4)][traits.nose]
 const mouth=hurt?p('M-19 53Q0 29 19 53Q20 63 10 60Q0 56 -10 60Q-20 63 -19 53Z',paper,3)+
  p('M-13 54Q0 48 13 54','none',2):mood==='drunk'?
  p('M-14 45Q-5 39 1 47Q7 55 15 43','none',3.4)+p('M-7 55Q0 63 8 54','#ff8b88',2):scared?
  e(0,53,12,15,'#512038',3)+p('M-8 61Q0 53 8 61Q0 71 -8 61Z','#ff9392',0):mood==='angry'?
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
 // Mirror the black eye and cheek bandage so both faces read clearly together.
 const moodMark=bruised?g(0,0,
   e(-39,18,24,21,'#ad6088',0)+e(-39,19,19,15,'#774878',0)+
   p('M-54 17Q-39 25 -24 16','none',5,'#361d33')+
   p('M-48 26L-45 30M-41 27L-38 31','none',2,'#e298ac')+
   g(45,41,r(-19,-8,38,16,'#ffdda3',5,2)+r(-7,-7,14,14,'#e6a369',2,0)+
    e(-13,0,1.7,1.7,ink,0)+e(13,0,1.7,1.7,ink,0),'rotate(-22)'),
   `scale(${who===state?1:-1} 1)`,'bruisedFace'):mood==='drunk'?hicBubbles(106,-66,.95):scared?
  g(78,-10,p('M0 -22Q-22 9 0 11Q22 9 0 -22Z','#92e6ff',3,'#446791')+e(-4,1,2,4,'white',0),'rotate(-18)')+
  g(-102,-71,p('M-14 1L-32 -18M0 -8L-7 -39M-19 18L-45 13','none',12,'#783f37')+
   p('M-14 1L-32 -18M0 -8L-7 -39M-19 18L-45 13','none',6,'#ffe273')):mood==='angry'?
  g(98,-42,p('M-11 -2Q-4 -5 0 0M3 -11Q5 -4 0 0M11 2Q4 5 0 0M-3 11Q-5 4 0 0','none',3,'#c63c2a'),'rotate(12)'):
  mood==='sneaky'?
   g(102,-42,p('M0 -12Q2 -2 12 0Q2 2 0 12Q-2 2 -12 0Q-2 -2 0 -12Z','#ffd45c',2.4,'#9a5a21')):''
 const head=
 [-1,1].map(i=>e(82*i,14,16,20,skin)+e(85*i,14,7,9,'#c5664e',0)).join('')+
 p('M-84 -9Q-87 -90 0 -91Q87 -90 84 -9L81 23C76 99 -74 99 -81 23Z',skin,4)+
  (elder?elderHair(elder):p('M-79 4Q-27 -3 5 -43Q37 0 81 6V-39L-2 -78L-79 -39Z','#b356383b',0)+
 p(long?'M-85 7C-106 -49 -61 -111 -5 -104C65 -111 105 -52 85 6Q62 -6 55 -30Q56 -18 65 -11Q28 -20 14 -52Q11 -26 -26 -15Q-14 -29 -13 -41Q-38 -7 -71 -4L-66 -17Z':'M-85 8Q-101 -20 -86 -58L-100 -57Q-86 -89 -49 -94L-60 -107Q-18 -124 7 -104Q89 -100 94 -37L101 -13L79 9L66 -29L42 -22L48 -42Q18 -15 -26 -16L-13 -35L-60 -17L-59 -29Z','url(#hair)',4)+
  p('M-64 -54Q-42 -87 -5 -84M7 -85L19 -83','none',9,'#a95636'))+
 brows+
   [-1,1].map(i=>g(i*39,16,e(11*i,mood==='drunk'?25:22,17,mood==='drunk'?12:10,mood==='drunk'?'#ff5f74':mood==='angry'?'#ef6c5c':'#ff8b88',0)+g(11*i,22,p('M-7 2L-5 -2M-1 2L1 -2M5 2L7 -2','none',2,'#ffd0b2'))+(hurt?g(0,0,openEye,`scale(${-i} 1)`):`<g class="blink">${openEye}</g>`)+lid)).join('')+
 nose+(mood==='drunk'?`<g class="partyMouth">${mouth}${e(0,48,10,8,'#713333',2)}</g>`:mouth)+moodMark+freckles+glasses+earrings+mole+
  (elder?elderDetails(elder):long?flower(-70,-39,1.08):'')
  const scanning=who===state&&state.qrOffer
  const restingHands=waiting?[]:[-1,1].filter(side=>side===-1?!wetDay():!calling&&!scanning)
   const body=rainGear(who.look)+(long&&!elder?p('M-88 5L-107 121Q-100 154 0 154Q100 154 107 121L88 5Z','#48201e'):'')+
 p('M-64 169L-67 147L-97 132Q-85 84 -32 79H32Q85 84 97 132L67 147L64 169Z',shirt,4)+
  p('M-37 79Q0 128 37 79L24 73H-24Z',paper)+p('M-24 57V80Q0 105 24 80V57Z',skin)+flower(34,126,.72)+
  p('M-58 122L-54 150M58 122L54 150')+
  rainGear(who.look,true)+head+umbrellaArm(who.look,skin)+
  (scanning?customerQRPhone(skin):'')+
    (who===state&&(state.cashOffer||state.walkout?.tender)?customerCash(skin):restingHands.map(i=>g(0,0,p('M85 137Q108 164 76 169L21 169Q6 171 3 160Q2 151 17 150L49 148L62 144L66 133Z',skin)+p('M15 162L16 168M25 162V168','none',2),`scale(${i} 1)`,i<0?'leftHand':'')).join(''))
   const fleeing=mood==='scared'
   return g(fleeing?911:658,fleeing?401:356,mood==='drunk'?`<g class="drunkSway">${body}</g>`:body,
    fleeing?'scale(.75)':'',mood==='surprised'?'roachShock':who===state&&!scared?'counterGuest':'')
}

// After-hours visitors. Their faces sit where a customer's face would be, so the
// same window scene, speech bubble placement and portrait scaling apply.
function whiteLady(shadow=false){
 const dark='#090910',cloth=shadow?dark:'url(#ladyGown)',edge=shadow?dark:'#838590'
 const sleeve=p('M42 -110Q66 -108 69 -82L81 -11Q70 -5 55 -5L40 -66Z',cloth,2,edge)+
  p('M59 -5L76 -9L80 37L76 52L71 58L68 41L64 46L65 31Z',shadow?dark:'#494650',2,dark)
 const gown='M-51 -109Q0 -129 51 -109L42 -40C46 2 66 53 64 109L75 163Q56 174 37 169Q17 180 -7 171Q-32 177 -44 168Q-60 172 -77 163C-69 91 -68 43 -43 -41Z'
 const hair='M-3 -185C-44 -185 -40 -135 -56 -110C-69 -87 -42 -28 -57 14Q-36 -6 -38 -46L-33 -16Q-17 -59 -22 -91Q-3 -77 19 -92C22 -59 52 -51 41 -10Q65 -43 47 -98C36 -141 41 -184 -3 -185Z'
 const feet=shadow?[-1,1].map(side=>g(side*26,160,`<g class="ladyFoot">${p('M-9 -8H9L12 27Q14 36 -10 34Z',dark,0)}</g>`)).join(''):''
 return feet+`<g class="ghostFloat">${sleeve+g(0,0,sleeve,'scale(-1 1)')+p(gown,cloth,2,edge)}`+
  (shadow?'':p('M-34 -110L3 -66L33 -111Z','#383743',2,'#767787')+
   p('M-31 -85L3 -65L26 -90M3 -65Q-1 -15 5 36L3 161M34 -45Q50 79 39 165M-34 -49Q-56 90 -43 163','none',2,'#76788988')+
   many(8,i=>p(`M${i*8-29} -34Q${i*12-39} 38 ${i*17-60} 162`,'none',i%2?3:1,'#ffffff66')))+
  `<g class="ghostHair">${p(hair,shadow?dark:'url(#ladyHair)',2,dark)}`+
  (shadow?'':p('M-4 -181C-39 -173 -25 -102 -45 -67M8 -180Q34 -168 33 -119T51 -34M19 -172Q43 -107 46 -83','none',1.5,'#86869844')+
   p('M-28 -124Q-23 -35 -46 1M-35 -133Q-68 -76 -51 -16M31 -129Q34 -75 51 -55T45 -8','none',1.6,dark))+'</g></g>'
}
// Full in-window ghost apparition: cold glow aura plus the white lady and her local gradients; used by apparition('ghost').
function ghostApparition(){
 return `<g class="apparition apparition-ghost" aria-hidden="true">
  <defs>
   <linearGradient id="ladyGown"><stop stop-color="#656778"/><stop offset=".32" stop-color="#c2c4cc"/><stop offset=".69" stop-color="#f6f5ee"/><stop offset="1" stop-color="#a8adbc"/></linearGradient>
   <linearGradient id="ladyHair"><stop stop-color="#20202a"/><stop offset=".45" stop-color="#040407"/><stop offset=".82" stop-color="#121219"/><stop offset="1" stop-color="#36353f"/></linearGradient>
  </defs>
  <ellipse class="ghostAura" cx="0" cy="0" rx="135" ry="185" fill="url(#coldGlow)" stroke="none"/>
  ${whiteLady()}</g>`
}
// Build the in-window apparition for a haunt kind; 'ghost' uses ghostApparition(), other kinds call folklore[kind]().
function apparition(kind){
 if(kind==='ghost')return ghostApparition()
 return `<g class="apparition apparition-${kind}" aria-hidden="true">${folklore[kind]()}</g>`
}
// Night haunt window [start,end] in minutes after midnight (01:00-04:00) and the warning lead time in seconds.
const hauntWindow=[60,240],hauntLead=6
// Two-line Tagalog pleas for the apparition speech bubble, joined into hauntQuotes keys.
const hauntLines=[['Hindi ka pa','magsasara?'],['May hinihintay','ka ba?']]
// Joined quote strings stored in state.haunt.quote; hauntScene() finds the split lines back by index.
const hauntQuotes=hauntLines.map(lines=>lines.join(' '))
// Comic "AAAH!" shout burst placed by default at (883,227); used by hauntScene() and the holdaper threat scene.
function customerShout(y=227,scale=1){
 return g(883,y,`<g class="shout">`+
  p('M-114 2L-146 -41L-68 -34L-47 -71L-6 -41L49 -73L57 -40L134 -57L112 -8L153 19L82 26L91 60L21 44L32 89L-15 48L-87 66L-75 33L-145 44Z','#fff1ad',5,'#91332d')+
  txt(0,20,'AAAH!',66,'pack','#c33a32','#fffbe6',7)+'</g>',`rotate(-7) scale(${scale})`)
}
// Shared transform placing an apparition at the shop window/counter area for haunt and omen scenes.
const spiritPosition='translate(658 355) scale(.72)'
// Hovering apparition on the street outside the window; render() draws it in #hauntOutside while state.haunt is active.
function outsideVisitor(kind){
 return `<g transform="${spiritPosition}"><g class="streetHover">${apparition(kind)}</g></g>`
}
// Window scene for an active haunt: optional startled customer and shout plus the apparition's two-line quote bubble (hasCustomer=false leaves the shop empty).
function hauntScene(quote,hasCustomer=true){
 const lines=hauntLines[hauntQuotes.indexOf(quote)]
 return (hasCustomer?`<g class="startled">${customer('scared')}</g>`:'')+
  (hasCustomer?customerShout():'')+
  g(878,167,
  `<g class="hauntSpeech" data-speech="haunt" lang="tl" role="note" aria-label="${quote}">`+
   txt(0,53,lines[0]+' ',30,'pack','#fff5ff','#160d26',7)+
   txt(0,96,lines[1],34,'pack','#ffb2b2','#160d26',7)+
   `</g>`)
}
// The warning shows only the visitor that is on its way, as a dark silhouette.
// Solid dark white-lady silhouette with cold halo, used for the distant ghost omen instead of the full-color apparition.
function omenGhostSilhouette(){
 return '<ellipse class="omenHalo" cx="0" cy="0" rx="130" ry="183" fill="url(#coldGlow)"/>'+whiteLady(true)
}
// Map of haunt kind -> omen builder; also drives hauntKinds in events.js (must list every kind).
const omenBuilders={ghost:omenGhostSilhouette,...folklore}
// Approaching-omen overlay for #omenSky: dims the opening and animates the chosen silhouette in from one side; called from setOmen() in events.js.
function omenScene(kind='ghost'){
 const k=omenBuilders[kind]?kind:'ghost'
 const approach=` style="--approach-x:${k==='ghost'&&Math.random()<.5?-422:580}px;animation-duration:${hauntLead}s"`
 return `<rect class="omenDim" x="0" y="90" width="1440" height="420" fill="#0b0618" opacity=".2"/>`+
  `<g transform="${spiritPosition}" stroke="none"><g class="omenFigure omenFigure-${k}"${approach} data-kind="${k}" aria-hidden="true"><g class="approachMotion">${omenBuilders[k]()}</g></g></g>`
}
