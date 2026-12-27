// High scores: local personal best in localStorage (key sari-best-1) and the
// community leaderboard read from JSON blocks in GitHub issues on
// pyaochi/Sarisari. Never sends game saves; sharing opens a GitHub issue form.
// Entry points: highScores.remember() (render.js, welcome.js) and
// highScores.show() (High Scores menu). Uses localStorage, fetch, pesos and
// totalCash; ignores practice mode and unfinished sales.
// Only explicitly submitted GitHub issues are public. Never send a game save.
const highScores=(()=>{
 const repo='pyaochi/Sarisari',title='Sari-Sari Store high score'
 const key='sari-best-1'
 // Validates a score record's store name, level and cash (no control or bidi chars).
 const valid=s=>typeof s?.store==='string'&&s.store.trim().length>0&&s.store.length<=22&&
  !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s.store)&&
  Number.isInteger(s.level)&&s.level>=1&&s.level<=milestones.length+1&&
  Number.isFinite(s.cash)&&s.cash>=0&&Number.isSafeInteger(cents(s.cash))&&rounded(s.cash)===s.cash
 // Leaderboard ordering: higher level first, then higher cash.
 const compare=(a,b)=>b.level-a.level||b.cash-a.cash
 let best,loading
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(valid(saved))best=saved
 }catch{} // A damaged best-score record should not block a game save.

 // Saves the current store's best level/cash locally when it beats the previous best.
 function remember(){
  if(practiceKind||!state.storeName||state.pendingSale||acceptedAcashOrder()||payingOut()&&payoutDue()>0)return
  const score={store:state.storeName,level:state.level,cash:totalCash()}
  if(!valid(score)||best&&compare(score,best)>=0)return
  best=score
  localStorage.setItem(key,JSON.stringify(best))
 }
 // Fills a leaderboard row element with a score's store name, cash and level.
 function draw(row,score){
  const name=document.createElement('b'),cash=document.createElement('span'),level=document.createElement('small')
  name.textContent=score.store
  cash.textContent=pesos(score.cash)
  level.textContent=`Level ${score.level}`
  row.replaceChildren(name,cash,level)
  return row
 }
 // Extracts and validates a score JSON block from a matching GitHub issue.
 function parseIssue(issue){
  if(issue.pull_request||issue.title!==title||!issue.user?.id||typeof issue.body!=='string')return
  const match=issue.body.trim().match(/^```json\r?\n([^\r\n]{1,512})\r?\n```$/)
  if(!match)return
  try{
   const score=JSON.parse(match[1])
   if(valid(score))return score
  }catch{} // Unrelated or hand-edited issues can contain invalid JSON.
 }
 // Fetches open score issues from GitHub, keeps each player's best, returns the top ten.
 async function community(signal){
  const players=new Map()
  for(let page=1;;page++){
   const response=await fetch(`https://api.github.com/repos/${repo}/issues?state=open&per_page=100&page=${page}`,{signal,credentials:'omit'})
   if(!response.ok)throw Error(`GitHub ${response.status}`)
   const issues=await response.json()
   for(const issue of issues){
    const score=parseIssue(issue)
    if(!score)continue
    const id=issue.user.id
    if(!players.has(id)||compare(score,players.get(id))<0)players.set(id,score)
   }
   if(issues.length<100)break
  }
  return [...players.values()].sort(compare).slice(0,10)
 }
 // Renders the local best score and asynchronously loads community rankings from GitHub.
 async function show(){
  const local=document.querySelector('#bestScore'),share=document.querySelector('#shareScore')
  const list=document.querySelector('#rankings'),status=document.querySelector('#scoreStatus')
  share.hidden=!best||!!practiceKind
  if(best){
   draw(local,best)
   const body='```json\n'+JSON.stringify(best)+'\n```'
   share.querySelector('a').href=`https://github.com/${repo}/issues/new?${new URLSearchParams({title,body})}`
  }else local.textContent='Start a shop to record your best score.'
  if(loading)return
  const request=new AbortController()
  loading=true
  const timeout=setTimeout(()=>request.abort(),12000)
  status.textContent='Loading community scores…'
  list.replaceChildren()
  try{
   const scores=await community(request.signal)
   status.textContent=scores.length?'':'No public scores yet.'
   for(const score of scores)list.append(draw(document.createElement('li'),score))
  }catch{
   status.textContent='GitHub scores are unavailable. Reopen High Scores to retry.'
  }finally{
   clearTimeout(timeout)
   loading=false
  }
 }
 return {remember,show}
})()
