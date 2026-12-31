const KEY='clinic:v2',$=s=>document.querySelector(s),main=$('#main');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let db,ui={date:iso(),phone:'',slot:'',dept:'',doc:'D1',resched:null,walkIn:false,auth:false};
const load=()=>{try{db=JSON.parse(localStorage.getItem(KEY))}catch{db=null}if(!db){db=seed();save()}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch{say('Could not save. Browser storage is blocked or full.')}};
const say=t=>{$('#toast').textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$('#toast').textContent='',6000)};
const doc=id=>db.doctors.find(d=>d.id===id);
const appt=id=>db.appointments.find(a=>a.id===id);
const opts=(list,sel)=>list.map(([v,l])=>`<option value="${v}"${v===sel?' selected':''}>${esc(l)}</option>`).join('');
const docOpts=()=>opts(db.doctors.map(d=>[d.id,d.name]),ui.doc);
const field=(label,name,attr='',val='')=>`<label>${label}<input name="${name}" value="${esc(val)}" ${attr}></label>`;
const avatar=d=>`<span class="avatar" style="background:${d.colour}" aria-hidden="true">${d.name.split(' ').slice(1).map(w=>w[0]).join('')}</span>`;
const go=h=>location.hash===h?render():location.hash=h;

function home(){
  const list=db.doctors.filter(d=>!ui.dept||d.deptId===ui.dept);
  return `<h1>Who would you like to see?</h1><div class="chips">${[['','All'],...Object.entries(DEPTS)].map(([k,v])=>`<button data-act="dept" data-id="${k}" aria-pressed="${ui.dept===k}">${v}</button>`).join('')}</div>
  <div class="grid">${list.map(d=>{const n=slotsFor(d,iso(),db).filter(s=>s.status==='available').length;return `<article class="card">${avatar(d)}<div><h2>${d.name}</h2><p>${DEPTS[d.deptId]}. ${d.qualification}, ${d.experience} years<br>${d.languages.join(', ')}<br>Fee ₹${d.fee/100}</p><p class="${n?'ok':'muted'}">${n?n+' slots left today':'No slots left today'}</p><button class="primary" data-act="open" data-id="${d.id}">See times</button></div></article>`}).join('')}</div>`;
}
function booking(){
  const d=doc(ui.doc),slots=slotsFor(d,ui.date,db,{walkIn:ui.walkIn,ignore:ui.resched}),old=appt(ui.resched);
  const hours=Object.entries(d.hours).map(([k,w])=>`<li><b>${k}</b> ${w.map(x=>x.join('–')).join(', ')}</li>`).join('');
  return `<h1>${old?'Reschedule with':ui.walkIn?'Walk-in for':'Book with'} ${d.name}</h1><p>${DEPTS[d.deptId]}. ₹${d.fee/100}, ${d.slotMinutes||db.settings.slotMinutes} minutes</p><ul class="hours">${hours}</ul>
  <label>Date<input type="date" data-set="date" min="${iso()}" value="${ui.date}"></label>
  <div class="slots">${slots.map(s=>`<button data-act="slot" data-id="${s.start}" ${s.status!=='available'?'disabled':''} aria-pressed="${ui.slot===s.start}">${s.start}<small>${s.status}</small></button>`).join('')||'<p>No consulting on this date. Try another day.</p>'}</div>
  ${old?'<button class="primary" data-act="move">Move appointment</button>':`<form id="book"><h2>Patient details</h2>${field('Full name','name','required maxlength="70"')}${field('Age','age','type="number" min="0" max="120" required')}
  <label>Gender<select name="gender" required><option value="">Choose</option><option>Female</option><option>Male</option><option>Other</option></select></label>
  ${field('10-digit phone','phone','required pattern="[0-9]{10}" inputmode="numeric"')}${field('Email (optional)','email','type="email"')}
  <label>Reason for visit (10+ characters)<textarea name="reason" required minlength="10" maxlength="200"></textarea></label><label class="check"><input type="checkbox" name="existing"> I have visited before</label>
  <p class="muted">This is a booking tool, not medical advice. Details stay in this browser only. Do not enter real medical data.</p><button class="primary">Confirm booking</button></form>`}`;
}
const canChange=a=>new Date(`${a.date}T${a.start}`)-Date.now()>=db.settings.cancelWindowHours*36e5;
function row(a,buttons=''){return `<li class="row"><strong class="token">${a.token}</strong><div><b>${esc(a.patient.name)}</b><br>${a.date}, ${a.start} with ${doc(a.doctorId).name}<br><span class="muted">${a.status}${a.channel==='walk-in'?', walk-in':''}${a.arrivedAt?', arrived '+new Date(a.arrivedAt).toLocaleTimeString([],{timeStyle:'short'}):''}</span></div><div>${buttons}</div></li>`}
const btn=(act,id,text)=>`<button data-act="${act}" data-id="${id}">${text}</button>`;
function mine(){
  const list=db.appointments.filter(a=>a.patient.phone===ui.phone).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const up=a=>a.status==='booked'&&a.date>=iso();
  const part=(t,l)=>`<h2>${t}</h2><ul>${l.map(a=>row(a,btn('slip',a.id,'Slip')+(up(a)?btn('resched',a.id,'Reschedule')+btn('cancel',a.id,'Cancel'):''))).join('')||'<li>Nothing here.</li>'}</ul>`;
  return `<h1>My appointments</h1><label>Your phone number<input data-set="phone" inputmode="numeric" value="${esc(ui.phone)}"></label><p class="muted">Changes close ${db.settings.cancelWindowHours} hours before the appointment.</p>${part('Upcoming',list.filter(up))}${part('Past and cancelled',list.filter(a=>!up(a)))}`;
}
function slip(id){const a=appt(id);if(!a)return home();const d=doc(a.doctorId),p=a.patient;
  return `<section class="slip"><h1>${esc(db.settings.clinicName)}</h1><p class="big">${a.token} <small>${session(a.start)} session</small></p><p><b>${esc(p.name)}</b>, ${p.age}, ${p.gender}, ${p.phone}</p><p>${d.name}, ${DEPTS[d.deptId]}<br>${a.date}, ${a.start}–${a.end}. Fee ₹${d.fee/100}<br>Status: ${a.status}</p><p>Please arrive 10 minutes early and bring this slip. This is not a prescription or medical advice.</p></section><button class="primary" onclick="print()">Print slip</button>`}
const NEXT={booked:['arrived','no-show'],arrived:['in-consult'],'in-consult':['completed']};
const dayList=f=>db.appointments.filter(a=>a.date===ui.date&&f(a)).sort((a,b)=>a.start.localeCompare(b.start));
const datePick=()=>`<label>Date<input type="date" data-set="date" value="${ui.date}"></label>`;
function reception(){
  if(!ui.auth)return `<h1>Reception</h1><form id="login">${field('PIN (demo: 1234)','pin','type="password" required')}<p class="muted">Mock login. It is not real security.</p><button class="primary">Sign in</button></form>`;
  const l=dayList(()=>true),count=s=>l.filter(a=>a.status===s).length;
  return `<h1>Queue</h1>${datePick()}<p>${['booked','arrived','in-consult','completed','no-show','cancelled'].map(s=>`${s}: <b>${count(s)}</b>`).join(' &nbsp; ')}</p>
  <label>Doctor<select data-set="doc">${docOpts()}</select></label>${btn('walk','',"Add walk-in")}
  <ul>${l.filter(a=>a.doctorId===ui.doc).map(a=>row(a,(ui.date===iso()?(NEXT[a.status]||[]).map(s=>btn('status',a.id+'|'+s,s==='arrived'?'Check in':'Mark '+s)).join(''):'')+btn('slip',a.id,'Slip'))).join('')||'<li>No appointments for this doctor.</li>'}</ul>
  <form id="block"><h2>Block time</h2><label>Who<select name="who"><option value="one">Selected doctor</option><option value="all">Whole clinic</option></select></label>${field('From','from','type="time" required')}${field('To (00:00–23:59 for leave or holiday)','to','type="time" required')}${field('Reason','why','required')}<button class="primary">Block</button></form>
  <ul>${db.blocks.filter(b=>b.date===ui.date).map(b=>`<li>${b.from}–${b.to}, ${b.doctorId==='all'?'clinic':doc(b.doctorId).name}: ${esc(b.why)} ${btn('unblock',b.id,'Remove')}</li>`).join('')}</ul>`;
}
function doctorView(){
  if(!ui.auth)return reception();
  const l=dayList(a=>a.doctorId===ui.doc&&a.status!=='cancelled'),t=l.filter(a=>a.doneAt&&a.startedAt).map(a=>(a.doneAt-a.startedAt)/6e4);
  return `<h1>Doctor’s day</h1>${datePick()}<label>Doctor<select data-set="doc">${docOpts()}</select></label><p>Patients: <b>${l.length}</b>. Completed: <b>${l.filter(a=>a.status==='completed').length}</b>. No-shows: <b>${l.filter(a=>a.status==='no-show').length}</b>.<br>${t.length?`Consultation minutes: average ${(t.reduce((x,y)=>x+y)/t.length).toFixed(1)}, longest ${Math.max(...t).toFixed(1)}`:'No timed consultations yet.'}</p><ul>${l.map(a=>row(a)).join('')}</ul>`;
}
function settings(){
  if(!ui.auth)return reception();const s=db.settings;
  return `<h1>Settings</h1><form id="settings">${field('Clinic name','clinicName','required',s.clinicName)}${field('Opens','open','type="time" required',s.open)}${field('Closes','close','type="time" required',s.close)}${field('Slot minutes','slotMinutes','type="number" min="5" max="60" required',s.slotMinutes)}${field('Buffer minutes','bufferMinutes','type="number" min="0" max="30" required',s.bufferMinutes)}${field('Cancellation window (hours)','cancelWindowHours','type="number" min="0" max="48" required',s.cancelWindowHours)}<button class="primary">Save settings</button></form>`;
}
function render(){
  const [page,id]=location.hash.slice(1).split('/');
  main.innerHTML=page==='slip'?slip(id):({book:booking,mine,reception,doctor:doctorView,settings}[page]||home)();
}
// Lock so two tabs cannot take one slot: reload, check, then save.
const locked=fn=>{const run=()=>{load();fn()};navigator.locks?navigator.locks.request(KEY,run):run()};
function free(){
  const d=doc(ui.doc),s=slotsFor(d,ui.date,db,{walkIn:ui.walkIn,ignore:ui.resched}).find(s=>s.start===ui.slot);
  if(!s){say('Choose a time first.');return}
  if(s.status!=='available'){say(s.status==='booked'?'That slot was just booked. Please choose another.':'That slot is no longer available.');ui.slot='';render();return}
  return {d,s};
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const {act,id}=b.dataset,a=appt(id);
  if(act==='dept'){ui.dept=id;render()}
  if(act==='open'){Object.assign(ui,{doc:id,date:iso(),slot:'',resched:null,walkIn:false});go('#book')}
  if(act==='walk'){Object.assign(ui,{date:iso(),slot:'',resched:null,walkIn:true});go('#book')}
  if(act==='slot'){ui.slot=id;document.querySelectorAll('.slots button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  if(act==='slip')go('#slip/'+id);
  if(act==='resched'||act==='cancel'){
    if(!canChange(a))return say(`Changes close ${db.settings.cancelWindowHours} hours before. Please call reception.`);
    if(act==='resched'){Object.assign(ui,{doc:a.doctorId,date:a.date,slot:'',resched:id,walkIn:false});return go('#book')}
    const why=prompt('Reason for cancelling');if(why?.trim())locked(()=>{Object.assign(appt(id),{status:'cancelled',notes:why.trim()});save();render()});
  }
  if(act==='move')locked(()=>{const f=free(),x=appt(ui.resched);if(!f||!x)return;if(!canChange(x))return say('The change window has closed.');
    const token=nextToken(f.d,ui.date,f.s.start,db.appointments.filter(y=>y!==x));Object.assign(x,{date:ui.date,start:f.s.start,end:f.s.end,token});ui.resched=null;save();go('#slip/'+x.id)});
  if(act==='status')locked(()=>{const [i,s]=id.split('|'),x=appt(i);if(!NEXT[x.status]?.includes(s))return render();x.status=s;
    const k={arrived:'arrivedAt','in-consult':'startedAt',completed:'doneAt'}[s];if(k)x[k]=Date.now();save();render()});
  if(act==='unblock')locked(()=>{db.blocks=db.blocks.filter(x=>x.id!==id);save();render()});
});
document.addEventListener('change',e=>{const k=e.target.dataset.set;if(!k||!e.target.value&&k==='date')return;ui[k]=e.target.value.trim();ui.slot='';render()});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),id=e.target.id;
  if(id==='login'){if(f.pin!=='1234')return say('Wrong PIN.');ui.auth=true;render()}
  if(id==='block'){if(f.from>=f.to)return say('“To” must be after “From”.');locked(()=>{db.blocks.push({id:'B'+Date.now(),doctorId:f.who==='all'?'all':ui.doc,date:ui.date,from:f.from,to:f.to,why:f.why});save();render();
    say('Blocked. Existing bookings in this period are kept, so please contact those patients.')})}
  if(id==='settings'){if(f.open>=f.close)return say('Closing time must be after opening time.');for(const k of ['slotMinutes','bufferMinutes','cancelWindowHours'])f[k]=+f[k];locked(()=>{Object.assign(db.settings,f);save();say('Settings saved.')})}
  if(id==='book'){f.name=f.name.trim();f.reason=f.reason.trim();if(!f.name||f.reason.length<10)return say('Enter a name and a reason of at least 10 characters.');
    locked(()=>{const x=free();if(!x)return;
      const dup=db.appointments.some(a=>a.patient.phone===f.phone&&a.date===ui.date&&a.status!=='cancelled'&&a.start<x.s.end&&a.end>x.s.start);
      if(dup&&!confirm('This phone number already has an appointment at this time. Book anyway?'))return;
      const a={id:'A'+Date.now(),doctorId:ui.doc,date:ui.date,start:x.s.start,end:x.s.end,token:nextToken(x.d,ui.date,x.s.start,db.appointments),patient:{...f,age:+f.age,existing:!!f.existing},status:'booked',channel:ui.walkIn?'walk-in':'online',createdAt:Date.now()};
      db.appointments.push(a);save();ui.phone=f.phone;ui.slot='';go('#slip/'+a.id);say('Booked. Your token is '+a.token)})}
});
addEventListener('hashchange',render);
addEventListener('storage',()=>{load();if(!document.activeElement.closest('form'))render()});
load();render();
