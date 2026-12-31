const DAYS=['sun','mon','tue','wed','thu','fri','sat'];
const toMin=t=>+t.slice(0,2)*60+ +t.slice(3);
const hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const iso=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const dayKey=d=>DAYS[new Date(d+'T12:00:00Z').getUTCDay()];
function slotsFor(doc,date,db,{walkIn=false,ignore,now=new Date()}={}){
  const s=db.settings;
  if(!s.openDays.includes(DAYS.indexOf(dayKey(date)))||doc.leave.includes(date))return [];
  const len=doc.slotMinutes||s.slotMinutes,buf=doc.bufferMinutes??s.bufferMinutes;
  const mine=db.appointments.filter(a=>a.doctorId===doc.id&&a.date===date&&a.status!=='cancelled'&&a.id!==ignore);
  const blocks=db.blocks.filter(b=>b.date===date&&(b.doctorId===doc.id||b.doctorId==='all'));
  const n=now.getHours()*60+now.getMinutes(),today=iso(now),out=[];
  for(const [from,to] of doc.hours[dayKey(date)]||[]){
    const end=Math.min(toMin(to),toMin(s.close));
    for(let c=Math.max(toMin(from),toMin(s.open));c+len<=end;c+=len+buf){
      const past=date<today||(date===today&&(walkIn?c+len<=n:c<=n+30));
      const booked=mine.some(a=>c<toMin(a.end)+buf&&c+len+buf>toMin(a.start));
      const blocked=blocks.some(b=>c<toMin(b.to)&&c+len>toMin(b.from));
      out.push({start:hm(c),end:hm(c+len),status:booked?'booked':blocked?'blocked':past?'past':mine.length>=doc.maxPerDay?'full':'available'});
    }
  }
  return out;
}
const session=t=>t<'14:00'?'AM':'PM';
function nextToken(doc,date,start,list){
  const n=list.filter(a=>a.doctorId===doc.id&&a.date===date&&session(a.start)===session(start)).reduce((m,a)=>Math.max(m,+a.token.split('-')[1]),0);
  return doc.deptId+'-'+String(n+1).padStart(3,'0');
}
if(typeof module!=='undefined')module.exports={slotsFor,nextToken,toMin,hm,iso};
