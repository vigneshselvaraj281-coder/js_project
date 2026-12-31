const DEPTS={GM:'General Medicine',PD:'Paediatrics',OR:'Orthopaedics',DM:'Dermatology',EN:'ENT'};
function seed(){
  const week=(days,w)=>Object.fromEntries(days.split(' ').map(d=>[d,w]));
  const both=[['10:00','13:00'],['17:00','20:00']],am=[['09:00','13:00']],pm=[['16:00','20:00']],all='mon tue wed thu fri sat';
  const doctors=[['Dr. Meera Krishnan','GM','MBBS, MD',12,500,'mon wed fri',both],['Dr. Karthik Iyer','GM','MBBS, DNB',8,400,all,am],
   ['Dr. Priya Shah','PD','MBBS, DCH',10,500,all,pm],['Dr. Sanjay Bose','PD','MBBS, MD',15,600,'tue thu sat',both],
   ['Dr. Arjun Kumar','OR','MBBS, MS Ortho',14,700,'mon tue thu fri',both],['Dr. Nisha Menon','DM','MBBS, MD DVL',9,600,all,am],
   ['Dr. Rahul Das','EN','MBBS, MS ENT',11,550,'mon wed fri sat',pm],['Dr. Ananya Rao','EN','MBBS, DLO',6,450,'tue thu sat',both]]
   .map((d,i)=>({id:'D'+(i+1),name:d[0],deptId:d[1],qualification:d[2],experience:d[3],fee:d[4]*100,languages:i%2?['Tamil','English','Hindi']:['Tamil','English'],
    slotMinutes:i===4?20:null,bufferMinutes:null,colour:['#0b6e69','#8a4f7d','#b4572e','#3d5a98','#5d7a2b'][i%5],hours:week(d[5],d[6]),leave:[],maxPerDay:40}));
  const db={doctors,appointments:[],blocks:[],settings:{clinicName:'CarePoint Clinic',open:'09:00',close:'20:00',slotMinutes:15,bufferMinutes:5,cancelWindowHours:2,openDays:[1,2,3,4,5,6]}};
  const names=['Asha','Vikram','Fatima','Joseph','Lakshmi','Imran','Divya','Ravi'];
  for(let day=-7;day<14;day++){const date=iso(new Date(Date.now()+day*864e5));
    doctors.forEach((doc,i)=>slotsFor(doc,date,db,{now:new Date(0)}).forEach((s,j)=>{
      if((j*7+i*3+day+70)%4)return;const k=(i+j+day+70)%8;
      db.appointments.push({id:`S${day}-${i}-${j}`,doctorId:doc.id,date,start:s.start,end:s.end,token:nextToken(doc,date,s.start,db.appointments),
       patient:{name:names[k]+' (sample)',age:8+k*7,gender:k%2?'Male':'Female',phone:'90000000'+String(i*10+k).padStart(2,'0'),email:'',reason:'Routine consultation',existing:k%3===0},
       status:day<0?(k===5?'no-show':'completed'):'booked',channel:'online',createdAt:Date.now()});
    }));}
  return db;
}
