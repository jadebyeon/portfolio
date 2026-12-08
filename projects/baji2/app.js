const $ = s => document.querySelector(s);
const app = $('#app');
const KEY = 'baji-v1';
const exercises = {
  'Dumbbell bench press': 'Lie on a bench with feet planted. Lower the dumbbells with control, then press upward. Choose a comfortable weight and stop if you feel pain.',
  'Seated cable row': 'Sit tall with a neutral back. Pull the handle toward your lower ribs, then return slowly.',
  'Dumbbell shoulder press': 'Sit or stand tall. Press the dumbbells overhead without arching your back, then lower with control.',
  'Goblet squat': 'Hold a dumbbell close to your chest. Bend your knees and hips, then stand tall. Use a comfortable range of motion.',
  'Romanian deadlift': 'Keep a soft bend in your knees. Move your hips back as you lower the weights, then stand tall.',
  'Standing calf raise': 'Stand with support nearby. Lift your heels, pause, then lower slowly.'
};
const defaults = [
  {id:'upper',name:'Beginner Upper Body',exercises:Object.keys(exercises).slice(0,3)},
  {id:'lower',name:'Beginner Lower Body',exercises:Object.keys(exercises).slice(3)}
];
let data = {routines:[],records:[],draft:null};
let storageWarning = '';
try { const saved = JSON.parse(localStorage.getItem(KEY)); if(saved && Array.isArray(saved.records) && Array.isArray(saved.routines)) data = {...data,...saved}; } catch {storageWarning='Browser storage is unavailable. Keep this tab open to preserve your workout.';}
let screen='home', weekOffset=0, active=data.draft, selectedDate=dateKey(new Date()), savedRecord=null, restUntil=0;
function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function announce(t){$('#announcer').textContent=t;}
function persist(){localStorage.setItem(KEY,JSON.stringify(data));}
function draft(){data.draft=active;try{persist();}catch{storageWarning='Changes are kept in this tab. Browser storage could not be updated.';announce(storageWarning);}}
function allRoutines(){return [...data.routines,...defaults];}
function count(){return active?.exercises.reduce((n,e)=>n+e.sets.filter(s=>s.done).length,0)||0;}
function seconds(){return active ? Math.floor(((active.pausedAt||Date.now())-active.started-active.pausedMs)/1000):0;}
function clock(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function header(){return '<div class="topbar"><a class="wordmark" href="./">baji<span>®</span></a><span class="badge">Make room for you</span></div>';}
function nav(){return `<nav class="bottom-nav" aria-label="Main navigation"><button data-action="home" class="${screen==='home'?'selected':''}"><b aria-hidden="true">⌂</b>Home</button><button data-action="routines" class="${screen==='routines'?'selected':''}"><b aria-hidden="true">☷</b>Routines</button><button data-action="records" class="${screen==='records'?'selected':''}"><b aria-hidden="true">▦</b>Records</button></nav>`;}
function calendar(){const today=new Date();const start=new Date(today);start.setDate(start.getDate()-((start.getDay()+6)%7)+weekOffset*7);const end=new Date(start);end.setDate(end.getDate()+6);return `<div class="week-head"><button data-action="week" data-value="-1" aria-label="Previous week">‹</button><span>${start.toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${end.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span><button data-action="week" data-value="1" aria-label="Next week">›</button></div><div class="week">${Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const key=dateKey(d);const has=data.records.some(r=>r.date===key);return `<button class="day ${key===dateKey(today)?'today':''} ${has?'has-record':''}" data-action="date" data-value="${key}" aria-label="${d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}${has?', workouts recorded':''}" ${key===dateKey(today)?'aria-current="date"':''}><span>${d.toLocaleDateString('en-US',{weekday:'short'}).slice(0,1)}</span><strong>${d.getDate()}</strong><i></i></button>`;}).join('')}</div>`;}
function routineRow(r){return `<div class="routine"><div class="routine-icon" aria-hidden="true">${r.id==='lower'?'↟':'↔'}</div><div class="routine-info"><h3>${esc(r.name)}</h3><p class="meta">${r.exercises.length} exercises · ${r.exercises.length*3} sets</p></div><button class="routine-start" data-action="start" data-value="${esc(r.id)}" aria-label="Start ${esc(r.name)}">Start ↗</button></div>`;}
function render(){
 let html=header();
 if(screen==='home'){
 const recent=data.records[0];const r=recent?{id:'previous',name:recent.name,exercises:recent.exercises.map(e=>e.name)}:defaults[0];
 html+=`<div class="welcome"><div><p class="eyebrow">A LITTLE MOVEMENT GOES A LONG WAY</p><h1>Ready when you are.</h1><p class="muted small">Let's make time for a little stronger.</p></div><div class="mascot" aria-hidden="true"></div></div>${calendar()}${active?'<button class="primary wide" data-action="resume">Continue your workout →</button>':''}<div class="recent"><div class="kicker">${recent?'PICK UP WHERE YOU LEFT OFF':'A GOOD PLACE TO START'}</div><h2>${esc(r.name)}</h2><div class="meta">${r.exercises.length} exercises · ${r.exercises.length*3} sets · At your pace</div><button class="primary wide" data-action="start" data-value="${r.id}">Start workout <span aria-hidden="true">↗</span></button></div><div class="section-head"><h2>${data.routines.length?'My routines':'Beginner routines'}</h2><button class="text-button" data-action="create">＋ Create</button></div>${(data.routines.length?data.routines:defaults).map(routineRow).join('')}<p class="note">A little today is still something.</p>${nav()}`;
 }else if(screen==='routines'){
 html+=`<h1>Your starting points.</h1><p class="muted">Keep familiar workouts close.</p><div class="section-head"><h2>My routines</h2><button class="text-button" data-action="create">＋ Create routine</button></div>${data.routines.length?data.routines.map(r=>routineRow(r)+`<button class="text-button" data-action="edit-routine" data-value="${esc(r.id)}">Edit ${esc(r.name)}</button>`).join(''):'<p class="muted small">Save a routine with the exercises you like.</p>'}<div class="section-head"><h2>Beginner templates</h2></div>${defaults.map(routineRow).join('')}${nav()}`;
 }else if(screen==='active'){
 const total=active.exercises.reduce((n,e)=>n+e.sets.length,0);
 html+=`<div class="session-head"><button class="back" data-action="leave">‹ Home</button><span class="timer" id="elapsed">${clock(seconds())}</span><button class="text-button" data-action="pause">${active.pausedAt?'Resume':'Ⅱ Pause'}</button></div><p class="kicker">YOUR WORKOUT</p><h1>${esc(active.name)}</h1><div class="progress"><div style="width:${count()/total*100}%"></div></div><p class="meta">${count()} of ${total} sets complete</p>${active.pausedAt?'<div class="paused"><h2>Take your time.</h2><p>Your workout is paused. Your entries are safe.</p><button class="primary" data-action="pause">Resume workout</button></div>':active.exercises.map((e,i)=>exerciseHTML(e,i)).join('')}<div class="rest" id="rest" ${restUntil>Date.now()?'':'hidden'}><span>Rest <strong id="rest-time">${clock(Math.max(0,Math.ceil((restUntil-Date.now())/1000)))}</strong></span><button data-action="skip-rest">Skip rest</button></div><div class="sticky-actions"><button class="primary wide" data-action="finish">Finish workout →</button></div>`;
 }else if(screen==='summary'){
 html+=`<button class="back" data-action="resume">‹ Back to workout</button><p class="kicker">WORKOUT REVIEW</p><h1>Look at you go.</h1><p class="muted">Review your completed sets before saving.</p>${stats(active)}${active.exercises.map((e,i)=>exerciseHTML(e,i,true)).join('')}<p class="small muted">Only checked sets are saved. Uncheck a set to leave it out.</p><div id="save-error" role="alert"></div><div class="sticky-actions"><button class="primary wide" data-action="save" ${count()?'':'disabled'}>Save workout</button></div>`;
 }else if(screen==='saved'){
 html+=`<span class="saved-tag">✓ Workout saved</span><h1>You did it today!</h1><p class="muted">${esc(savedRecord.name)}</p>${stats(savedRecord)}${recordDetails(savedRecord)}<p class="note">Saved in this browser on this device.</p><button class="primary wide" data-action="home">Back to Home</button>`;
 }else if(screen==='records'){
 const records=data.records.filter(r=>r.date===selectedDate);
 html+=`<h1>Your movement, recorded.</h1>${calendar()}<h2>${new Date(selectedDate+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</h2>${records.length?records.map(r=>`<section class="recent" style="margin-bottom:16px"><h3>${esc(r.name)}</h3><p class="meta">${new Date(r.started).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} · ${r.duration} min · ${r.exercises.reduce((n,e)=>n+e.sets.length,0)} sets</p>${recordDetails(r)}</section>`).join(''):'<div class="empty"><div class="mascot" aria-hidden="true"></div><h2>A little room to move.</h2><p class="muted">No workouts recorded for this day.<br>Start whenever you’re ready.</p><button class="outline" data-action="home">Find a routine</button></div>'}${nav()}`;
 }
 app.innerHTML=html+(storageWarning?`<p class="error" role="status">${esc(storageWarning)}</p>`:'');
}
function exerciseHTML(e,i,review=false){return `<section class="exercise"><div class="exercise-title"><h3>${esc(e.name)}</h3><button data-action="instructions" data-value="${i}">How to</button></div><div class="set-grid set-labels"><span>Set</span><span>Previous</span><span>Lb</span><span>Reps</span><span>Done</span></div>${e.sets.map((s,j)=>review&&!s.done?'':`<div class="set-grid set-row ${s.done?'completed':''}"><span class="small">${j+1}</span><span class="previous">${s.previous?`${s.previous.weight} × ${s.previous.reps}`:'—'}</span><input type="number" min="0" max="2000" step="0.5" inputmode="decimal" aria-label="${esc(e.name)} set ${j+1} weight in pounds" data-ex="${i}" data-set="${j}" data-field="weight" value="${esc(s.weight)}"><input type="number" min="1" max="999" step="1" inputmode="numeric" aria-label="${esc(e.name)} set ${j+1} repetitions" data-ex="${i}" data-set="${j}" data-field="reps" value="${esc(s.reps)}"><button class="check ${s.done?'done':''}" aria-pressed="${s.done}" aria-label="${s.done?'Unmark':'Complete'} ${esc(e.name)} set ${j+1}" data-action="check" data-value="${i}:${j}">${s.done?'✓':'○'}</button></div>`).join('')}<div id="error-${i}" role="alert"></div></section>`;}
function stats(r){const sets=r.exercises.flatMap(e=>e.sets).filter(s=>s.done);return `<div class="stats"><div><strong>${r.duration??Math.floor(seconds()/60)}</strong><span>minutes</span></div><div><strong>${r.exercises.filter(e=>e.sets.some(s=>s.done)).length}</strong><span>exercises</span></div><div><strong>${sets.length}</strong><span>sets complete</span></div></div>`;}
function recordDetails(r){return r.exercises.map(e=>`<div class="record-row"><h3>${esc(e.name)}</h3><p class="meta">${e.sets.map(s=>`${s.weight} lb × ${s.reps}`).join(' · ')}</p></div>`).join('');}
function showDialog(html){const dialog=$('#dialog');dialog.innerHTML=html;dialog.showModal();}
function start(id){if(active){showDialog('<h2>A workout is in progress.</h2><p>Continue it, or discard it to start a new one.</p><div class="dialog-actions"><button class="outline" data-action="close">Cancel</button><button class="primary" data-action="resume">Continue</button></div><button class="text-button wide" data-action="discard-start" data-value="'+esc(id)+'">Discard and start new</button>');return;}const recent=data.records[0];const r=id==='previous'&&recent?{name:recent.name,exercises:recent.exercises.map(e=>e.name)}:allRoutines().find(r=>r.id===id);if(!r)return;active={name:r.name,started:Date.now(),pausedAt:null,pausedMs:0,exercises:r.exercises.map(name=>{const previous=data.records.flatMap(r=>r.exercises).find(e=>e.name===name);return {name,sets:Array.from({length:3},(_,i)=>({weight:'',reps:'',done:false,previous:previous?.sets[i]?{weight:previous.sets[i].weight,reps:previous.sets[i].reps}:null}))};})};draft();screen='active';render();window.scrollTo(0,0);}
function valid(s){return s.weight!==''&&Number.isFinite(+s.weight)&&+s.weight>=0&&+s.weight<=2000&&s.reps!==''&&Number.isInteger(+s.reps)&&+s.reps>=1&&+s.reps<=999;}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.field){const s=active.exercises[+t.dataset.ex].sets[+t.dataset.set];s[t.dataset.field]=t.value;draft();}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,v=b.dataset.value;
 if(a==='close'){$('#dialog').close();return;}
 if(['home','routines','records'].includes(a)){screen=a;if(a==='records')selectedDate=dateKey(new Date());render();window.scrollTo(0,0);}
 if(a==='week'){weekOffset+=+v;render();}
 if(a==='date'){selectedDate=v;screen='records';render();}
 if(a==='start')start(v);
 if(a==='discard-start'){$('#dialog').close();active=null;start(v);}
 if(a==='resume'){$('#dialog').close();screen='active';render();}
 if(a==='leave'){screen='home';draft();render();}
 if(a==='pause'){if(active.pausedAt){active.pausedMs+=Date.now()-active.pausedAt;active.pausedAt=null;}else{active.pausedAt=Date.now();restUntil=0;}draft();render();announce(active.pausedAt?'Workout paused':'Workout resumed');}
 if(a==='check'){const [i,j]=v.split(':').map(Number),s=active.exercises[i].sets[j];if(!s.done&&!valid(s)){$('#error-'+i).innerHTML='<p class="error">Enter a weight from 0–2,000 lb and whole repetitions from 1–999.</p>';return;}s.done=!s.done;if(s.done&&screen==='active')restUntil=Date.now()+60000;draft();render();announce(s.done?'Set complete. Rest for 60 seconds.':'Set marked incomplete.');}
 if(a==='skip-rest'){restUntil=0;render();}
 if(a==='finish'){if(!count()){showDialog('<h2>No sets completed yet.</h2><p>Complete a set to review and save your workout, or discard this session.</p><div class="dialog-actions"><button class="outline" data-action="close">Keep going</button><button class="primary" data-action="discard">Discard session</button></div>');}else{if(!active.pausedAt)active.pausedAt=Date.now();restUntil=0;draft();screen='summary';render();window.scrollTo(0,0);}}
 if(a==='discard'){active=null;data.draft=null;try{persist();}catch{}$('#dialog').close();screen='home';render();}
 if(a==='save'){
 if(!count()||active.exercises.some(e=>e.sets.some(s=>s.done&&!valid(s)))){$('#save-error').innerHTML='<p class="error">Check your completed sets: weight must be 0–2,000 lb and repetitions must be whole numbers from 1–999.</p>';return;}
 b.disabled=true;b.textContent='Saving…';announce('Saving workout');
 const record={...active,id:String(active.started),date:dateKey(new Date(active.started)),duration:Math.floor(seconds()/60),exercises:active.exercises.map(e=>({...e,sets:e.sets.filter(s=>s.done)})).filter(e=>e.sets.length)};
 const next={...data,records:[record,...data.records.filter(r=>r.id!==record.id)],draft:null};
 try{localStorage.setItem(KEY,JSON.stringify(next));data=next;savedRecord=record;active=null;storageWarning='';screen='saved';render();window.scrollTo(0,0);announce('Workout saved');}catch{$('#save-error').innerHTML='<p class="error">Could not save to this browser. Your entries are still here. Allow browser storage and try again.</p>';b.disabled=false;b.textContent='Retry save';announce('Saving failed. Your entries are preserved.');}
 }
 if(a==='instructions'){const name=active.exercises[+v].name;showDialog(`<h2>${esc(name)}</h2><p>${esc(exercises[name])}</p><button class="primary wide" data-action="close">Got it</button>`);}
 if(a==='create'||a==='edit-routine'){
 const r=data.routines.find(r=>r.id===v);showDialog(`<h2>${r?'Edit':'Create'} a routine</h2><form id="routine-form" data-id="${r?.id||''}"><label for="routine-name">Routine name</label><input id="routine-name" maxlength="60" required value="${esc(r?.name||'')}" placeholder="e.g. My morning workout"><label for="routine-base">Exercises</label><select id="routine-base">${defaults.map(t=>`<option value="${t.id}" ${r?.exercises[0]===t.exercises[0]?'selected':''}>${t.name}</option>`).join('')}</select><p class="small muted">Start with three exercises from a beginner template. Each exercise has three sets.</p><div id="routine-error" role="alert"></div><div class="dialog-actions"><button type="button" class="outline" data-action="close">Cancel</button><button class="primary" type="submit">Save routine</button></div></form>`);
 }
});
document.addEventListener('submit',e=>{if(e.target.id!=='routine-form')return;e.preventDefault();const name=$('#routine-name').value.trim();if(!name)return;const id=e.target.dataset.id||'routine-'+Date.now();const routine={id,name,exercises:[...defaults.find(r=>r.id===$('#routine-base').value).exercises]};const next={...data,routines:[...data.routines.filter(r=>r.id!==id),routine]};try{localStorage.setItem(KEY,JSON.stringify(next));data=next;$('#dialog').close();render();announce('Routine saved');}catch{$('#routine-error').innerHTML='<p class="error">Could not save. Allow browser storage and try again. Your entries are preserved.</p>';}});
setInterval(()=>{if($('#elapsed'))$('#elapsed').textContent=clock(seconds());if($('#rest-time')){const left=Math.max(0,Math.ceil((restUntil-Date.now())/1000));$('#rest-time').textContent=clock(left);if(!left&&restUntil){restUntil=0;$('#rest').hidden=true;announce('Rest complete. Ready for your next set.');}}},1000);
render();
