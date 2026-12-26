// REZ data layer (v5). Everything is stored in this browser's localStorage today.
// To move to Supabase, re-implement these functions with the Supabase client
// (see ../supabase/README.md for the table-by-table mapping). The UI only calls DB.*.
const DB=(()=>{
const C=window.REZ_CONFIG, DAY=864e5;
// v8: if this browser blocks storage, keep data in memory for the visit instead of breaking. A storage-full error still
// reaches the caller (e.g. too many photos). window.REZ_SYNC, when present (the preview), also saves each change online.
const LS=(()=>{try{const t="rez__t";localStorage.setItem(t,"1");localStorage.removeItem(t);return localStorage}catch(e){return null}})(),MEM={};
const rawGet=k=>LS?LS.getItem(k):(k in MEM?MEM[k]:null), rawSet=(k,v)=>{if(LS)LS.setItem(k,v);else MEM[k]=v};
window.REZ_STORE={get:rawGet,set:rawSet,keys:()=>LS?Object.keys(LS):Object.keys(MEM)}; // used by the preview's online save
// STORAGE_PREFIX keeps the web preview (/preview/) apart from the live site in the same browser.
const PFX=C.STORAGE_PREFIX||"rez_",K=k=>PFX+k, get=(k,d)=>{try{const v=rawGet(K(k));return v==null?d:(JSON.parse(v)??d)}catch(e){return d}},
 set=(k,v)=>{const s=JSON.stringify(v);rawSet(K(k),s);if(window.REZ_SYNC)try{window.REZ_SYNC.changed(K(k),s)}catch(e){}};
const uid=()=>Math.random().toString(36).slice(2,10);
const now=()=>Date.now()+get("clock",0); // demo clock offset (admin can advance it to test expiry)
/** v8.6: everyone who has ever lived in each sample home (not only through REZ), and the year letting began. */
const SAMPLE_HIST={s1:[9,2019],s2:[23,2015],s3:[4,2012],s4:[11,2017],s5:[18,2016],s6:[3,2020],s7:[5,2014],s10:[6,2018]};
const SAMPLE=[
{id:"s1",title:"Self-contained student rooms near CBU",city:"Kitwe",type:"room",rent:1200,deposit:1200,upfront:3,yard:"Shared yard, 600 m²",address:"Riverside, Kitwe",lat:-12.808,lng:28.237,photos:["img/p5.jpg","img/p1.jpg","img/p2.jpg","img/p4.jpg"],criteria:["Student ID","Guardian contact","1 reference"],amenities:["Wi-Fi","Water incl.","Security guard"],vstatus:"verified",featured:true,verifiedAt:Date.now()-20*DAY,verifiedUntil:Date.now()+345*DAY},
{id:"s2",title:"Girls' boarding house, Northrise",city:"Ndola",type:"boarding",rent:950,deposit:500,upfront:2,yard:"Walled plot, 30 × 40 m",address:"Northrise, Ndola",lat:-12.948,lng:28.651,photos:["img/p2.jpg","img/p3.jpg","img/p5.jpg"],criteria:["Student ID","Guardian contact"],amenities:["Water & power incl.","Shared kitchen"],vstatus:"verified",verifiedAt:Date.now()-18*DAY,verifiedUntil:Date.now()+347*DAY},
{id:"s3",title:"3-bed family house, Kabulonga",city:"Lusaka",type:"house",rent:9500,deposit:9500,upfront:3,yard:"Garden, 1,200 m²",address:"Kabulonga, Lusaka",lat:-15.415,lng:28.335,photos:["img/p7.jpg","img/p6.jpg","img/p8.jpg","img/p3.jpg"],criteria:["Payslip or bank statement","NRC","2 references"],amenities:["Borehole","Parking ×2","Walled & gated"],vstatus:"verified",featured:true,verifiedAt:Date.now()-15*DAY,verifiedUntil:Date.now()+350*DAY},
{id:"s4",title:"2-bed flat near UNZA",city:"Lusaka",type:"flat",rent:3800,deposit:3800,upfront:2,yard:"Shared compound",address:"Great East Rd, Lusaka",lat:-15.392,lng:28.329,photos:["img/p4.jpg","img/p1.jpg","img/p9.jpg"],criteria:["Payslip","NRC"],amenities:["Parking","Solar backup"],vstatus:"verified",verifiedAt:Date.now()-12*DAY,verifiedUntil:Date.now()+353*DAY},
{id:"s5",title:"Boarding rooms near Mulungushi Univ.",city:"Kabwe",type:"boarding",rent:800,deposit:400,upfront:3,yard:"Plot, 20 × 30 m",address:"Kabwe",lat:-14.44,lng:28.45,photos:["img/p1.jpg","img/p2.jpg","img/p5.jpg"],criteria:["Student ID"],amenities:["Wi-Fi"],vstatus:"verified",verifiedAt:Date.now()-10*DAY,verifiedUntil:Date.now()+355*DAY},
{id:"s6",title:"2-bed house, Dambwa",city:"Livingstone",type:"house",rent:4500,deposit:4500,upfront:1,yard:"Garden, 800 m²",address:"Dambwa, Livingstone",lat:-17.84,lng:25.84,photos:["img/p6.jpg","img/p7.jpg","img/p3.jpg"],criteria:["Payslip","NRC","1 reference"],amenities:["Garden","Water tank"],vstatus:"verified",verifiedAt:Date.now()-9*DAY,verifiedUntil:Date.now()+356*DAY},
{id:"s7",title:"Shop space on Cha Cha Cha Road",city:"Lusaka",type:"shop",rent:7000,deposit:7000,upfront:3,yard:"Shop floor 45 m², shared parking",address:"Cha Cha Cha Rd, Lusaka CBD",lat:-15.4214,lng:28.2836,photos:["img/p9.jpg","img/p8.jpg","img/p4.jpg"],criteria:["PACRA business registration","NRC","Trading licence (council)"],amenities:["Street frontage","Roller shutter","Prepaid ZESCO meter","Toilet"],vstatus:"verified",verifiedAt:Date.now()-8*DAY,verifiedUntil:Date.now()+357*DAY},
{id:"s8",title:"Residential plot, Chamba Valley",city:"Lusaka",type:"land",rent:2500,deposit:2500,upfront:1,yard:"1,000 m² titled plot",address:"Chamba Valley, Lusaka",lat:-15.355,lng:28.355,photos:["img/p8.jpg","img/p6.jpg","img/p7.jpg"],criteria:["NRC","Proof of funds"],amenities:["Titled","Road access","Near power line"],vstatus:"verified",verifiedAt:Date.now()-7*DAY,verifiedUntil:Date.now()+358*DAY},
{id:"s9",title:"Smallholding farm near Chingola",city:"Chingola",type:"farm",rent:6000,deposit:6000,upfront:2,yard:"8 hectares, borehole",address:"Hippo Pool road, Chingola",lat:-12.52,lng:27.86,photos:["img/p3.jpg","img/p6.jpg","img/p8.jpg","img/p5.jpg"],criteria:["NRC","Farming experience preferred"],amenities:["Borehole","Fenced","Workers' rooms"],vstatus:"verified",verifiedAt:Date.now()-6*DAY,verifiedUntil:Date.now()+359*DAY},
{id:"s10",title:"1-bed apartment, Nkana East",city:"Kitwe",type:"apartment",rent:2800,deposit:2800,upfront:2,yard:"Shared parking",address:"Nkana East, Kitwe",lat:-12.82,lng:28.22,photos:["img/p4.jpg","img/p5.jpg","img/p1.jpg"],criteria:["Payslip","NRC"],amenities:["Security","Backup solar"],vstatus:"verified",verifiedAt:Date.now()-5*DAY,verifiedUntil:Date.now()+360*DAY}
].map(x=>({...x,sample:true,owner:"sample",created:Date.now()-20*DAY,everVerified:true,...(SAMPLE_HIST[x.id]?{pastTenants:SAMPLE_HIST[x.id][0],lettingSince:SAMPLE_HIST[x.id][1]}:{})}));

/** Seeds browseable catalog extras + test role accounts (credentials not shown in the UI). */
function ensureTestSeed(){
 if(get("seed_v61",false))return;
 const DAY=864e5,n=now();
 const mk=(id,name,email,password,extra)=>({id,name,email,password,role:extra.role||"tenant",roles:extra.roles||["tenant"],phone:extra.phone||"+260970000000",google:false,plan:extra.plan||"starter",subPaidUntil:extra.subPaidUntil||0,saved:[],trips:[],meets:{},created:n-30*DAY,...extra});
 let us=get("users",[]);
 const byEmail=e=>us.find(u=>u.email===e);
 if(!byEmail("tenant@rez.test"))us.push(mk("u-tenant","Thandi Mwila","tenant@rez.test","rez-test-1",{role:"tenant",roles:["tenant"],profile:{occupation:"Nurse",employer:"UTH",income:"K8,000",people:2}}));
 if(!byEmail("landlord@rez.test"))us.push(mk("u-landlord","Chanda Banda","landlord@rez.test","rez-test-1",{role:"landlord",roles:["tenant","landlord"],plan:"landlord",subPaidUntil:n+25*DAY,phone:"+260971111111"}));
 if(!byEmail("agent@rez.test"))us.push(mk("u-agent","Mwansa Phiri","agent@rez.test","rez-test-1",{role:"agent",roles:["tenant","agent"],phone:"+260972222222",agent:{status:"approved",nrc:"111111/11/1",email:"agent@rez.test",experienceYears:6,experience:"Estate agency across Copperbelt",licenceType:"eaa",licenceNo:"EAA-1001",docs:[{name:"CV.pdf",kind:"cv"}],submittedAt:n-40*DAY,reviewedAt:n-35*DAY,reviewedBy:"REZ Staff",history:[{at:n-40*DAY,event:"Application submitted"},{at:n-35*DAY,event:"Approved"}],areas:["Kitwe","Ndola"],areaText:"Copperbelt",availability:["weekdays","weekends"],baseCity:"Kitwe",lat:-12.81,lng:28.21,locSource:"city",agreementAt:n-40*DAY,agreementVersion:C.AGENT_AGREEMENT_VERSION}}));
 if(!byEmail("staff@rez.test"))us.push(mk("u-staff","REZ Staff","staff@rez.test","rez-test-1",{role:"admin",roles:["admin"],phone:"+260973333333"}));
 set("users",us);
 // Landlord-owned listing (shows payments + portal features)
 const rawL=get("listings",[]);
 if(!rawL.some(l=>l.id==="ll1")){
  rawL.push({id:"ll1",title:"Sunny 2-room flat, Roma",city:"Lusaka",type:"flat",rent:3200,deposit:3200,upfront:2,yard:"Shared compound",address:"Roma, Lusaka",lat:-15.39,lng:28.32,photos:["img/p4.jpg","img/p1.jpg","img/p2.jpg","img/p5.jpg"],criteria:["Payslip","NRC"],amenities:["Parking","Water tank"],vstatus:"verified",everVerified:true,verifiedAt:n-14*DAY,verifiedUntil:n+351*DAY,owner:"u-landlord",created:n-20*DAY,payConfirmed:true,feePaid:true,inspection:{inspector:"Mwansa Phiri (REZ field agent)",date:new Date(n-14*DAY).toISOString().slice(0,10),notes:"Photos and claims match.",result:"verified"}});
  set("listings",rawL);
 }
 // Payments history for landlord
 const pays=get("payments",[]);
 if(!pays.length){
  set("payments",[
   {id:"pay1",ref:"REZ-260101-AAAA",purpose:"subscription",amount:350,method:"MTN Mobile Money",planId:"landlord",landlord:"u-landlord",status:"recorded",created:n-28*DAY,recordedAt:n-27*DAY},
   {id:"pay2",ref:"REZ-260102-BBBB",purpose:"verification",amount:C.VERIFICATION_FEE,method:"Airtel Money",listingId:"ll1",landlord:"u-landlord",status:"recorded",created:n-20*DAY,recordedAt:n-19*DAY},
   {id:"pay3",ref:"REZ-260103-CCCC",purpose:"boost",amount:500,method:"PayPal",listingId:"ll1",landlord:"u-landlord",weeks:5,status:"pending",created:n-2*DAY}
  ]);
 }
 // Agent certificate
 const certs=get("certs",[]);
 if(!certs.some(c=>c.agentId==="u-agent")){
  set("certs",[{id:"cert-agent",no:"REZ-INS-1001",agentId:"u-agent",issued:n-35*DAY,expires:n+C.INSPECTOR_CERT_DAYS*DAY,issuedBy:"REZ Staff",revoked:false}]);
 }
 // Commission row so earnings tab has content
 const cms=get("commissions",[]);
 if(!cms.length){
  set("commissions",[{id:"cm1",agentId:"u-agent",taskId:"t-seed",listingId:"ll1",amount:C.AGENT_COMMISSION,status:"pending",created:n-10*DAY}]);
 }
 // Tenant application on a sample listing
 const apps=get("apps",[]);
 if(!apps.length){
  set("apps",[{id:"app1",name:"Thandi Mwila",phone:"+260970000000",moveIn:new Date(n+14*DAY).toISOString().slice(0,10),msg:"Looking for a quiet place near work.",people:2,seen:"no",listingId:"s3",listingTitle:"3-bed family house, Kabulonga",landlord:"sample",tenant:"u-tenant",tenantEmail:"tenant@rez.test",meets:["Payslip or bank statement","NRC"],criteriaTotal:3,status:"Submitted",created:n-3*DAY}]);
 }
 set("seed_v61",true);
}
ensureTestSeed();
// v7: one demo account per role. No password is stored unless REZ_CONFIG.DEMO_PASSWORD is set.
const DEMO_USERS=[
 {id:"demo-admin",name:"Mutale Admin",email:"admin@demo.rezhomes",role:"admin",roles:["admin"],phone:"+260970000101"},
 {id:"demo-tenant",name:"Bwalya Tenant",email:"tenant@demo.rezhomes",role:"tenant",roles:["tenant"],phone:"+260970000102",profile:{occupation:"student",institution:"Copperbelt University",fromTown:"Kitwe",household:"single",adults:1,children:0}},
 {id:"demo-landlord",name:"Chileshe Landlord",email:"landlord@demo.rezhomes",role:"landlord",roles:["tenant","landlord"],phone:"+260970000103",plan:"landlord"},
 {id:"demo-agent",name:"Mwila Agent",email:"agent@demo.rezhomes",role:"agent",roles:["tenant","agent"],phone:"+260970000104",agentId:"REZ-AG-DEMO01"}];
// A plain initials picture for demo accounts, so their details count as complete.
const initialsPhoto=(n,c)=>"data:image/svg+xml;utf8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" rx="80" fill="${c||"#0B8A4A"}"/><text x="80" y="98" font-family="Arial,sans-serif" font-size="56" font-weight="700" fill="#fff" text-anchor="middle">${String(n||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}</text></svg>`);
const demoKyc=d=>({fullName:d.name,address1:"Plot 1, Demo Road, Kitwe",address2:"Plot 2, Demo Close, Ndola",phones:[d.phone,d.phone.replace(/1(\d\d)$/,"2$1")],whatsapp:d.phone,referees:[{name:"Demo Referee",phone:"+260970000199"}],idType:"nrc",idNumber:"000000/00/1",idFront:"id-front.jpg",idBack:"id-back.jpg"});
function ensureDemoSeed(){if(!C.DEMO_LOGINS)return;const n=now(),DAY=864e5;let us=get("users",[]);const pw=C.DEMO_PASSWORD||("demo-"+uid()+uid());
 DEMO_USERS.forEach(d=>{const ex=us.find(u=>u.id===d.id);if(ex){if(C.DEMO_PASSWORD&&!ex.pwChangedAt&&ex.password!==C.DEMO_PASSWORD)ex.password=C.DEMO_PASSWORD;if(!ex.kyc)ex.kyc=demoKyc(d);if(!ex.photo)ex.photo=initialsPhoto(d.name);return}
  const u={...d,password:pw,demo:true,google:false,emailVerified:true,kyc:demoKyc(d),photo:initialsPhoto(d.name),plan:d.plan||"starter",subPaidUntil:d.plan?n+30*DAY:0,saved:[],trips:[],meets:{},created:n-7*DAY};
  if(d.id==="demo-agent"){const ll=[-12.81,28.21];u.agent={status:"approved",email:d.email,nrc:"",experienceYears:4,experience:"Demo agent based in Kitwe",licenceType:"none",docs:[{id:"ddemo",name:"ID.jpg",kind:"id_document",size:0,uploadedAt:n}],baseCity:"Kitwe",areas:["Kitwe","Ndola","Chingola"],availability:["Saturdays"],lat:ll[0],lng:ll[1],locSource:"city",agreementAt:n,agreementVersion:C.AGENT_AGREEMENT_VERSION,submittedAt:n-7*DAY,reviewedAt:n-6*DAY,reviewedBy:"Mutale Admin",kit:{status:"collected",items:C.AGENT_KIT||[]}}}
  us.push(u)});
 set("users",us);
 const certs=get("certs",[]);if(!certs.some(c=>c.agentId==="demo-agent"))set("certs",[...certs,{id:"cert-demo-agent",no:"REZ-INS-DEMO01",agentId:"demo-agent",issued:n-6*DAY,expires:n+C.INSPECTOR_CERT_DAYS*DAY,issuedBy:"Mutale Admin",revoked:false}]);
 const L=get("listings",[]);if(!L.some(l=>l.id==="demo-l1")){
  L.push({id:"demo-l1",title:"2-bedroom house, Parklands",city:"Kitwe",type:"house",rent:4200,deposit:4200,upfront:2,yard:"Walled yard, 20 × 30 m",address:"Parklands, Kitwe",lat:-12.795,lng:28.225,photos:["img/p7.jpg","img/p3.jpg","img/p6.jpg"],criteria:["NRC","Payslip"],amenities:["Borehole","Parking"],vstatus:"verified",everVerified:true,verifiedAt:n-5*DAY,verifiedUntil:n+360*DAY,inspection:{inspector:"Mwila Agent",date:n-5*DAY},owner:"demo-landlord",created:n-6*DAY,payConfirmed:true,feePaid:true,notes:[]});
  L.push({id:"demo-l2",title:"Shop space near Ndola CBD",city:"Ndola",type:"shop",rent:5500,deposit:5500,upfront:3,yard:"Shop floor 40 m²",address:"Broadway, Ndola",lat:-12.968,lng:28.636,photos:["img/p9.jpg","img/p8.jpg"],criteria:["PACRA business registration","NRC"],amenities:["Parking","Security"],vstatus:"awaiting_payment",payConfirmed:true,feePaid:true,owner:"demo-landlord",created:n-2*DAY,notes:[]});
  set("listings",L)}
 const L2=get("listings",[]);if(L2.some(l=>l.id==="demo-l1"&&l.pastTenants==null))set("listings",L2.map(l=>l.id==="demo-l1"?{...l,pastTenants:5,lettingSince:2018}:l));
 // v8.6: sample ratings so the preview shows how ratings look. Marked sample and only seeded on the preview.
 const rv=get("reviews",[]);if(!rv.some(r=>r.id==="rv-s-1")){const Y=365*DAY,mk=(i,lid,ll,name,h,lo,c,from,to)=>({id:"rv-s-"+i,sample:true,listingId:lid,landlordId:ll,tenantId:"sample-t"+i,tenantName:name,homeStars:h,landlordStars:lo,comment:c,livedFrom:from,livedTo:to,created:n-i*40*DAY});
  set("reviews",[...rv,
   mk(1,"s1","sample","Bupe",5,4,"Quiet rooms and the water never ran out. Ten minutes' walk to campus.","2023","2025"),
   mk(2,"s1","sample","Kelvin",4,4,"Good value for students. The shared yard gets busy at weekends.","2022","2024"),
   mk(3,"s1","sample","Natasha",4,5,"The landlord fixed a broken lock the same day.","2024",""),
   mk(4,"s2","sample","Chipo",5,5,"Safe and clean. The matron is strict about visitors, which parents like.","2021","2024"),
   mk(5,"s2","sample","Mwape",4,4,"Rooms are small but well kept.","2022","2023"),
   mk(6,"s3","sample","Mutinta",5,4,"Lovely garden and a quiet street. Power cuts are rare here.","2019","2024"),
   mk(7,"s3","sample","Daniel",4,4,"Big house, fair landlord. The deposit came back in full.","2016","2019"),
   mk(8,"s4","sample","Lombe",4,3,"Close to UNZA. Repairs took a while.","2021","2023"),
   mk(9,"s4","sample","Precious",3,3,"Fine flat, but the compound is noisy at night.","2023","2024"),
   mk(10,"s6","sample","Grace",5,5,"Spacious, and the borehole means water all day.","2021","2025"),
   mk(11,"s10","sample","Joseph",4,5,"Secure parking and a responsive landlord.","2020","2023"),
   mk(12,"demo-l1","demo-landlord","Esther",4,5,"Well kept house and the landlord replies quickly.","2020","2024"),
   mk(13,"demo-l1","demo-landlord","Moono",5,4,"Quiet area, walled yard, good for a family.","2018","2020")])}}
ensureDemoSeed();

// migrate v2 records (status "pending", verified flag) once
(()=>{const a=get("listings",[]);if(a.some(l=>!l.vstatus)){set("listings",a.map(l=>l.vstatus?l:{...l,vstatus:l.verified?"verified":"awaiting_payment",payConfirmed:false}))}})();
const users=()=>get("users",[]), userById=id=>users().find(u=>u.id===id);
/** v9: an account that signed in through the shared database gets its own record the first time (everyone starts as a tenant). */
function ensureSharedUser(){const S=window.REZ_SHARED,e=S&&S.email();if(!e)return null;let u=users().find(x=>(x.email||"").toLowerCase()===e);if(u)return u;
 u={id:"u"+uid(),name:S.name()||e.split("@")[0],email:e,role:"tenant",roles:["tenant"],phone:"",google:false,apple:false,emailVerified:true,plan:"starter",subPaidUntil:0,saved:[],trips:[],meets:{},created:now()};
 const us=users();us.push(u);set("users",us);return u}
ensureSharedUser();
const plan=u=>C.PLANS.find(p=>p.id===(u?.plan||"starter"))||C.PLANS[0];
const subActive=u=>!!u&&(u.subPaidUntil||0)>now();
const raw=()=>get("listings",[]);
// Lifecycle status (computed): draft | verification | rejected | unpaid (verified, first month not paid) | active | occupied | expired
function status(l){
 if(l.removed)return"removed";
 if(l.sample)return"active";
 if(l.vstatus==="draft")return"draft";
 if(l.vstatus==="rejected")return"rejected";
 if(l.vstatus!=="verified")return"verification";
 if(l.hidden)return"occupied";
 const u=userById(l.owner);return subActive(u)?"active":u?.subPaidUntil?"expired":"unpaid";
}
const vexp=l=>!l.sample&&l.vstatus==="verified"&&!!l.verifiedUntil&&l.verifiedUntil<now(); // annual re-verification due
const listings=()=>[...SAMPLE,...raw()].map(l=>({...l,status:status(l),views:(get("views",{})[l.id]||0),verified:l.vstatus==="verified"&&!vexp(l),vexpired:vexp(l)}));
const listing=id=>listings().find(x=>x.id===id);
const upd=(id,p)=>set("listings",raw().map(x=>x.id===id?{...x,...(typeof p==="function"?p(x):p)}:x));
const log=(id,text,by)=>upd(id,x=>({notes:[...(x.notes||[]),{at:now(),text,by:by||(DB.user()||{}).name||"system"}]}));
const feeRequired=(ownerId)=>C.VERIFICATION_FEE>0&&(C.VERIFICATION_FEE_SCOPE==="property"||!raw().some(l=>l.owner===ownerId&&l.everVerified));
const ref=()=>"REZ-"+new Date(now()).toISOString().slice(2,10).replace(/-/g,"")+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
const activeCount=ownerId=>listings().filter(l=>l.owner===ownerId&&l.status==="active").length;

// ----- v4 helpers -----
const CITYLL={Lusaka:[-15.4167,28.2833],Ndola:[-12.96,28.64],Kitwe:[-12.81,28.21],Kabwe:[-14.44,28.45],Livingstone:[-17.85,25.86],Chingola:[-12.53,27.85],Kasama:[-10.21,31.18],Choma:[-16.81,26.98],Chipata:[-13.63,32.65],Mongu:[-15.25,23.13],Solwezi:[-12.17,26.39],Mansa:[-11.2,28.89],Chinsali:[-10.55,32.07]};
// v7: agent pay = size base + travel beyond the free walking distance.
// v8: agents earn points. Inspection points depend on the property's size plus travel beyond the free walking distance.
// Admin sets the numbers and what one point is worth in kwacha (Admin > Targets and points).
const POINTS_DEFAULT={inspection:{small:10,medium:15,large:25},freeKm:2,perKm:1,maxTravel:20,referral:20,kwachaPerPoint:10};
const pointsCfg=()=>{const s=get("pointsCfg",null)||{};return{...POINTS_DEFAULT,...s,inspection:{...POINTS_DEFAULT.inspection,...(s.inspection||{})}}};
function agentPay(a,l){const P=pointsCfg(),band=(C.SIZE_BY_TYPE||{})[l&&l.type]||"medium",d=km(a,l);const tp=d>=9999?0:Math.min(P.maxTravel,Math.max(0,Math.ceil(d-P.freeKm))*P.perKm);
 const bp=P.inspection[band],points=bp+tp,k=P.kwachaPerPoint;return{band,basePoints:bp,travelPoints:tp,points,km:d,base:bp*k,travel:tp*k,total:points*k}}
function addPoints(agentId,pts,reason,extra){if(!pts)return;set("points",[...get("points",[]),{id:"pt"+uid(),agentId,pts:+pts,reason,at:now(),...(extra||{})}])}
// A referral code becomes points once the listing it was used on passes inspection (once per code).
function creditReferral(lid){const l=raw().find(x=>x.id===lid);if(!l||!l.refCode)return;const rs=get("referrals",[]),r=rs.find(x=>x.code===l.refCode);if(!r||r.credited)return;
 r.credited=now();set("referrals",rs);addPoints(r.agentId,pointsCfg().referral,"Referral: "+(l.title||""),{code:r.code,listingId:lid});
 notify(r.agentId,"referral_points",{},"#/account?role=agent",{title:"Referral points added",body:`${pointsCfg().referral} points for ${l.title}.`})}
const km=(a,b)=>{if(!a||!b||a.lat==null||b.lat==null)return 9999;const r=x=>x*Math.PI/180,dl=r(b.lat-a.lat),dg=r(b.lng-a.lng),h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dg/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const ACTIVE_T=["open","offered","accepted","submitted"];
// One live task per listing that needs an inspection: fee recorded (or no fee due) and not yet inspected, or annual re-verification paid.
function ensureTasks(){const ts=get("tasks",[]);let ch=false;
 raw().forEach(l=>{const need=((l.vstatus==="awaiting_payment"&&l.payConfirmed)||(l.vstatus==="verified"&&l.renewalPaid));
  if(need&&!ts.some(t=>t.listingId===l.id&&ACTIVE_T.includes(t.status))&&!(l.vstatus==="awaiting_payment"&&l.staffHandling)){ts.push({id:"t"+uid(),listingId:l.id,kind:l.vstatus==="verified"?"renewal":"verification",status:"open",commission:C.AGENT_COMMISSION,created:now()});ch=true}});
 if(ch)set("tasks",ts)}
const updTask=(id,p)=>{let out;set("tasks",get("tasks",[]).map(t=>t.id===id?(out={...t,...p}):t));return out};
const closeTasks=(lid,why,sts=["open","offered"])=>set("tasks",get("tasks",[]).map(t=>t.listingId===lid&&sts.includes(t.status)?{...t,status:why,closedAt:now()}:t));
const fmtK=n=>"K"+Number(n||0).toLocaleString();
const fmtDT=s=>s?new Date(s).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";
function tplData(a){const l=listing(a.listingId)||{},ll=userById(l.owner)||{},t=userById(a.tenant)||{},base=location.origin+location.pathname;
 return{tenant_name:(a.name||t.name||"").split(" ")[0],listing_title:l.title||a.listingTitle,city:l.city||"",address:l.address||"",landlord_name:ll.name||"The landlord",landlord_phone:ll.phone||"(landlord phone)",
  viewing_date:fmtDT(a.viewingAt),landlord_note_line:a.landlordNote?` Note from the landlord: "${a.landlordNote}"`:"",rent:fmtK(l.rent),deposit:fmtK(a.depAgreed!=null?a.depAgreed:l.deposit),upfront:l.upfront,move_in_total:fmtK((l.rent||0)*(l.upfront||0)+(a.depAgreed!=null?a.depAgreed:(+l.deposit||0))),
  directions_url:`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`,listing_url:`${base}#/l/${l.id}`,site_url:base,landlord_wa_url:window.REZ_TPL?REZ_TPL.waLink(ll.phone,"Hi, about "+(l.title||"")):""}}
function notify(userId,key,data,link,extra){const r=window.REZ_TPL?.render(key,"in_app",data)||{title:key,body:""};const n={id:uid(),userId,key,title:r.title,body:r.body,data,link:link||"",created:now(),read:false,channels:["in_app"],pendingChannels:["email","sms","whatsapp"],delivery:C.DELIVERY_ENABLED?"queued":"held",...(extra||{})};set("notifs",[...get("notifs",[]),n]);return n}
function notifyApp(a,key){return notify(a.tenant,key,tplData(a),"#/l/"+a.listingId,{appId:a.id,listingId:a.listingId,tenantPhone:a.phone,tenantEmail:a.tenantEmail})}
// ----- v5 helpers -----
const isStaffU=u=>!!u&&(u.role==="admin"||u.role==="staff");
function staffOnly(subjectId){const me=DB.user();if(!isStaffU(me))throw Error("REZ staff only");if(subjectId&&me.id===subjectId)throw Error("You can't review or certify yourself");return me}
function revokeCerts(agentId,reason){set("certs",get("certs",[]).map(c=>c.agentId===agentId&&!c.revoked?{...c,revoked:now(),revokeReason:reason}:c))}
function issueCert(agentId,me){const u=userById(agentId);if(me.id===agentId)throw Error("You can't issue your own certificate");revokeCerts(agentId,"Superseded by a new certificate");
 const cs=get("certs",[]),yy=new Date(now()).getFullYear().toString().slice(2),seq=String(cs.length+1).padStart(4,"0");
 const c={id:"c"+uid(),no:`REZ-INS-${yy}-${seq}`,agentId,holder:u.name,scope:"REZ listing inspections",wording:C.INSPECTOR_CERT_WORDING,issued:now(),expires:now()+C.INSPECTOR_CERT_DAYS*DAY,issuedBy:me.name,issuedById:me.id,revoked:null};
 set("certs",[...cs,c]);notify(agentId,"inspector_approved",{agent_name:(u.name||"").split(" ")[0],cert_no:c.no,expires:new Date(c.expires).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}),site_url:location.origin+location.pathname},"#/agent");return c}
// Boost discount band from config + the demand placeholder.
function discountBand(){const lv=C.DEMAND_LEVEL||"normal",r=(C.BOOST_DEMAND_RULES||{})[lv]||{},min=C.BOOST_DISCOUNT_MIN_PCT,max=Math.min(C.BOOST_DISCOUNT_MAX_PCT,r.maxPct??C.BOOST_DISCOUNT_MAX_PCT);
 return{level:lv,min,max,off:!C.BOOST_DISCOUNT_ENABLED||!!r.off||!(max>=min)}}

// Role applications (landlord / agent). Status: submitted → under_review → approved | declined.
// Document file contents are never written to localStorage or the repo — only local file names for the UI.
function roleApps(){return get("roleApps",[])}
function activateRole(a){const u=userById(a.userId);if(!u)return;const roles=[...new Set([...(u.roles||["tenant"]),a.kind])];const patch={roles,role:u.role==="tenant"?a.kind:u.role};
 if(a.kind==="agent"){const ll=CITYLL[a.baseCity]||CITYLL.Lusaka;patch.agentId=a.agentId||("REZ-AG-"+uid().toUpperCase());
  patch.agent={...(u.agent||{}),status:"approved",email:u.email,nrc:a.idNumber||"",experienceYears:+a.experienceYears||0,experience:a.experience||"",licenceType:"none",docs:[{id:"d"+uid(),name:a.idFileName||"ID",kind:"id_document",size:0,uploadedAt:now()}],
   baseCity:a.baseCity||"Lusaka",areas:[a.baseCity||"Lusaka"],availability:[],lat:ll[0],lng:ll[1],locSource:"city",agreementAt:now(),agreementVersion:C.AGENT_AGREEMENT_VERSION,submittedAt:a.created,reviewedAt:now(),reviewedBy:(DB.user()||{}).name||"REZ",kit:{status:"to_collect",items:C.AGENT_KIT||[]}}}
 set("users",users().map(x=>x.id===a.userId?{...x,...patch}:x));
 if(a.kind==="agent"){const me=DB.user();if(me&&me.id!==a.userId)try{issueCert(a.userId,me)}catch(e){}}
 notify(a.userId,"role_active",{},"#/account?role="+a.kind,{title:a.kind==="landlord"?"You're a REZ landlord":"You're a REZ agent",body:a.kind==="landlord"?"You can list properties now.":"Your agent kit is ready to collect, and you can take inspections near you."})}
function saveRoleApp(app){const a=roleApps();const i=a.findIndex(x=>x.id===app.id);if(i<0)a.push(app);else a[i]=app;set("roleApps",a);return app}
const DB={
 now,DAY,plan,subActive,feeRequired,
 listings,listing,
 publicListings:()=>listings().filter(l=>l.status==="active"),
 roleApps, saveRoleApp,
 /** Returns the latest role application of a given kind for the signed-in user. */
 latestRoleApp(kind){const u=DB.user();if(!u)return null;return roleApps().filter(a=>a.userId===u.id&&a.kind===kind).sort((a,b)=>b.created-a.created)[0]||null},
 /** Saves a landlord or agent application (metadata only; no document bytes). */
 submitRoleApplication(kind,fields){const u=DB.user();if(!u)throw Error("Sign in first");
  const app={id:"ra"+uid(),userId:u.id,kind,status:"submitted",created:now(),updated:now(),...fields};
  saveRoleApp(app);return app},
 /** Moves an application into under_review or sets approved/declined. */
 // v7: approved -> the applicant pays (landlord: first month of a plan; agent: agent kit) -> REZ records the payment -> role active.
 setRoleAppStatus(id,status,note){const a=roleApps().find(x=>x.id===id);if(!a)throw Error("Application not found");
  a.status=status;a.updated=now();a.reviewNote=note||"";saveRoleApp(a);
  if(status==="approved"||status==="declined"){const k=a.kind==="landlord"?"landlord":"agent";notify(a.userId,"role_"+status,{},"#/account",{title:status==="approved"?`Your ${k} application is approved`:`Your ${k} application was declined`,body:status==="approved"?`Open Account to pay and switch on your ${k} tools.`:(note||"")})}
  if(status==="active")activateRole(a);
  return a},
 roleAppsAll:()=>roleApps(),

 // ----- landlord: create / submit -----
 addListing(l,{draft}={}){const a=raw();const n={...l,id:"u"+uid(),created:now(),vstatus:draft?"draft":"awaiting_payment",payConfirmed:false,notes:[]};a.push(n);set("listings",a);if(!draft)DB.submitForVerification(n.id);return n},
 updateListing:upd,
 submitForVerification(id){const l=listing(id);const need=feeRequired(l.owner)&&!l.feePaid;upd(id,{vstatus:"awaiting_payment",payConfirmed:!need,submittedAt:now()});log(id,need?`Submitted. Verification fee K${C.VERIFICATION_FEE} due.`:"Submitted. No verification fee due; awaiting inspection booking.")},
 // ----- staff: verification -----
 scheduleInspection(id,{date,inspector}){closeTasks(id,"handled_by_staff");upd(id,{vstatus:"inspection_scheduled",inspection:{...(listing(id).inspection||{}),scheduledFor:date,inspector}});log(id,`Inspection scheduled for ${date} with ${inspector}.`)},
 completeInspection(id,{result,inspector,date,notes,photos,checks},viaTask){if(!viaTask)closeTasks(id,"handled_by_staff",["open","offered","accepted"]);const ok=result==="verified";upd(id,x=>({vstatus:ok?"verified":"rejected",everVerified:x.everVerified||ok,flagReverify:false,hidden:ok?false:x.hidden,verifiedAt:ok?now():x.verifiedAt,verifiedUntil:ok?now()+C.VERIFICATION_PERIOD_DAYS*DAY:x.verifiedUntil,renewalPaid:false,inspection:{...(x.inspection||{}),inspector,date,notes,photos:photos||[],checks:checks||null,result,recordedAt:now()}}));log(id,`Inspection ${ok?"passed: Verified":"failed: Rejected"} by ${inspector} on ${date}. ${notes||""}`);if(ok)creditReferral(id)},
 flagReverify(id,reason){upd(id,{flagReverify:true});log(id,"Flagged for re-verification: "+reason)},
 // ----- lifecycle -----
 markOccupied(id,by){upd(id,{hidden:true,occupiedSince:now(),leavingDate:null,hiddenBy:by});log(id,`Marked occupied (hidden) by ${by}.`)},
 // returns {ok:true}|{needPayment:true}|{reverify:true}|{limit:true}
 reactivate(id,{leavingDate}={}){const l=listing(id),u=userById(l.owner);
  if(l.flagReverify){upd(id,{vstatus:"awaiting_payment",payConfirmed:true,hidden:true,leavingDate:leavingDate||null});log(id,"Reactivation requested; admin flagged re-verification, so it returns to the inspection queue (no fee).");return{reverify:true}}
  if((l.status==="occupied"||l.status==="expired")&&activeCount(l.owner)>=plan(u).listings)return{limit:true};
  upd(id,{hidden:false,leavingDate:leavingDate||null,reactivatedAt:now()});log(id,leavingDate?`Tenant leaving ${leavingDate}: relisted early.`:"Reactivated by landlord.");
  return subActive(u)?{ok:true}:{needPayment:true}},
 // ----- payments (placeholder: nothing is charged) -----
 createPayment({purpose,listingId,landlord,amount,method,planId,weeks,discount,roleAppId}){const p={id:uid(),ref:ref(),purpose,roleAppId:roleAppId||null,listingId:listingId||null,landlord,amount,method,planId:planId||null,weeks:weeks||null,discount:discount||null,status:"pending",created:now()};set("payments",[...get("payments",[]),p]);return p},
 payments:()=>get("payments",[]),
 // Staff records a payment that arrived outside the site (e.g. mobile money). Boaz verifies transaction_id + amount + timestamp.
 recordPayment(pid,{transaction_id,amount,paid_at,recorded_by}){
  if(!transaction_id||!amount||!paid_at)throw Error("Transaction ID, amount and timestamp are all required");
  const ps=get("payments",[]),p=ps.find(x=>x.id===pid);if(!p)throw Error("Payment not found");
  if(+amount!==+p.amount)throw Error(`Amount K${amount} does not match the K${p.amount} due`);
  if(ps.some(x=>x.transaction_id===transaction_id))throw Error("This transaction ID is already recorded");
  Object.assign(p,{status:"recorded",transaction_id,paid_amount:+amount,paid_at,recorded_by,recorded_at:now(),boaz_verified:false});set("payments",ps);
  if(p.purpose==="verification"&&p.listingId){const l=listing(p.listingId);if(l.vstatus==="verified"){upd(p.listingId,{renewalPaid:true});log(p.listingId,`Annual re-verification fee recorded (txn ${transaction_id}). Inspection task created.`,recorded_by)}else{upd(p.listingId,{payConfirmed:true,feePaid:true});log(p.listingId,`Verification fee recorded (txn ${transaction_id}).`,recorded_by)}}
  if(p.roleAppId){const ra=roleApps().find(x=>x.id===p.roleAppId);if(ra&&ra.status==="approved")DB.setRoleAppStatus(ra.id,"active")}
  if(p.purpose==="subscription"){const u=userById(p.landlord);const from=Math.max(now(),u.subPaidUntil||0);DB.updateUser({subPaidUntil:from+C.LISTING_PERIOD_DAYS*DAY,plan:p.planId||u.plan},u.id)}
  if(p.purpose==="boost"&&p.listingId){const l=listing(p.listingId);const wk=Math.min(C.BOOST.maxWeeks,Math.max(1,+p.weeks||1));upd(p.listingId,{boostUntil:Math.max(now(),l.boostUntil||0)+wk*7*DAY,boostWeeks:wk});log(p.listingId,`Boost ${wk} week(s) recorded (txn ${transaction_id}).`,recorded_by)}
  return p},
 // ----- v5: boost discount offer (PROPOSED; the server draws it at launch) -----
 discountBand,
 drawDiscountPct(b){b=b||discountBand();return b.off?0:b.min+Math.floor(Math.random()*(b.max-b.min+1))},
 // Whole kwacha, never below weeks x floor, never above the full price.
 boostQuote(weeks,pct=0,o={}){const wk=o.week??C.BOOST.week,fl=o.floorPerWeek??C.BOOST_PRICE_FLOOR_PER_WEEK;weeks=Math.max(C.BOOST.minWeeks,Math.min(C.BOOST.maxWeeks,Math.round(+weeks||1)));
  const was=weeks*wk,raw=Math.round(was*(100-pct)/100),min=Math.round(weeks*fl),total=Math.min(was,Math.max(min,raw));return{weeks,was,total,pct,floorApplied:raw<min,saved:was-total,weekRate:wk}},
 /** Package base fee + boost weeks × weekly rate (discount applies to the boost part only). */
 packageBoostQuote(planId,weeks,pct=0,o={}){const plan=C.PLANS.find(p=>p.id===planId)||C.PLANS[0];const b=DB.boostQuote(weeks,pct,o);return{planId:plan.id,planName:plan.name,base:plan.price,weekRate:b.weekRate,...b,estimated:plan.price+b.total}},
 /** Max photos allowed for a user's plan (Starter = 10). */
 photoLimit(u){const p=plan(u||DB.user());return p.photos||10},
 boostOffer:listingId=>get("boostOffers",[]).filter(x=>x.listingId===listingId&&x.expires>now()).sort((a,b)=>b.created-a.created)[0]||null,
 // One offer per listing until it expires: ticking again, re-opening or reloading returns the same offer.
 getBoostOffer(listingId){const u=DB.user(),l=listing(listingId);if(!u||!l||l.owner!==u.id)throw Error("You can only ask for a discount on your own listing");
  const ex=DB.boostOffer(listingId);if(ex)return ex;const b=discountBand();if(b.off)return null;
  const o={id:"bo"+uid(),listingId,landlord:u.id,pct:DB.drawDiscountPct(b),minPct:b.min,maxPct:b.max,week:C.BOOST.week,floorPerWeek:C.BOOST_PRICE_FLOOR_PER_WEEK,demand:b.level,created:now(),expires:now()+C.BOOST_DISCOUNT_OFFER_HOURS*36e5};
  set("boostOffers",[...get("boostOffers",[]).filter(x=>x.expires>now()-30*DAY),o]);return o},
 // ----- metrics -----
 lastViewed:()=>get("lastViewed",null),
 trackView(id){set("lastViewed",id);const k="rez_seen_"+id;if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,1);const v=get("views",{});v[id]=(v[id]||0)+1;set("views",v);set("viewlog",[...get("viewlog",[]).slice(-2000),{id,at:now()}])},
 addEnquiry(e){set("enquiries",[...get("enquiries",[]),{...e,id:uid(),at:now()}])},
 enquiries:()=>get("enquiries",[]),
 viewlog:()=>get("viewlog",[]),
 // ----- accounts -----
 users, userById,
 user:()=>{if(window.REZ_SHARED){const e=window.REZ_SHARED.email();if(!e)return null;const s=users().find(x=>(x.email||"").toLowerCase()===e);return s&&!s.locked?s:null}
  const id=get("session",null),u=id&&userById(id);return u&&!u.locked?u:null},
 signUp({name,email,password,role,google,apple,phone}){
  // v9 (preview): email sign-up goes through the shared database, which emails a confirmation link. Returns a promise.
  if(window.REZ_SHARED){if(google||apple)return Promise.reject(Error((google?"Google":"Apple")+" sign-in comes at launch. Sign up with your email for now."));
   if(String(password||"").length<8)return Promise.reject(Error("Use a password of at least 8 characters"));
   return window.REZ_SHARED.signUp({name,email,password}).then(r=>{if(!r.confirmed)return{pending:true,email:r.email};const u=ensureSharedUser();return{user:u}})}
  email=String(email||"").trim().toLowerCase();const us=users();const viaP=!!(google||apple);
  if(!viaP&&String(password||"").length<8)throw Error("Use a password of at least 8 characters");
  const pre=us.find(u=>(u.email||"").toLowerCase()===email);
  // v8: REZ staff can open an account for someone. That person claims it by signing up with the same email.
  if(pre&&pre.createdByAdmin&&!pre.password){const code=viaP?null:String(100000+Math.floor(Math.random()*900000));DB.updateUser({password,name:pre.name||name,phone:pre.phone||phone||"",google:!!google,apple:!!apple,emailVerified:viaP,verifyCode:code,claimedAt:now()},pre.id);set("session",pre.id);return userById(pre.id)}
  if(pre)throw Error("An account with this email already exists");const roles=["tenant"];const viaProvider=!!(google||apple);const u={id:uid(),name,email,password,role:"tenant",roles,phone:phone||"",google:!!google,apple:!!apple,emailVerified:viaProvider,verifyCode:viaProvider?null:String(100000+Math.floor(Math.random()*900000)),plan:"starter",subPaidUntil:0,saved:[],trips:[],meets:{},created:now()};us.push(u);set("users",us);set("session",u.id);return u},
 // v7: email sign-ups confirm their email with a 6-digit code. Google and Apple accounts are already confirmed.
 isVerified:u=>!!u&&u.emailVerified!==false,
 resendCode(){const u=DB.user();if(!u)throw Error("Sign in first");const c=String(100000+Math.floor(Math.random()*900000));DB.updateUser({verifyCode:c,codeSentAt:now()});return c},
 verifyEmail(code){const u=DB.user();if(!u)throw Error("Sign in first");if(String(code).trim()!==String(u.verifyCode))throw Error("That code doesn't match. Check the email and try again.");DB.updateUser({emailVerified:true,verifyCode:null,verifiedAt:now()});return true},
 signIn(email,password){email=String(email||"").trim().toLowerCase();if(C.DEMO_LOGINS)ensureDemoSeed();
  // v9 (preview): sign-in goes through the shared database. This returns a promise.
  if(window.REZ_SHARED)return window.REZ_SHARED.signIn(email,password).then(r=>{ensureDemoSeed();const u=users().find(x=>(x.email||"").toLowerCase()===email);
   const me=u||ensureSharedUser();if(!me)throw Error("No account found for this email.");set("session",me.id);if(r.fresh)window.REZ_SHARED.firstSave();return me});
  // v8.6 (preview only): a demo account whose password nobody has chosen yet takes the first password typed for it.
  const d=C.DEMO_LOGINS&&users().find(u=>u.demo&&(u.email||"").toLowerCase()===email&&!u.pwChangedAt);
  if(d){if(String(password||"").length<8)throw Error("Use a password of at least 8 characters");DB.updateUser({password,pwChangedAt:now(),pwSetAtSignIn:true},d.id);set("session",d.id);return userById(d.id)}
  const u=users().find(u=>(u.email||"").toLowerCase()===email&&u.password&&u.password===password);if(!u)throw Error(users().some(u=>(u.email||"").toLowerCase()===email)?"That password doesn't match this account. Tap Forgot password to set a new one.":"No account with that email. Check the spelling or create an account.");
  if(u.locked)throw Error("This account is locked. Contact REZ customer service on WhatsApp.");set("session",u.id);return u},
 /** v8: change your own password (8+ characters). */
 changePassword(oldPw,newPw){const u=DB.user();if(!u)throw Error("Sign in first");if(window.REZ_SHARED){if(String(newPw||"").length<8)throw Error("Use a password of at least 8 characters");return window.REZ_SHARED.changePassword(newPw)}if(u.password&&!u.demo&&u.password!==oldPw)throw Error("Your current password doesn't match");
  if(String(newPw||"").length<8)throw Error("Use a password of at least 8 characters");DB.updateUser({password:newPw,pwChangedAt:now()})},
 /** v8.6: forgot password. Until email sending is connected, the code is shown on screen (like the email check). */
 startReset(email){if(window.REZ_SHARED)throw Error("Demo account passwords can't be reset from here yet. Ask Claude to reset it.");email=String(email||"").trim().toLowerCase();const u=users().find(u=>(u.email||"").toLowerCase()===email);if(!u)throw Error("No account with that email");
  if(!u.password&&(u.google||u.apple))throw Error("This account signs in with "+(u.google?"Google":"Apple")+". Use that button instead.");
  const code=String(100000+Math.floor(Math.random()*900000));DB.updateUser({resetCode:code,resetAt:now()},u.id);return code},
 finishReset(email,code,pw){email=String(email||"").trim().toLowerCase();const u=users().find(u=>(u.email||"").toLowerCase()===email);
  if(!u||!u.resetCode||String(code).trim()!==u.resetCode)throw Error("That code doesn't match. Check it and try again.");
  if(now()-(u.resetAt||0)>30*60e3)throw Error("That code has expired. Ask for a new one.");
  if(String(pw||"").length<8)throw Error("Use a password of at least 8 characters");
  DB.updateUser({password:pw,pwChangedAt:now(),resetCode:null,resetAt:null},u.id);if(u.locked)throw Error("This account is locked. Contact REZ customer service on WhatsApp.");set("session",u.id);return userById(u.id)},
 signOut(){set("session",null);if(window.REZ_SHARED)window.REZ_SHARED.signOut()},
 updateUser(p,id){const s=id||get("session");set("users",users().map(u=>u.id===s?{...u,...p}:u))},
 /** v7: opens a demo account from the sign-in page (preview only, REZ_CONFIG.DEMO_LOGINS). */
 demoSignIn(role){if(!C.DEMO_LOGINS)throw Error("Demo accounts are switched off");if(window.REZ_SHARED)throw Error("Sign in with the demo email and password.");ensureDemoSeed();const u=userById("demo-"+role);if(!u)throw Error("No demo account for "+role);set("session",u.id);return u},
 demoUsers:()=>DEMO_USERS.map(d=>({...d})),
 staffDemo(){if(window.REZ_SHARED)throw Error("Sign in with the admin demo account.");ensureTestSeed();let u=users().find(x=>x.email==="staff@rez.test")||users().find(x=>x.role==="admin");if(!u){const us=users();u={id:"u-staff",name:"REZ Staff",email:"staff@rez.test",password:"rez-test-1",role:"admin",roles:["admin"],saved:[],trips:[],meets:{}};us.push(u);set("users",us)}set("session",u.id);return u},
 applications:()=>get("apps",[]),
 apply(a){const x=get("apps",[]);const n={...a,id:uid(),status:"Submitted",created:now()};x.push(n);set("apps",x);return n},
 setAppStatus(id,status){set("apps",get("apps",[]).map(a=>a.id===id?{...a,status}:a))},
 // ----- tenant profile (optional fields; saved on the user) -----
 // v7.2: public profile fields the person edits themselves (photo, bio, town, languages, whether to show WhatsApp).
 saveProfile(p){const u=DB.user();if(!u)throw Error("Sign in first");const bio=String(p.bio||"").trim();if(bio.length>300)throw Error("Keep your bio under 300 characters");
  if(!String(p.name||"").trim())throw Error("Add your name");DB.updateUser({name:String(p.name).trim(),bio,town:p.town||"",languages:String(p.languages||"").trim(),phone:String(p.phone||"").trim(),showPhone:!!p.showPhone,...(p.photo!==undefined?{photo:p.photo}:{})})},
 publicProfile(id){const u=userById(id);if(!u||u.role==="admin"||u.role==="staff")return null;
  const roles=u.roles||["tenant"],agentOk=!!(u.agent&&u.agent.status==="approved");
  const cert=get("certs",[]).filter(c=>c.agentId===id&&!c.revoked&&c.expires>now()).sort((a,b)=>b.issued-a.issued)[0]||null;
  const inspections=get("tasks",[]).filter(t=>t.agentId===id&&t.status==="approved").length;
  return{id:u.id,name:u.name,photo:u.photo||"",bio:u.bio||"",town:u.town||(u.agent&&u.agent.baseCity)||"",languages:u.languages||"",memberSince:u.created,emailConfirmed:u.emailVerified!==false,
   roles:roles.filter(r=>r!=="admin"),agent:agentOk?{certNo:cert?cert.no:null,areas:u.agent.areas||[],inspections}:null,
   phone:u.showPhone&&(roles.includes("landlord")||roles.includes("agent"))?u.phone||"":"",listings:listings().filter(l=>l.owner===id&&l.status==="active")}},
 // ----- v7.3: ratings, past tenants and the safety record of a home -----
 // Only tenants whose application the landlord accepted can rate a home and its landlord, once per home.
 reviews:lid=>get("reviews",[]).filter(r=>!r.hidden&&(!lid||r.listingId===lid)).sort((a,b)=>b.created-a.created),
 canReview(lid){const u=DB.user();if(!u)return false;const lived=get("apps",[]).some(a=>a.listingId===lid&&a.tenant===u.id&&a.status==="Accepted");return lived&&!get("reviews",[]).some(r=>r.listingId===lid&&r.tenantId===u.id)},
 addReview({listingId,homeStars,landlordStars,comment,livedFrom,livedTo}){const u=DB.user(),l=listing(listingId);if(!u||!l)throw Error("Sign in first");if(!DB.canReview(listingId))throw Error("Only tenants the landlord accepted can rate this home, once");
  const h=+homeStars,ll=+landlordStars;if(!(h>=1&&h<=5)||!(ll>=1&&ll<=5))throw Error("Pick 1 to 5 stars for the home and the landlord");
  set("reviews",[...get("reviews",[]),{id:"rv"+uid(),listingId,landlordId:l.owner,tenantId:u.id,tenantName:(u.name||"").split(" ")[0],homeStars:h,landlordStars:ll,comment:String(comment||"").trim().slice(0,500),livedFrom:livedFrom||"",livedTo:livedTo||"",created:now()}]);
  notify(l.owner,"review_new",{},"#/l/"+listingId,{title:"New rating on "+l.title,body:`${h}★ for the home, ${ll}★ for you as landlord.`})},
 rating(rows,key){const n=rows.length;return{count:n,avg:n?Math.round(10*rows.reduce((a,r)=>a+r[key],0)/n)/10:0}},
 listingRating(lid){return DB.rating(DB.reviews(lid),"homeStars")},
 /** v8.6: stars per level (5 down to 1) for the ratings card. */
 ratingSpread(lid){const c=[0,0,0,0,0];DB.reviews(lid).forEach(r=>c[5-r.homeStars]++);return c},
 /** v8.6: the landlord edits what tenants must bring and the home's history, at any time after listing. */
 setListingDetails(lid,{criteria,pastTenants,lettingSince}){const me=DB.user(),l=listing(lid);if(!me||!l||(l.owner!==me.id&&!isStaffU(me)))throw Error("Only the landlord can edit this listing");
  const pt=pastTenants===""||pastTenants==null?null:Math.max(0,Math.floor(+pastTenants));const ys=lettingSince===""||lettingSince==null?null:Math.floor(+lettingSince);
  if(ys!=null&&(ys<1950||ys>new Date(now()).getFullYear()))throw Error("Enter the year you started letting it, for example 2018");
  upd(lid,{criteria:(criteria||[]).map(c=>String(c).trim()).filter(Boolean).slice(0,15),pastTenants:pt,lettingSince:ys,detailsEdited:now()})},
 landlordRating(ownerId){return DB.rating(get("reviews",[]).filter(r=>!r.hidden&&r.landlordId===ownerId),"landlordStars")},
 // People who have lived here through REZ: accepted applications plus anyone who left a rating.
 pastTenants(lid){const s=new Set(get("apps",[]).filter(a=>a.listingId===lid&&a.status==="Accepted").map(a=>a.tenant));get("reviews",[]).filter(r=>r.listingId===lid).forEach(r=>s.add(r.tenantId));return s.size},
 // Safety incidents (fire, break-in, flooding, structural damage, injury). Anyone signed in can report; REZ checks before it shows publicly.
 /** v8.6: a report that a listing doesn't match (photos, price, taken, place, scam). Goes to REZ admin, not WhatsApp. */
 reportListing({listingId,reason,details,contact}){if(!reason)throw Error("Choose what's wrong");const u=DB.user();
  set("lreports",[...get("lreports",[]),{id:"lr"+uid(),listingId,reason,details:String(details||"").trim().slice(0,600),contact:String(contact||"").trim().slice(0,80),reportedBy:u?u.id:null,status:"new",created:now()}])},
 listingReports:()=>get("lreports",[]).sort((a,b)=>b.created-a.created),
 setListingReportStatus(id,status){set("lreports",get("lreports",[]).map(r=>r.id===id?{...r,status,handledAt:now()}:r))},
 reportIncident({listingId,kind,when,details}){const u=DB.user();if(!u)throw Error("Sign in first");if(!kind||!String(details||"").trim())throw Error("Choose what happened and add a few details");
  set("incidents",[...get("incidents",[]),{id:"in"+uid(),listingId,kind,when:when||"",details:String(details).trim().slice(0,600),reportedBy:u.id,status:"reported",created:now()}])},
 incidents:(lid,{confirmedOnly}={})=>get("incidents",[]).filter(i=>(!lid||i.listingId===lid)&&(!confirmedOnly||i.status==="confirmed")).sort((a,b)=>b.created-a.created),
 setIncidentStatus(id,status){const me=DB.user();if(!isStaffU(me))throw Error("REZ staff only");set("incidents",get("incidents",[]).map(i=>i.id===id?{...i,status,reviewedBy:me.name,reviewedAt:now()}:i))},
 saveTenantProfile(p){DB.updateUser({profile:{...(DB.user()?.profile||{}),...p}})},
 // ----- acceptance -> notification (in-app now; email/SMS/WhatsApp at launch) -----
 acceptApplication(id,{viewingAt,note,dep}={}){const a=get("apps",[]).find(x=>x.id===id);if(!a)throw Error("Application not found");
  const seen=a.seen==="yes";if(!seen&&!viewingAt)throw Error("Propose a viewing date and time");
  let depAgreed=null;if(a.depOffer!=null){if(dep!=="offer"&&dep!=="keep")throw Error("Choose whether to agree to the lower deposit");depAgreed=dep==="offer"?a.depOffer:a.depAsked}
  set("apps",get("apps",[]).map(x=>x.id===id?{...x,status:"Accepted",acceptedAt:now(),viewingAt:seen?null:viewingAt,landlordNote:note||"",depAgreed}:x));
  const n=notifyApp({...a,viewingAt,landlordNote:note||"",depAgreed},seen?"application_accepted_pay":"application_accepted_viewing");
  if(depAgreed!=null){const line=depAgreed===a.depOffer?` The landlord agreed to a ${fmtK(depAgreed)} deposit.`:` The landlord kept the deposit at ${fmtK(depAgreed)}.`;set("notifs",get("notifs",[]).map(x=>x.id===n.id?{...x,body:(x.body||"")+line}:x));n.body=(n.body||"")+line}
  return n},
 declineApplication(id){const a=get("apps",[]).find(x=>x.id===id);DB.setAppStatus(id,"Declined");return notifyApp(a,"application_declined")},
 tplData,
 notifications:uid2=>get("notifs",[]).filter(n=>n.userId===(uid2||get("session"))).sort((a,b)=>b.created-a.created),
 unread:()=>DB.notifications().filter(n=>!n.read).length,
 markRead(id){set("notifs",get("notifs",[]).map(n=>n.id===id?{...n,read:true}:n))},
 markAllRead(){const s=get("session");set("notifs",get("notifs",[]).map(n=>n.userId===s?{...n,read:true}:n))},
 // ----- field agents (existing estate agents working for REZ as inspectors) -----
 agents:()=>users().filter(u=>u.role==="agent"&&u.agent),
 // v5: the agent profile is also the REZ inspector application (experience, optional licence, qualification documents).
 saveAgentProfile(p){const u=DB.user();if(!p.agreement&&!u.agent?.agreementAt)throw Error("Tick the agent agreement to continue");
  const prev=u.agent||{status:"pending"};const docs=p.docs||prev.docs||[];const yrs=p.experienceYears;
  if(yrs===""||yrs==null||isNaN(+yrs)||+yrs<0||+yrs>70)throw Error("Tell us how many years of property experience you have (0 is fine)");
  if(!docs.length)throw Error("Upload at least one qualification document (certificate, CV, licence or reference letter)");
  const ll=p.lat!=null?[+p.lat,+p.lng]:prev.lat!=null&&p.baseCity===prev.baseCity?[prev.lat,prev.lng]:CITYLL[p.baseCity]||CITYLL.Lusaka;
  const resubmit=prev.status==="rejected",status=resubmit?"pending":prev.status||"pending";
  const history=[...(prev.history||[]),{at:now(),event:!u.agent?"Application submitted":resubmit?"Application resubmitted":"Profile updated"}];
  DB.updateUser({role:"agent",name:p.name||u.name,phone:p.phone||u.phone,agent:{...prev,status,nrc:p.nrc||"",email:(p.email||u.email||"").trim(),experienceYears:+yrs,experience:(p.experience||"").trim(),licenceType:p.licenceType||"none",licenceNo:(p.licenceNo||"").trim(),docs,
   submittedAt:!u.agent||resubmit?now():prev.submittedAt||now(),reviewNote:resubmit?"":prev.reviewNote||"",history,
   areas:p.areas||[],areaText:p.areaText||"",availability:p.availability||[],baseCity:p.baseCity,lat:ll[0],lng:ll[1],locSource:p.lat!=null?"device":prev.locSource&&p.baseCity===prev.baseCity?prev.locSource:"city",agreementAt:prev.agreementAt||now(),agreementVersion:C.AGENT_AGREEMENT_VERSION}})},
 setAgentLocation(lat,lng){const u=DB.user();DB.updateUser({agent:{...u.agent,lat,lng,locSource:"device"}})},
 // v4 entry point kept: approve = review + certificate; anything else (suspended) also revokes the live certificate.
 approveAgent(id,status="approved"){if(status==="approved")return DB.reviewAgent(id,"approve");const me=staffOnly(id),u=userById(id);
  DB.updateUser({agent:{...u.agent,status,reviewedAt:now(),reviewedBy:me.name}},id);revokeCerts(id,`Inspector ${status} by ${me.name}`)},
 // ----- v5: REZ inspector review + certificates -----
 // Staff only, never your own application. approve -> status approved + a REZ Certified Inspector certificate; reject -> reason required.
 reviewAgent(id,decision,{note}={}){const me=staffOnly(id),u=userById(id);if(!u?.agent)throw Error("Application not found");
  const first=(u.name||"").split(" ")[0];
  if(decision==="reject"){if(!note||!String(note).trim())throw Error("Give the applicant a reason");
   DB.updateUser({agent:{...u.agent,status:"rejected",reviewNote:String(note).trim(),reviewedAt:now(),reviewedBy:me.name,history:[...(u.agent.history||[]),{at:now(),event:"Rejected: "+note}]}},id);revokeCerts(id,"Application rejected");
   notify(id,"inspector_application_rejected",{agent_name:first,reason:String(note).trim(),site_url:location.origin+location.pathname},"#/agent");return null}
  if(decision!=="approve")throw Error("Decision must be approve or reject");
  if(!(u.agent.docs||[]).length)throw Error("No qualification documents on this application");
  DB.updateUser({agent:{...u.agent,status:"approved",reviewNote:note||"",reviewedAt:now(),reviewedBy:me.name,history:[...(u.agent.history||[]),{at:now(),event:"Approved by "+me.name}]}},id);
  return issueCert(id,me)},
 issueCertificate(id){const me=staffOnly(id);if(userById(id)?.agent?.status!=="approved")throw Error("Approve the inspector before issuing a certificate");return issueCert(id,me)},
 certificates:()=>get("certs",[]),
 certificate:idOrNo=>get("certs",[]).find(c=>c.id===idOrNo||c.no===String(idOrNo||"").toUpperCase()),
 certFor:agentId=>get("certs",[]).filter(c=>c.agentId===agentId).sort((a,b)=>b.issued-a.issued)[0]||null,
 certStatus(c){if(!c)return"none";if(c.revoked)return"revoked";if(c.expires<=now())return"expired";return userById(c.agentId)?.agent?.status==="approved"?"valid":"suspended"},
 // Only approved inspectors with a valid certificate can take or report on tasks.
 canInspect(u){u=u||DB.user();return!!u&&u.agent?.status==="approved"&&DB.certStatus(DB.certFor(u.id))==="valid"},

 // ----- inspection tasks -----
 tasks:()=>{ensureTasks();return get("tasks",[])},
 task:id=>DB.tasks().find(t=>t.id===id),
 km,
 assignTask(tid,agentId,by){const a=userById(agentId);if(!DB.canInspect(a))throw Error("Only approved REZ inspectors with a valid certificate can take tasks");
  const t=updTask(tid,{status:"offered",agentId,assignedBy:by,offeredAt:now()});const l=listing(t.listingId);log(t.listingId,`Inspection task offered to field agent ${a.name}.`,by);
  notify(agentId,"agent_task_assigned",{agent_name:a.name,listing_title:l.title,address:`${l.address}, ${l.city}`,distance:km(a.agent,l).toFixed(1)+" km",commission:"K"+t.commission},"#/agent");return t},
 agentPay,
 acceptTask(tid,visitDate){const u=DB.user(),t=DB.task(tid);if(u&&u.agent&&t){const l=listing(t.listingId);if(l)updTask(tid,{commission:agentPay(u.agent,l).total})}if(!DB.canInspect(u))throw Error(u?.agent?.status==="approved"?"Your REZ inspector certificate isn't valid. Ask REZ to renew it.":"Only approved REZ inspectors can take tasks. Your application is waiting for REZ review.");
  if(listing(t.listingId)?.owner===u.id)throw Error("You can't inspect your own property");
  if(!(t.status==="open"||(t.status==="offered"&&t.agentId===u.id)))throw Error("This task is no longer available");if(!visitDate)throw Error("Pick a visit date");
  updTask(tid,{status:"accepted",agentId:u.id,acceptedAt:now(),visitDate});const l=listing(t.listingId);
  if(l.vstatus!=="verified")upd(t.listingId,{vstatus:"inspection_scheduled",inspection:{...(l.inspection||{}),scheduledFor:visitDate,inspector:u.name+" (REZ field agent)",agentId:u.id}});
  log(t.listingId,`Field agent ${u.name} accepted the inspection for ${visitDate}.`,u.name)},
 declineTask(tid){const t=DB.task(tid);updTask(tid,{status:"open",agentId:null,offeredAt:null});log(t.listingId,"Field agent declined the offered task; it is open again.")},
 submitReport(tid,r){const u=DB.user(),t=DB.task(tid);if(t.agentId!==u.id||t.status!=="accepted")throw Error("You can only report on a task you accepted");if(!DB.canInspect(u))throw Error("Only approved REZ inspectors with a valid certificate can submit reports");
  r={...r,certNo:DB.certFor(u.id)?.no||null,docs:r.docs||[]};
  if(!r.notes)throw Error("Add your notes");updTask(tid,{status:"submitted",report:{...r,submittedAt:now()}});log(t.listingId,`Field agent ${u.name} submitted an inspection report (recommends ${r.recommendation}).`,u.name)},
 reviewReport(tid,decision,{by,note}={}){const t=DB.task(tid);if(t.status!=="submitted")throw Error("No report to review");const a=userById(t.agentId);staffOnly(t.agentId);
  if(decision==="return"){updTask(tid,{status:"accepted",staffNote:note||"Please redo",returnedAt:now()});log(t.listingId,`Report sent back to ${a.name}: ${note||""}`,by);return}
  const r=t.report;DB.completeInspection(t.listingId,{result:r.recommendation==="pass"?"verified":"rejected",inspector:a.name+" (REZ field agent)",date:r.visitedAt||t.visitDate,notes:r.notes,photos:r.photos||[],checks:r.checks},true);
  updTask(tid,{status:"approved",reviewedBy:by,reviewedAt:now(),staffNote:note||""});
  const lst=listing(t.listingId),pp=agentPay(a.agent,lst);
  set("commissions",[...get("commissions",[]),{id:uid(),agentId:t.agentId,taskId:tid,listingId:t.listingId,amount:t.commission,points:pp.points,status:"pending",created:now()}]);
  addPoints(t.agentId,pp.points,"Inspection: "+(lst.title||""),{taskId:tid,listingId:t.listingId});
  log(t.listingId,`Report approved by ${by}. Commission owed to ${a.name}; payout pending.`,by)},
 commissions:aid=>get("commissions",[]).filter(c=>!aid||c.agentId===aid),
 // MOCK: records that a payout happened outside the site. No money moves; real payouts stay disabled until Boaz and the lawyer sign off.
 markCommissionPaid(id,{ref,by}){if(!ref)throw Error("Payout reference required");set("commissions",get("commissions",[]).map(c=>c.id===id?{...c,status:"paid",payoutRef:ref,paidAt:now(),paidBy:by,mock:true}:c))},
 // ----- v8: your details (full names, addresses, phones, WhatsApp, referees, ID front and back, photo) -----
 // Landlords and agents give 2 personal phone numbers; tenants 1 or 2. Everyone gives 1 WhatsApp number and 1 or 2 referees.
 // ID scans stay on this device: only the file names are saved, like the role application.
 saveKyc(k){const u=DB.user();if(!u)throw Error("Sign in first");const t=s=>String(s||"").trim();
  const phones=(k.phones||[]).map(t).filter(Boolean),refs=(k.referees||[]).map(r=>({name:t(r.name),phone:t(r.phone)})).filter(r=>r.name||r.phone);
  if(refs.some(r=>!r.name||!r.phone))throw Error("Give each referee a name and a phone number");
  const kyc={...(u.kyc||{}),fullName:t(k.fullName),address1:t(k.address1),address2:t(k.address2),phones:phones.slice(0,2),whatsapp:t(k.whatsapp),referees:refs.slice(0,2),
   idType:k.idType==="passport"?"passport":"nrc",idNumber:t(k.idNumber),idFront:k.idFront||(u.kyc||{}).idFront||"",idBack:k.idBack||(u.kyc||{}).idBack||"",updated:now()};
  DB.updateUser({kyc,name:kyc.fullName||u.name,phone:phones[0]||u.phone||"",...(k.photo?{photo:k.photo}:{})});return kyc},
 /** What is still missing from someone's details for a role. Empty list = complete. */
 kycMissing(u,role){u=u||DB.user();if(!u)return["Sign in"];const k=u.kyc||{},m=[];const two=role==="landlord"||role==="agent";
  if(!k.fullName||k.fullName.split(/\s+/).length<2)m.push("Full names (first and last)");
  if(!k.address1)m.push("Primary address");if(!k.address2)m.push("Secondary address");
  const ph=(k.phones||[]).filter(Boolean);if(ph.length<(two?2:1))m.push(two?"2 personal phone numbers":"A personal phone number");
  if(!k.whatsapp)m.push("WhatsApp number");if(!(k.referees||[]).length)m.push("At least 1 referee");
  if(!k.idNumber)m.push((k.idType==="passport"?"Passport":"NRC")+" number");if(!k.idFront||!k.idBack)m.push("Photos of the ID, front and back");
  if(!u.photo)m.push("Your photo");if(u.emailVerified===false)m.push("Confirmed email");return m},
 // ----- v8: landlord tools -----
 // Visits: someone opened directions to the home or booked a viewing with the landlord.
 trackVisit(id,kind){set("visits",[...get("visits",[]).slice(-3000),{id,kind,at:now()}])},
 visits:id=>get("visits",[]).filter(v=>v.id===id).length+get("apps",[]).filter(a=>a.listingId===id&&a.viewingAt).length,
 // Boarding house register: owner and REZ only. At least 2 emergency contacts (guardians preferred); every number different.
 occupants:lid=>{const me=DB.user(),l=listing(lid);if(!me||!l||(l.owner!==me.id&&!isStaffU(me)))return[];return get("occupants",[]).filter(o=>o.listingId===lid)},
 addOccupant(lid,o){const me=DB.user(),l=listing(lid);if(!me||!l||(l.owner!==me.id&&!isStaffU(me)))throw Error("Only the landlord can add occupants");const t=s=>String(s||"").trim(),dig=s=>t(s).replace(/\D/g,"").replace(/^260/,"0");
  const em=(o.emergency||[]).map(e=>({name:t(e.name),relation:t(e.relation),phone:t(e.phone)})).filter(e=>e.name||e.phone);
  if(!t(o.name))throw Error("Add the occupant's full name");if(!t(o.nrc))throw Error("Add the occupant's NRC number");if(!t(o.whatsapp))throw Error("Add the occupant's WhatsApp number");
  if(em.length<2||em.some(e=>!e.name||!e.phone))throw Error("Add at least 2 emergency contacts, each with a name and number");
  const nums=[o.whatsapp,...em.map(e=>e.phone)].map(dig);if(new Set(nums).size!==nums.length)throw Error("Each phone number must be different");
  const n={id:"oc"+uid(),listingId:lid,name:t(o.name),nrc:t(o.nrc),whatsapp:t(o.whatsapp),room:t(o.room),emergency:em,added:now(),addedBy:me.id};set("occupants",[...get("occupants",[]),n]);return n},
 removeOccupant(id){const o=get("occupants",[]).find(x=>x.id===id);if(!o)return;const me=DB.user(),l=listing(o.listingId);if(!me||!l||(l.owner!==me.id&&!isStaffU(me)))throw Error("Only the landlord can change the register");set("occupants",get("occupants",[]).filter(x=>x.id!==id))},
 // ----- v8: agent referral codes, targets and points -----
 pointsCfg, setPointsCfg(c){staffOnly();const n=x=>Math.max(0,Math.round(+x||0));set("pointsCfg",{inspection:{small:n(c.small),medium:n(c.medium),large:n(c.large)},freeKm:n(c.freeKm),perKm:n(c.perKm),maxTravel:n(c.maxTravel),referral:n(c.referral),kwachaPerPoint:n(c.kwachaPerPoint)})},
 points:aid=>get("points",[]).filter(p=>!aid||p.agentId===aid).sort((a,b)=>b.at-a.at),
 pointsTotal:aid=>get("points",[]).filter(p=>p.agentId===aid).reduce((a,p)=>a+p.pts,0),
 addPoints(aid,pts,reason){staffOnly(aid);addPoints(aid,Math.round(+pts||0),reason||"Adjusted by REZ")},
 /** One unique code per new listing. The agent gives it to the landlord (or shows the QR); the landlord enters it on the listing. */
 newReferral(note){const u=DB.user();if(!u||!(u.roles||[]).includes("agent"))throw Error("Only REZ agents have referral codes");const rs=get("referrals",[]);let code;
  do{code="RZ-"+Math.random().toString(36).slice(2,7).toUpperCase()}while(rs.some(r=>r.code===code));const r={code,agentId:u.id,note:String(note||"").trim().slice(0,80),created:now(),listingId:null,usedAt:null,credited:null};set("referrals",[...rs,r]);return r},
 referrals:aid=>get("referrals",[]).filter(r=>!aid||r.agentId===aid).sort((a,b)=>b.created-a.created),
 referral:code=>get("referrals",[]).find(r=>r.code===String(code||"").trim().toUpperCase()),
 useReferral(code,lid){const rs=get("referrals",[]),r=rs.find(x=>x.code===String(code||"").trim().toUpperCase());if(!r)throw Error("That referral code isn't valid");if(r.listingId&&r.listingId!==lid)throw Error("That referral code was already used on another listing");
  if(listing(lid)&&listing(lid).owner===r.agentId)throw Error("Agents can't use their own code on their own listing");r.listingId=lid;r.usedAt=now();set("referrals",rs);upd(lid,{refCode:r.code});return r},
 targets:aid=>get("targets",[]).filter(t=>!aid||t.agentId===aid||t.agentId==="all").sort((a,b)=>(a.due||"").localeCompare(b.due||"")),
 setTarget(t){const me=staffOnly();const n={id:t.id||"tg"+uid(),agentId:t.agentId||"all",title:String(t.title||"").trim(),kind:t.kind||"custom",goal:Math.max(1,+t.goal||1),due:t.due||"",points:Math.max(0,+t.points||0),created:now(),by:me.name,done:{}};
  if(!n.title)throw Error("Give the target a name");set("targets",[...get("targets",[]).filter(x=>x.id!==n.id),n]);(n.agentId==="all"?DB.agents().map(a=>a.id):[n.agentId]).forEach(id=>notify(id,"target_new",{},"#/account?role=agent",{title:"New target from REZ",body:n.title}));return n},
 removeTarget(id){staffOnly();set("targets",get("targets",[]).filter(t=>t.id!==id))},
 /** Progress counts work done since the target was set: approved inspections, referred listings, or the agent's own tick for custom targets. */
 targetProgress(t,aid){const since=t.created||0;if(t.kind==="inspections")return get("tasks",[]).filter(x=>x.agentId===aid&&x.status==="approved"&&(x.reviewedAt||0)>=since).length;
  if(t.kind==="referrals")return get("referrals",[]).filter(r=>r.agentId===aid&&r.usedAt&&r.usedAt>=since).length;return(t.done||{})[aid]?t.goal:0},
 markTargetDone(id){const u=DB.user();const ts=get("targets",[]),t=ts.find(x=>x.id===id);if(!t||!u)throw Error("Target not found");t.done=t.done||{};t.done[u.id]={at:now(),status:"claimed"};set("targets",ts);
  users().filter(isStaffU).forEach(s=>notify(s.id,"target_claimed",{},"#/admin",{title:u.name+" marked a target done",body:t.title}))},
 confirmTarget(id,aid,ok){const me=staffOnly(aid);const ts=get("targets",[]),t=ts.find(x=>x.id===id);if(!t||!(t.done||{})[aid])throw Error("Nothing to confirm");
  if(ok){t.done[aid]={...t.done[aid],status:"confirmed",by:me.name,on:now()};if(t.points)addPoints(aid,t.points,"Target met: "+t.title,{targetId:id})}else delete t.done[aid];set("targets",ts);
  notify(aid,"target_"+(ok?"ok":"no"),{},"#/account?role=agent",{title:ok?"Target confirmed":"Target sent back",body:t.title+(ok&&t.points?` · ${t.points} points`:"")})},
 // ----- v8: admin: people, locks, accounts, listing removal, rating replies -----
 lockUser(id,reason){const me=staffOnly(id);if(!String(reason||"").trim())throw Error("Give a reason");DB.updateUser({locked:true,lockReason:String(reason).trim(),lockedAt:now(),lockedBy:me.name},id)},
 unlockUser(id){staffOnly(id);DB.updateUser({locked:false,lockReason:"",unlockedAt:now()},id)},
 /** Admin opens an account without a password. The person claims it by signing up with the same email. */
 createUser({name,email,phone,role}){const me=staffOnly();email=String(email||"").trim().toLowerCase();if(!String(name||"").trim()||!/^\S+@\S+\.\S+$/.test(email))throw Error("Add a name and a valid email");
  if(users().some(u=>(u.email||"").toLowerCase()===email))throw Error("Someone already uses that email");const roles=role&&role!=="tenant"?["tenant",role]:["tenant"];
  const u={id:uid(),name:String(name).trim(),email,password:"",phone:String(phone||"").trim(),role:role||"tenant",roles,createdByAdmin:true,createdBy:me.name,emailVerified:false,verifyCode:null,plan:"starter",subPaidUntil:0,saved:[],trips:[],meets:{},created:now()};
  if(role==="agent")u.agent={status:"approved",email,docs:[],baseCity:"Lusaka",areas:["Lusaka"],availability:[],lat:CITYLL.Lusaka[0],lng:CITYLL.Lusaka[1],locSource:"city",agreementVersion:C.AGENT_AGREEMENT_VERSION,reviewedAt:now(),reviewedBy:me.name,kit:{status:"to_collect",items:C.AGENT_KIT||[]}};
  set("users",[...users(),u]);if(role==="agent")try{issueCert(u.id,me)}catch(e){}return u},
 removeListing(id,reason){const me=staffOnly();if(!String(reason||"").trim())throw Error("Tell the landlord why");const l=listing(id);if(!l||l.sample)throw Error("Sample listings can't be removed");
  upd(id,{removed:true,removedReason:String(reason).trim(),removedAt:now(),removedBy:me.name});log(id,"Removed by REZ: "+reason,me.name);
  notify(l.owner,"listing_removed",{},"#/account?role=landlord",{title:"REZ removed "+l.title,body:String(reason).trim()})},
 restoreListing(id){const me=staffOnly();upd(id,{removed:false,removedReason:""});log(id,"Restored by REZ",me.name)},
 reviewsAll:()=>get("reviews",[]).sort((a,b)=>b.created-a.created),
 replyReview(id,text){const me=staffOnly();set("reviews",get("reviews",[]).map(r=>r.id===id?{...r,reply:String(text||"").trim().slice(0,400),replyBy:"REZ",replyAt:now()}:r))},
 hideReview(id,hide){staffOnly();set("reviews",get("reviews",[]).map(r=>r.id===id?{...r,hidden:!!hide}:r))},
 advanceClock(days){set("clock",get("clock",0)+days*DAY)}, resetClock(){set("clock",0)}, clockOffset:()=>get("clock",0)
};
return DB})();
