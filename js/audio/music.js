// Background cafe music: a synthesized Web Audio loop (electric piano, plucked
// bass, brushed percussion) with volume persisted in localStorage under
// sari-cafe-volume. Starts on the first user gesture on #intro and suspends when
// the tab is hidden or volume is zero. DOM controls: #musicVolume, #musicToggle,
// #percent, #quieter, #louder. Self-contained IIFE; no game state access.
// Original café loop: softly voiced electric piano, plucked bass and brushed percussion.
;(()=>{
 const key='sari-cafe-volume'
 const saved=Number(localStorage.getItem(key)??45)
 let volume=Number.isFinite(saved)?Math.min(100,Math.max(0,saved)):45
 let lastVolume=volume||45
 const slider=document.querySelector('#musicVolume'),toggle=document.querySelector('#musicToggle')
 let audio,master,noise,piano,timer,nextBeat,step=0
 const beat=60/76
 // Bass, chord tones, then the melody notes for each half beat (0 = rest).
 const bars=[
  [41,[53,57,60,64],[0,0,72,76,0,74,72,0]],
  [40,[55,60,64,67],[69,0,0,0,67,0,0,0]],
  [38,[53,57,60,64],[65,69,0,72,0,0,69,0]],
  [43,[53,57,59,64],[67,0,0,0,0,0,64,67]],
  [36,[52,55,59,62],[71,0,0,72,0,0,0,0]],
  [45,[55,59,60,64],[0,0,76,0,72,71,69,0]],
  [38,[53,57,60,64],[65,0,0,0,69,0,72,0]],
  [43,[53,55,59,62],[71,0,67,0,0,0,0,0]],
  [41,[53,57,60,64],[0,69,72,76,0,0,79,0]],
  [40,[55,60,64,67],[76,0,0,0,72,0,0,71]],
  [38,[53,57,60,64],[69,0,0,65,0,0,64,0]],
  [43,[53,57,59,64],[62,0,0,0,0,67,69,71]],
  [40,[55,59,62,67],[74,0,0,0,71,0,0,0]],
  [45,[55,59,60,64],[72,0,0,76,0,72,0,0]],
  [38,[53,57,60,64],[69,0,0,0,65,0,64,0]],
  [43,[53,55,59,62],[62,0,0,0,0,0,0,0]]
 ]
 // Schedules one soft piano note with attack and exponential decay.
 function note(midi,time,length,gain){
  const source=audio.createOscillator(),env=audio.createGain()
  source.setPeriodicWave(piano)
  source.frequency.value=440*2**((midi-69)/12)
  env.gain.setValueAtTime(0,time)
  env.gain.linearRampToValueAtTime(gain,time+.025)
  env.gain.exponentialRampToValueAtTime(gain*.35,time+length*.24)
  env.gain.exponentialRampToValueAtTime(.0001,time+length)
  source.connect(env).connect(master)
  source.start(time)
  source.stop(time+length)
 }
 // Schedules a short filtered-noise brush hit for percussion.
 function brush(time,gain){
  const source=audio.createBufferSource(),env=audio.createGain()
  source.buffer=noise
  env.gain.setValueAtTime(gain,time)
  env.gain.exponentialRampToValueAtTime(.0001,time+.16)
  source.connect(env).connect(master)
  source.start(time)
 }
 // Schedules the next loop notes and percussion slightly ahead of the audio clock.
 function schedule(){
  if(audio.state!=='running')return
  if(nextBeat<audio.currentTime)nextBeat=audio.currentTime+.03
  while(nextBeat<audio.currentTime+.22){
   const [bass,chord,melody]=bars[Math.floor(step/8)],i=step%8
   const t=nextBeat+(i%2?beat*.065:0)
   if(i===0||i===4)note(i?bass+7:bass,t,1.55,.21)
   if(i===0||i===3||i===6)chord.forEach((n,j)=>note(n,t+j*.019,i?1.3:2.2,i?.052:.085))
   if(melody[i])note(melody[i],t+.015,1.85,.115)
   if(i%2||i===2||i===6)brush(t,i%2?.012:.028)
   nextBeat+=beat/2
   step=(step+1)%(bars.length*8)
  }
 }
 // Creates the AudioContext graph: master gain, tone filter, echo delay, wave and noise.
 function createPlayer(){
  audio=new AudioContext()
  master=audio.createGain()
  master.gain.value=0
  const tone=audio.createBiquadFilter()
  tone.frequency.value=3200
  master.connect(tone).connect(audio.destination)
  const echo=audio.createDelay(),wet=audio.createGain()
  echo.delayTime.value=beat*.75
  wet.gain.value=.14
  tone.connect(echo).connect(wet).connect(audio.destination)
  piano=audio.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.26,.09,.04,.02]))
  noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.17),audio.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  nextBeat=audio.currentTime+.04
 }
 // Starts/resumes or suspends the music loop to match volume and tab visibility.
 function syncPlayer(){
  if(!volume||document.hidden){
   if(!audio)return
   clearInterval(timer)
   timer=null
   master.gain.setTargetAtTime(0,audio.currentTime,.018)
   audio.suspend()
   return
  }
  if(!window.AudioContext)return
  if(!audio)createPlayer()
  master.gain.setTargetAtTime((volume/100)**1.5,audio.currentTime,.04)
  if(audio.state!=='running')audio.resume().then(schedule)
  if(!timer){
   schedule()
   timer=setInterval(schedule,80)
  }
 }
 // Updates volume slider, percent label and toggle/step button states from volume.
 function refresh(){
  slider.value=volume
  document.querySelector('#percent').textContent=volume+'%'
  toggle.setAttribute('aria-pressed',volume>0)
  toggle.textContent=volume?'On':'Off'
  document.querySelector('#quieter').disabled=volume===0
  document.querySelector('#louder').disabled=volume===100
 }
 // Clamps, stores and applies a new volume, then refreshes controls and audio.
 function setVolume(value){
  volume=Math.max(0,Math.min(100,value))
  if(volume)lastVolume=volume
  localStorage.setItem(key,volume)
  refresh()
  syncPlayer()
 }
 slider.oninput=()=>setVolume(Number(slider.value))
 toggle.onclick=()=>setVolume(volume?0:lastVolume)
 document.querySelector('#quieter').onclick=()=>setVolume(volume-10)
 document.querySelector('#louder').onclick=()=>setVolume(volume+10)
 // Start on a user gesture, including keyboard activation of a menu button.
 document.querySelector('#intro').addEventListener('click',syncPlayer,{once:true,capture:true})
 document.addEventListener('visibilitychange',()=>{if(audio)syncPlayer()})
 refresh()
})()
