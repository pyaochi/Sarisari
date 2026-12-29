// Synthesized customer chatter, spooky encounter sounds (omen drone, scare
// sting, apparition wail and screams), outdoor ambience and the studio intro
// chirp, all through Web Audio with optional bundled MP3 recordings from
// assets/audio/voices. Respects the #registerSound effects toggle. Exposes the
// customerVoice API: sync, stop, omen, omenStop, scare, apparitionVoice,
// outdoors, studioChirp. Loaded before state.js; callers include render.js,
// events.js, neighborhood.js and welcome.js. Reads state, weather, faceTraits.
// Original, wordless shop chatter. The two voices use different pitch and vowel ranges.
const customerVoice=(()=>{
 let audio,voice,spokenBubble,stopRecording,wailTimer
 const effects=document.querySelector('#registerSound')
 const recordings={},omenSet=new Set(),stingSet=new Set()
 const voicesRoot=new URL('../../assets/audio/voices/',document.currentScript.src)
 // Builds the URL of a bundled voice recording relative to voices.js.
 const recordingURL=name=>new URL(`${name}.mp3`,voicesRoot).href
 const vowels={
  a:[820,1340,2680],e:[530,1940,2560],i:[340,2250,3010],
  o:[530,940,2450],u:[380,820,2200]
 }
 const phrases=['aiio','aeiu','oiae','ueao','ieoa']
 const replies={payment:'aao',thanks:'aaiaio',short:'uaoe',return:'eoao',extra:'eiau'}
 // Lazily creates the shared AudioContext, preloads recordings and resumes audio on a gesture.
 function prepare(){
  if(!window.AudioContext||document.hidden||effects.getAttribute('aria-pressed')!=='true')return
  if(!audio){
   audio=new AudioContext()
   // Use the gesture-unlocked context for timed reactions on mobile.
    if(location.protocol!=='file:')for(const name of ['lola-angry','lolo-angry','male-scream','female-scream','apparition-wail','cat-purr','cat-jump']){
    fetch(recordingURL(name)).then(response=>response.arrayBuffer())
     .then(bytes=>audio.decodeAudioData(bytes))
     .then(buffer=>{recordings[name]=buffer}).catch(()=>{})
   }
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  return audio
 }
 // Unlock effects on a gesture, even if the café music is switched off.
 for(const button of document.querySelectorAll('.startGame'))button.addEventListener('click',prepare)
 document.querySelector('#shop')?.addEventListener('pointerdown',prepare,{once:true})
 // Run after the button updates aria-pressed, while the tap is still active.
 document.addEventListener('click',event=>{
  if(effects.contains(event.target)&&prepare()&&document.querySelector('.apparition'))wail()
 })
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&document.querySelector('.apparition'))wail()
 })
 // Stops any current chatter or recording and fades out the active voice gain.
 function stopVoice(){
  clearTimeout(wailTimer)
  wailTimer=null
  stopRecording?.()
  stopRecording=null
  if(!voice)return
  voice.gain.setTargetAtTime(0,audio.currentTime,.006)
  voice=null
 }
 // Stops and clears all tracked audio sources in a set.
 function stopSet(set){for(const source of set){try{source.stop()}catch{}}set.clear()}
 // Stops the omen drone sources (kept separate so omens can be cut early).
 function stopOmen(){stopSet(omenSet)}
 // Stops all voices, omen/sting sources and outdoor ambience.
 function stop(){stopVoice();stopSet(omenSet);stopSet(stingSet);stopEncounter();stopOutdoors()}
 // Schedule against audio time while a gesture-unlocked context is starting.
 // Never queue delayed hits in a browser still waiting for its first gesture.
 function encounterReady(){
  return prepare()&&(audio.state==='running'||navigator.userActivation?.hasBeenActive)
 }
 const whistles=new Set()
 let whistleBuffer
 const catSounds=new Set()
 let catClip,jumpTimer
 function stopCat(){
  stopSet(catSounds)
  catClip?.pause()
  catClip=null
 }
 function stopEncounter(){
  clearTimeout(jumpTimer)
  stopRumble();stopSet(whistles);stopCat()
 }
 // Keep the cat independent of customer speech, including on file: pages.
 function catRecording(name){
  if(!encounterReady())return
  stopCat()
  if(!recordings[name]){
   catClip=new Audio(recordingURL(name))
   catClip.play().catch(()=>{})
   return
  }
  const source=audio.createBufferSource()
  source.buffer=recordings[name]
  source.connect(audio.destination)
  hold(catSounds,source)
  source.start()
 }
 function purr(){catRecording('cat-purr')}
 // Cue the recording only when an animated cat actually leaves the sill,
 // hops back or rises above it. Repainting the shop must not replay it.
 const jumpDelays={catApproach:1930,catchPest:270,returnToSill:1250}
 document.querySelector('#shop').addEventListener('animationstart',event=>{
  const delay=jumpDelays[event.animationName]
  if(!delay)return
  const pose=event.target
  clearTimeout(jumpTimer)
  jumpTimer=setTimeout(()=>{
   if(!pose.isConnected||!clockRunning()||getComputedStyle(pose).visibility==='hidden')return
   if(event.animationName==='catApproach'&&(roomOpen||!pose.classList.contains('catArrival')))return
   if(event.animationName==='catchPest'&&pose.closest('.returning'))return
   catRecording('cat-jump')
  },Math.max(0,delay-event.elapsedTime*1000))
 })
 // A continuous pitch glide through a nasal onset, open vowel and soft "ow".
 // The catch uses the same voice with a shorter, higher inflection.
 function meow(caught=false){
  if(!encounterReady())return
  stopCat()
  const start=audio.currentTime+.015,duration=caught?.36:.72
  const source=audio.createOscillator(),volume=audio.createGain()
  source.type='sawtooth'
  const contour=(param,values)=>{
   const times=[0,.13,.32,.53,.82,1]
   param.setValueAtTime(values[0],start)
   for(let i=1;i<times.length;i++)param.linearRampToValueAtTime(values[i],start+duration*times[i])
  }
  contour(source.frequency,caught?[510,640,810,750,610,660]:[390,475,665,614,445,345])
  contour(volume.gain,[0,.063,.13,.105,.06,0])
  for(const frequencies of [[460,560,850,1050,610,410],[1350,2220,2540,1830,1040,760]]){
   const filter=audio.createBiquadFilter()
   filter.type='bandpass'
   filter.Q.value=3
   contour(filter.frequency,frequencies)
   source.connect(filter).connect(volume)
  }
  volume.connect(audio.destination)
  hold(catSounds,source)
  source.start(start)
  source.stop(start+duration)
 }
 function whistle(){
  if(!encounterReady())return
  if(!whistleBuffer){
   // Two close resonances and a fluttering air stream give the whistle its trill.
   const rate=22050
   whistleBuffer=audio.createBuffer(1,Math.ceil(rate*.48),rate)
   const samples=whistleBuffer.getChannelData(0)
   let phase=0
   for(let i=0;i<samples.length;i++){
    const t=i/rate,edge=Math.min(1,t/.024,(.48-t)/.075)
    const flutter=Math.sin(2*Math.PI*27*t)
    phase+=2*Math.PI*(2570+175*edge+42*flutter)/rate
    samples[i]=edge*(.055+.016*flutter)*(Math.sin(phase)+.42*Math.sin(phase*1.055)+.14*Math.sin(phase*2))
   }
  }
  const start=audio.currentTime+.32
  for(const delay of [0,.32]){
   const source=audio.createBufferSource()
   source.buffer=whistleBuffer
   source.playbackRate.value=delay?1:1.045
   const volume=audio.createGain()
   if(!delay){
    volume.gain.setValueAtTime(.87,start+.17)
    volume.gain.linearRampToValueAtTime(0,start+.22)
   }
   source.connect(volume).connect(audio.destination)
   hold(whistles,source)
   source.start(start+delay)
   if(!delay)source.stop(start+.22)
  }
 }
 // Cache one glove swish, slap and descending thump. Vary the playback
 // speed and spacing for each combination without consuming gameplay RNG.
 const punches=new Set()
 let punchBuffer
 function stopRumble(){stopSet(punches)}
 function rumble(beat){
  if(!encounterReady())return
  if(!punchBuffer){
   const rate=22050
   punchBuffer=audio.createBuffer(1,Math.ceil(rate*.27),rate)
   const samples=punchBuffer.getChannelData(0)
   let seed=137,noise=0
   for(let i=0;i<samples.length;i++){
    seed=(seed*16807)%2147483647
    const t=i/rate-.075
    noise=.65*noise+.35*(seed/1073741824-1)
    if(t<0)samples[i]=.13*noise*Math.sin(Math.PI*i/(rate*.075))
    else{
     const phase=2*Math.PI*(68*t+3.5*(1-Math.exp(-58*t)))
     samples[i]=.29*Math.sin(phase)*Math.exp(-24*t)+.42*noise*Math.exp(-68*t)
    }
   }
  }
  const start=audio.currentTime+.01
  const combo=[[0,.31],[.09],[0,.22,.59],[.16,.53],[.05]][beat%5]
  for(const [i,delay] of combo.entries()){
   const hit=audio.createBufferSource()
   hit.buffer=punchBuffer
   hit.playbackRate.value=.91+((beat*3+i*5)%9)*.047
   hit.connect(audio.destination)
   hold(punches,hit)
   hit.start(start+delay)
  }
 }
 // Plays a preloaded recording, falling back to a direct Audio element when needed.
 function playRecording(name,volume=1){
  stopRecording?.()
  const buffer=recordings[name]
  if(!buffer){
   // Local file pages cannot fetch MP3 bytes, but can play the file directly.
   const clip=new Audio(recordingURL(name))
   clip.volume=volume
   stopRecording=()=>clip.pause()
   clip.play().catch(()=>{})
   return
  }
  const source=audio.createBufferSource(),gain=audio.createGain()
  source.buffer=buffer
  gain.gain.value=volume
  source.connect(gain).connect(audio.destination)
  source.start()
  stopRecording=()=>source.stop()
 }
 // Plays the apparition wail and reschedules itself while an unbanished apparition remains.
 function wail(){
  clearTimeout(wailTimer)
  if(!document.querySelector('.apparition:not(.banished)')||!prepare())return
  playRecording('apparition-wail')
  wailTimer=setTimeout(wail,11000+Math.random()*8000)
 }
 // Plays the male or female scream recording matching the current customer.
 function scream(){
  playRecording(faceTraits(state.customer,state.look).long?'female-scream':'male-scream')
 }
 // Starts the apparition wail; if a customer is fleeing, plays their scream first.
 function apparitionVoice(fleeing){
  if(!prepare())return
  if(!fleeing)return wail()
  // Match the voice already used for this customer's chatter, including Lola and Lolo.
  scream()
  // Leave the customer scream clear before the lower voice comes in.
  wailTimer=setTimeout(wail,1300)
 }
 // Tracks an active source in a set and removes it when it ends.
 function hold(set,source){
  set.add(source)
  source.onended=()=>set.delete(source)
 }
 // Schedules a shaped oscillator tone on a bus and tracks it in the given source set.
 // Optional glide bends the frequency exponentially from hz to glide.
 function eerieTone(set,type,hz,glide,start,end,peak,bus,attack=.1,release=.5){
  const osc=audio.createOscillator(),env=audio.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(hz,start)
  if(glide)osc.frequency.exponentialRampToValueAtTime(glide,end)
  const top=Math.max(.0002,peak),held=Math.max(start+attack,end-release)
  env.gain.setValueAtTime(.0001,start)
  env.gain.exponentialRampToValueAtTime(top,start+attack)
  env.gain.setValueAtTime(top,held)
  env.gain.exponentialRampToValueAtTime(.0001,end)
  osc.connect(env).connect(bus)
  hold(set,osc)
  osc.start(start);osc.stop(end+.04)
 }
 // A low, dissonant drone builds before the visitor arrives.
 // Plays a low dissonant drone building before the apparition arrives.
 function omen(){
  if(!prepare())return
  stopEerie()
  const t=audio.currentTime+.02,end=t+5.8
  const bus=audio.createGain();bus.gain.value=.9;bus.connect(audio.destination)
  const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=210;low.Q.value=3;low.connect(bus)
  eerieTone(omenSet,'sawtooth',43,43,t,end,.26,low,.9,2.1)
  eerieTone(omenSet,'sawtooth',45.7,45.7,t,end,.2,low,1.2,2.1)
  eerieTone(omenSet,'sine',294,352,t+.25,t+5.4,.036,bus,2.2,1.5)
  eerieTone(omenSet,'triangle',311,371,t+.45,t+5.2,.024,bus,2,1.6)
  eerieTone(omenSet,'sine',62,31,t,t+.85,.38,bus,.025,.4)
  const lfo=audio.createOscillator(),depth=audio.createGain()
  lfo.frequency.value=6.3;depth.gain.value=55
  lfo.connect(depth).connect(low.frequency)
  hold(omenSet,lfo);lfo.start(t);lfo.stop(end+.04)
 }
 // Stops all omen and scare-sting sources.
 function stopEerie(){stopSet(omenSet);stopSet(stingSet)}
 // A short low sting lands as the apparition reaches the counter.
 // Plays the low sting when the apparition reaches the counter.
 function scare(){
  if(!prepare())return
  stopEerie()
  const t=audio.currentTime+.015
  const bus=audio.createGain();bus.gain.value=.78;bus.connect(audio.destination)
  const low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=780;low.Q.value=2;low.connect(bus)
  eerieTone(stingSet,'sine',74,27,t,t+1.05,.62,bus,.02,.55)
  eerieTone(stingSet,'sawtooth',138,131,t,t+1.25,.22,low,.06,.75)
  eerieTone(stingSet,'sawtooth',146.5,141,t,t+1.15,.16,low,.08,.7)
  eerieTone(stingSet,'triangle',740,1180,t+.03,t+.58,.075,bus,.05,.32)
  eerieTone(stingSet,'sine',1180,560,t+.28,t+1.3,.05,bus,.12,.7)
 }
 // Schedules one formant-shaped vowel syllable for chatter at the given time.
 function syllable(letter,hz,scale,start,duration,bend,output=voice){
  // Emphasize the harmonics near each vowel's three resonances.
  const harmonics=new Float32Array(20)
  for(let k=1;k<harmonics.length;k++){
   const [low,mid,high]=vowels[letter]
   // Computes one harmonic amplitude peaked near the vowel's resonance frequencies.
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
  source.connect(env).connect(output)
  source.start(start)
  source.stop(start+duration)
 }
 // Keep outdoor sounds below the counter voices and independent of the music.
 let air,airBuffer,airFilter,nextNature=0,nextGroup=0
 const outdoorSources=new Set()
 // Stops outdoor ambience sources and drops the cached air noise chain.
 function stopOutdoors(){
  stopSet(outdoorSources)
  air?.disconnect()
  air=null
  nextNature=nextGroup=0
 }
 // Maintains outdoor air/breeze noise and schedules distant chirps and activity sounds.
 // Activity is quiet, sweep, drinks, chat or play; danger mutes the ambience.
 function outdoors(now,period,activity,danger,door){
  if(!audio||audio.state!=='running'||document.hidden||effects.getAttribute('aria-pressed')!=='true')return
  const dark=['evening','night','late'].includes(period)
  const t=audio.currentTime
  if(!air){
   air=audio.createGain()
   air.gain.value=0
   air.connect(audio.destination)
   if(!airBuffer){
    airBuffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
    const noise=airBuffer.getChannelData(0)
    for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1
   }
   const breeze=audio.createBufferSource(),filter=audio.createBiquadFilter()
    filter.type='lowpass'
    airFilter=filter
   filter.frequency.value=650
   breeze.buffer=airBuffer
   breeze.loop=true
   breeze.connect(filter).connect(air)
   hold(outdoorSources,breeze)
   breeze.start()
  }
  const storm=weather()==='Bagyo',windy=weather()==='Cold Winds'
  airFilter.frequency.setTargetAtTime(storm?2300:wetDay()?3400:windy?470:650,t,.45)
  const volume=storm?.115+.035*Math.sin(t*2):wetDay()?.064:windy?.09+.04*Math.sin(t):dark?.028:.042
  air.gain.setTargetAtTime(danger?0:volume*(1-door*.7),t,.25)
  if(danger||wetDay())return
  // Schedules one short sine chirp on the shared outdoor air bus.
  const chirp=(start,from,to,len,volume)=>eerieTone(outdoorSources,'sine',from,to,start,start+len,volume,air,.007,len*.65)
  if(now>=nextNature){
   nextNature=now+(dark?2+pick(4):5+pick(8))
   const pitch=dark?3870+pick(520):1780+pick(930)
   const count=dark?5:2+pick(3)
   for(let j=0;j<count;j++){
    if(dark)chirp(t+j*.102,pitch,pitch*1.025,.067,.085)
    else chirp(t+j*.21,pitch*(j%2?1.21:.93),pitch*(j%2?.93:1.42),.14,.115)
   }
  }
  if(activity==='quiet'||now<nextGroup)return
  if(activity==='sweep'){
   nextGroup=now+3
   for(const start of [t,t+1.55]){
    const brush=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain()
    brush.buffer=airBuffer
    filter.type='bandpass'
    filter.frequency.setValueAtTime(2400,start)
    filter.frequency.exponentialRampToValueAtTime(820,start+.55)
    volume.gain.setValueAtTime(0,start)
    volume.gain.linearRampToValueAtTime(.62,start+.18)
    volume.gain.linearRampToValueAtTime(0,start+.59)
    brush.connect(filter).connect(volume).connect(air)
    hold(outdoorSources,brush)
    brush.start(start,Math.random(),.6)
   }
   return
  }
  nextGroup=now+5+pick(6)
  if(activity==='drinks'){
   for(const freq of [1130,1690,3040])chirp(t,freq,freq,.24,.15)
  }
  const distant=audio.createGain()
  distant.gain.value=.42
  distant.connect(air)
  const kids=activity==='play',pitch=kids?410:activity==='chat'?235:124
  const phrase=kids?'aia':'aeou'
  for(let j=0;j<phrase.length;j++){
   syllable(phrase[j],pitch*(.95+Math.random()*.32),kids?1.25:1,t+.3+j*.15,.13,kids?1.3:.89,distant)
   syllable(phrase[j],pitch*(.8+Math.random()*.28),1,t+1.03+j*.14,.11,.8,distant)
  }
  if(kids)chirp(t+.16,175,65,.145,.65)
 }
 // Speaks chatter for a bubble, or triggers scream/wail for apparitions, once per key.
 function speak(bubble,key){
  if(!bubble.isConnected||spokenBubble===key)return
  spokenBubble=key
  if(!prepare())return
  const kind=bubble.dataset.speech
  // Only the holdaper frightens the customer at the counter; his scream is the warning.
  if(kind==='holdaper'){
   if(bubble.closest('#customerScene').querySelector('.startled'))scream()
   return
  }
  // A robber speaks with his own voice, like any suki asking for an item.
  const who=kind==='robber'&&state.threat?state.threat:state
  const {long:higher,elder}=faceTraits(who.customer,who.look)
  const eerie=kind==='haunt'
  // Apparitions draw out a low, hollow whisper instead of a customer's chatter.
  const pitch=eerie?92+who.look%19:(higher?364:228)*(.95+who.look%11/100)
  if(elder&&(kind==='walkout'||kind==='short'))return playRecording(elder+'-angry',.8)
  const fleeing=eerie&&bubble.closest('#customerScene')?.querySelector('.startled')
  if(eerie)apparitionVoice(fleeing)
  const phrase=eerie?(bubble.getAttribute('aria-label')||'').length>25?'ouuoaaoiuua':'ouoaauoauua':
   replies[kind]??phrases[who.look%phrases.length]+'eua'.slice(0,state.order.length-1)
  const ending=eerie?.7:kind==='thanks'?1.28:kind==='short' ? .75 : 1.18
  voice=audio.createGain()
  voice.gain.value=eerie?.055:higher?.085:.1
  voice.connect(audio.destination)
  // The apparition speaks when its bubble replaces the customer's shout.
  let time=audio.currentTime+(fleeing?1.18:.012)
  for(let i=0;i<phrase.length;i++){
   const last=i===phrase.length-1
   const duration=(eerie?(last?.32:.15+(i%3)*.03):(last?.153:.084+(who.look+i*13)%35/1000))*(higher?.95:1.06)
   const hz=pitch*(eerie?[1,1.04,.96,.9,1.02,1.08,.93,1.01,1.05,.95,1.02,1.1,1][i]:[1,1.19,1.07,.94,1.13,1.02,1.16][i])
   syllable(phrase[i],hz,eerie?1.38:higher?1.22:1.04,time,duration,last?ending:.89)
   time+=duration+(eerie?i===2?.09:.045:i===2?.054:.014)
  }
 }
 // Detects speech bubbles after render and starts or stops chatter or the apparition wail.
 function sync(bubble){
  // Redrawing the shop replaces the SVG even when the customer hasn't said anything new.
  const who=state.threat?.kind==='robber'&&bubble?.dataset.speech==='robber'?state.threat:state
  const key=bubble&&`${who.customer}:${who.look}:${bubble.dataset.speech}:${bubble.textContent}`
  if(key===spokenBubble){
   // Continuing a saved encounter resumes the wail without repeating the scream.
   if(bubble?.dataset.speech==='haunt'&&!wailTimer)wail()
   return
  }
  stopVoice()
  spokenBubble=null
  if(!bubble)return
  if(bubble.closest('.settle')){
   bubble.addEventListener('animationstart',()=>speak(bubble,key),{once:true})
  }else speak(bubble,key)
 }
 // Plays the studio intro button-pop jingle once audio unlocks; returns a cleanup function.
 function studioChirp(studio){
  if(!studio.isConnected||!prepare())return
  const cues=new Set()
  let played=false
  // Plays the one-shot chirp sequence when audio is running and the studio is visible.
  function play(){
   if(played||!studio.isConnected||document.hidden||audio.state!=='running')return
   played=true
   const t=audio.currentTime+.025
   // Rounded button pops, then a tiny upward squeak with a sparkling tail.
   // Schedules one pop or sparkle tone for the studio chirp.
   const pop=(delay,from,to,length,volume)=>eerieTone(cues,'sine',from,to,t+delay,t+delay+length,volume,audio.destination,.008,length*.85)
   pop(0,320,760,.15,.16)
   pop(.18,440,1080,.16,.14)
   pop(.47,620,1370,.19,.12)
   pop(.62,1380,1090,.32,.08)
   pop(.63,2770,2180,.23,.023)
   pop(.83,1800,1840,.36,.04)
  }
  // Attempts to start the chirp on any user gesture or audio state change.
  function unlock(){
   if(!played&&prepare())play()
  }
  audio.addEventListener('statechange',play)
  const gestures=['pointerdown','click','keydown']
  for(const type of gestures)document.addEventListener(type,unlock)
  play()
  return ()=>{
   audio.removeEventListener('statechange',play)
   for(const type of gestures)document.removeEventListener(type,unlock)
   stopSet(cues)
  }
 }
 return {sync,stop,meow,purr,rumble,stopRumble,whistle,stopEncounter,omen,omenStop:stopOmen,scare,apparitionVoice,outdoors,studioChirp}
})()
