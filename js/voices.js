// Original, wordless shop chatter. The two voices use different pitch and vowel ranges.
const customerVoice=(()=>{
 let audio,voice,spokenBubble
 const vowels={
  a:[820,1340,2680],e:[530,1940,2560],i:[340,2250,3010],
  o:[530,940,2450],u:[380,820,2200]
 }
 const phrases=['aiio','aeiu','oiae','ueao','ieoa']
 const replies={payment:'aao',thanks:'aaiaio',short:'uaoe',return:'eoao',extra:'eiau'}
 function prepare(){
  if(!window.AudioContext||document.hidden||soundToggle.getAttribute('aria-pressed')!=='true')return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  return audio
 }
 // Unlock effects on a gesture, even if the café music is switched off.
 document.querySelector('#play').addEventListener('click',prepare,{once:true})
 document.querySelector('#registerSound').addEventListener('click',()=>queueMicrotask(prepare))
 function stop(){
  if(!voice)return
  voice.gain.setTargetAtTime(0,audio.currentTime,.006)
  voice=null
 }
 function syllable(letter,hz,scale,start,duration,bend){
  // Emphasize the harmonics near each vowel's three resonances.
  const harmonics=new Float32Array(20)
  for(let k=1;k<harmonics.length;k++){
   const [low,mid,high]=vowels[letter]
   const peak=(center,width)=>Math.exp(-.5*((k*hz-center*scale)/width)**2)
   harmonics[k]=.32/k+peak(low,165)+.47*peak(mid,210)+.17*peak(high,280)
  }
  const source=audio.createOscillator(),env=audio.createGain()
  source.setPeriodicWave(audio.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
  source.frequency.setValueAtTime(hz*.85,start)
  source.frequency.exponentialRampToValueAtTime(hz*1.04,start+.024)
  source.frequency.exponentialRampToValueAtTime(hz*bend,start+duration)
  env.gain.setValueAtTime(0,start)
  env.gain.linearRampToValueAtTime(1,start+.012)
  env.gain.linearRampToValueAtTime(.74,start+duration*.62)
  env.gain.linearRampToValueAtTime(0,start+duration)
  source.connect(env).connect(voice)
  source.start(start)
  source.stop(start+duration)
 }
 function speak(bubble,key){
  if(!bubble.isConnected||spokenBubble===key)return
  spokenBubble=key
  if(!prepare())return
  const higher=faceTraits(state.customer,state.look).long
  const pitch=(higher?364:228)*(.95+state.look%11/100)
  const kind=bubble.dataset.speech
  const phrase=replies[kind]??phrases[state.look%phrases.length]+'eua'.slice(0,state.order.length-1)
  const ending=kind==='thanks'?1.28:kind==='short' ? .75 : 1.18
  voice=audio.createGain()
  voice.gain.value=higher?.085:.1
  voice.connect(audio.destination)
  let time=audio.currentTime+.012
  for(let i=0;i<phrase.length;i++){
   const last=i===phrase.length-1
   const duration=(last?.153:.084+(state.look+i*13)%35/1000)*(higher?.95:1.06)
   const hz=pitch*[1,1.19,1.07,.94,1.13,1.02,1.16][i]
   syllable(phrase[i],hz,higher?1.22:1.04,time,duration,last?ending:.89)
   time+=duration+(i===2?.054:.014)
  }
 }
 function sync(bubble){
  // Redrawing the shop replaces the SVG even when the customer hasn't said anything new.
  const key=bubble&&`${state.customer}:${state.look}:${bubble.dataset.speech}:${bubble.textContent}`
  if(key===spokenBubble)return
  stop()
  spokenBubble=null
  if(!bubble)return
  if(bubble.closest('.settle')){
   bubble.addEventListener('animationstart',()=>speak(bubble,key),{once:true})
  }else speak(bubble,key)
 }
 return {sync,stop}
})()
