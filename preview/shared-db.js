// REZ Homes preview only: keeps the preview's data in one shared online database (Supabase), so every device and
// every account sees the same listings, applications and reviews. Each record is one row in the rez_rows table, and
// photos go to the rez-photos storage bucket. Loaded before data.js. Accounts sign in through Supabase Auth: the four
// demo accounts (first password typed becomes theirs) and email sign-ups (confirmed by an emailed link). Only the demo
// accounts and listed testers see everything; everyone else sees listings and reviews, their own rows and rows about them,
// and can change only what is theirs (the database's rules decide). The live site never loads this file.
(function(){
 const C=window.REZ_CONFIG||{},S=C.SHARED_DB;if(!S||!S.url||!S.key)return;
 const P=C.STORAGE_PREFIX||"rez_",AUTH="rezsh__auth",SNAP="rezsh__snap",BUCKET="rez-photos";
 const DEMO=["admin@demo.rezhomes","tenant@demo.rezhomes","landlord@demo.rezhomes","agent@demo.rezhomes"];
 // Shared records. "session" and "lastViewed" stay on this device.
 const COLS=["users","listings","apps","reviews","certs","tasks","referrals","targets","notifs","payments","occupants","commissions","points",
  "lreports","incidents","clock","visits","views","viewlog","enquiries","boostOffers","roleApps","pointsCfg"];
 const LS=(()=>{try{localStorage.setItem("rezsh__t","1");localStorage.removeItem("rezsh__t");return localStorage}catch(e){return null}})();
 if(!LS)return;
 const jget=(k,d)=>{try{const v=LS.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},jset=(k,v)=>LS.setItem(k,JSON.stringify(v));
 const tell=m=>{try{window.toast&&window.toast(m)}catch(e){}};
 const back=()=>location.origin+location.pathname; // where emailed links come back to
 // Passwords never go online: accounts sign in through Supabase.
 const clean=(col,x)=>{if(col!=="users"||!x||typeof x!=="object")return x;const y={};for(const k in x)if(!/^(password|pw|reset|verifyCode|kyc$)/i.test(k))y[k]=x[k];return y};
 // ID details (NRC or passport, addresses, referees) go in a separate private row that only the person and REZ staff can read.
 const kycRows=v=>Array.isArray(v)?v.filter(u=>u&&u.id!=null&&u.kyc&&u.email).map((u,i)=>({collection:"userkyc",id:String(u.id),pos:i,data:{email:String(u.email).toLowerCase(),kyc:u.kyc}})):[];
 const toRows=(col,v)=>{
  if(Array.isArray(v)&&v.length&&v.every(x=>x&&typeof x==="object"&&x.id!=null)&&new Set(v.map(x=>String(x.id))).size===v.length)
   return v.map((x,i)=>({collection:col,id:String(x.id),pos:i,data:clean(col,x)}));
  return v==null?[]:[{collection:col,id:"_value",pos:0,data:v}]};
 const fromRows=rows=>{if(rows.length===1&&rows[0].id==="_value")return rows[0].data;return rows.sort((a,b)=>a.pos-b.pos).map(r=>r.data)};
 const auth=()=>jget(AUTH,null),setAuth=a=>a?jset(AUTH,a):LS.removeItem(AUTH);
 const H=t=>({apikey:S.key,Authorization:"Bearer "+(t||S.key),"Content-Type":"application/json"});
 const decode=t=>{try{return JSON.parse(decodeURIComponent(escape(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))))}catch(e){return{}}};
 const keep=(j,tester)=>({token:j.access_token,refresh:j.refresh_token,exp:Date.now()+((+j.expires_in||3600)-60)*1000,
  email:String((j.user&&j.user.email)||decode(j.access_token).email||"").toLowerCase(),name:((j.user&&j.user.user_metadata)||decode(j.access_token).user_metadata||{}).name||"",tester:!!tester});
 const canWrite=()=>!!auth();

 // ---- talking to Supabase ----
 function xhr(method,url,headers,body){const r=new XMLHttpRequest();r.open(method,url,false);for(const k in headers)r.setRequestHeader(k,headers[k]);r.send(body||null);return r}
 function refreshSync(){const a=auth();if(!a)return null;if(a.exp>Date.now())return a;
  try{const r=xhr("POST",S.url+"/auth/v1/token?grant_type=refresh_token",H(),JSON.stringify({refresh_token:a.refresh}));
   if(r.status===200){const n=keep(JSON.parse(r.responseText),a.tester);setAuth(n);return n}}catch(e){}
  setAuth(null);return null}
 async function token(){const a=auth();if(!a)return null;if(a.exp>Date.now())return a.token;
  try{const r=await fetch(S.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:H(),body:JSON.stringify({refresh_token:a.refresh})});
   if(r.ok){const n=keep(await r.json(),a.tester);setAuth(n);return n.token}}catch(e){return a.token}
  setAuth(null);return null}
 const testerSync=t=>{try{const r=xhr("POST",S.url+"/rest/v1/rpc/rez_am_tester",H(t),"{}");return r.status===200&&JSON.parse(r.responseText)===true}catch(e){return false}};
 const testerAsync=async t=>{try{const r=await fetch(S.url+"/rest/v1/rpc/rez_am_tester",{method:"POST",headers:H(t),body:"{}"});return r.ok&&(await r.json())===true}catch(e){return false}};
 const SEL="/rest/v1/rez_rows?select=collection,id,pos,data&order=collection,pos";
 function pullSync(t){const all=[];for(let from=0;;from+=1000){const r=xhr("GET",S.url+SEL,{...H(t),Range:from+"-"+(from+999)});
   if(r.status>=300)throw Error("pull "+r.status);const b=JSON.parse(r.responseText);all.push(...b);if(b.length<1000)break}return all}
 async function pullAsync(t){const all=[];for(let from=0;;from+=1000){const r=await fetch(S.url+SEL,{headers:{...H(t),Range:from+"-"+(from+999)}});
   if(!r.ok)throw Error("pull "+r.status);const b=await r.json();all.push(...b);if(b.length<1000)break}return all}

 // Write what came from the database into this browser. Returns true when anything changed.
 function apply(rows){const by={};rows.forEach(r=>(by[r.collection]=by[r.collection]||[]).push(r));
  const snap={};let changed=false;
  const kyc={};(by.userkyc||[]).forEach(r=>{kyc[r.id]=r.data&&r.data.kyc});snap.userkyc={};(by.userkyc||[]).forEach(r=>snap.userkyc[r.id]=JSON.stringify(r.data));
  COLS.forEach(col=>{const k=P+col,cur=LS.getItem(k);
   if(by[col]){snap[col]={};by[col].forEach(r=>snap[col][r.id]=JSON.stringify(r.data));
    let v=fromRows(by[col]);if(col==="users"&&Array.isArray(v))v=v.map(u=>kyc[u.id]?{...u,kyc:kyc[u.id]}:u);
    const s=JSON.stringify(v);if(cur!==s){LS.setItem(k,s);changed=true}}
   else if(cur!=null){LS.removeItem(k);changed=true}});
  jset(SNAP,snap);return changed}

 // ---- photos: a photo picked on a phone is kept as text in the record until it is saved here, then swapped for its online address ----
 const PHOTO=/^data:image\/(jpeg|png|webp);base64,/;
 const hex=async s=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,24)};
 const blobOf=d=>{const i=d.indexOf(","),bin=atob(d.slice(i+1)),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);return new Blob([u],{type:d.slice(5,d.indexOf(";"))})};
 async function upload(t,col,d){const type=d.slice(5,d.indexOf(";")),ext=type.split("/")[1].replace("jpeg","jpg");
  const path=col+"/"+(await hex(d))+"."+ext;
  const r=await fetch(S.url+"/storage/v1/object/"+BUCKET+"/"+path,{method:"POST",headers:{apikey:S.key,Authorization:"Bearer "+t,"Content-Type":type},body:blobOf(d)});
  if(!r.ok){const why=await r.text().catch(()=>"");if(!(r.status===409||/exists|uplicate/i.test(why)))throw Error("photo "+r.status)}
  return S.url+"/storage/v1/object/public/"+BUCKET+"/"+path}
 // Walks a record and uploads every photo still kept as text. Returns the record with online addresses.
 async function swapPhotos(t,col,v){let n=0;const walk=async x=>{
   if(typeof x==="string")return PHOTO.test(x)&&x.length>800?(n++,await upload(t,col,x)):x;
   if(Array.isArray(x)){const o=[];for(const y of x)o.push(await walk(y));return o}
   if(x&&typeof x==="object"){const o={};for(const k in x)o[k]=await walk(x[k]);return o}
   return x};
  const out=await walk(v);return{out,n}}

 const pending=new Set();let timer=null,warned=false,busy=false;
 function schedule(){clearTimeout(timer);timer=setTimeout(push,700)}
 async function push(){if(busy){schedule();return}if(!canWrite()){pending.clear();return}const t=await token();if(!t||!pending.size)return;busy=true;
  const cols=[...pending];pending.clear();const snap=jget(SNAP,{});
  let refused=0;
  try{for(const col of cols){let v=jget(P+col,null);
    const sw=await swapPhotos(t,col,v);
    if(sw.n){const cur=LS.getItem(P+col);if(cur===JSON.stringify(v)){v=sw.out;LS.setItem(P+col,JSON.stringify(v))}else{pending.add(col);continue}}
    const sets=[[col,toRows(col,v)]];if(col==="users")sets.push(["userkyc",kycRows(v)]);
    for(const [sc,rows] of sets){const old=snap[sc]||{},seen={};
     rows.forEach(r=>seen[r.id]=1);
     const gone=sc==="userkyc"?[]:Object.keys(old).filter(id=>!seen[id]);
     const changedRows=rows.filter(r=>old[r.id]!==JSON.stringify(r.data));
     const save=list=>fetch(S.url+"/rest/v1/rez_rows?on_conflict=collection,id",{method:"POST",headers:{...H(t),Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(list)});
     if(changedRows.length){const r=await save(changedRows);
      if(r.status===401||r.status===403){for(const row of changedRows){const r1=await save([row]);if(r1.status===401||r1.status===403){refused++;continue}if(!r1.ok)throw Error("save "+r1.status)}}
      else if(!r.ok)throw Error("save "+r.status)}
     if(gone.length){const list=gone.map(id=>'"'+id.replace(/"/g,'\\"')+'"').join(",");
      const r=await fetch(S.url+"/rest/v1/rez_rows?collection=eq."+encodeURIComponent(sc)+"&id=in.("+encodeURIComponent(list)+")",{method:"DELETE",headers:H(t)});
      if(!r.ok)throw Error("remove "+r.status)}
     snap[sc]={};rows.forEach(r=>snap[sc][r.id]=JSON.stringify(r.data))}}
   jset(SNAP,snap);if(pending.size)schedule();
   // Something belonged to another account: show what the database holds again.
   if(refused){tell("Some changes weren't saved because they belong to another account.");try{const rows=await pullAsync(t);if(apply(rows)&&typeof window.route==="function")window.route(true)}catch(e){}}}
  catch(e){cols.forEach(c=>pending.add(c));if(!warned){warned=true;tell("Couldn't save to the shared database. Retrying.")}setTimeout(schedule,5000)}
  finally{busy=false}}
 function pushAll(){COLS.forEach(c=>{if(LS.getItem(P+c)!=null)pending.add(c)});schedule()}

 // ---- coming back from an emailed link (confirm email, or reset password) ----
 let afterLink=null,linkError=null;
 (function(){const h=location.hash||"";if(h.indexOf("access_token=")<0&&h.indexOf("error_description=")<0)return;
  const q=new URLSearchParams(h.replace(/^#\/?/,""));
  if(q.get("error_description")){linkError=q.get("error_description").replace(/\+/g," ")}
  else if(q.get("access_token")){const t=q.get("access_token");setAuth(keep({access_token:t,refresh_token:q.get("refresh_token"),expires_in:q.get("expires_in")},testerSync(t)));afterLink=q.get("type")||"signup"}
  try{history.replaceState(history.state,"",location.pathname+location.search+(afterLink==="recovery"?"#/account":"#/"))}catch(e){location.hash="#/"}})();

 // ---- first load: if signed in, read the shared data before the app starts ----
 let ready=false;
 try{const a=refreshSync();const rows=pullSync(a?a.token:null);
  if(rows.length){apply(rows);ready=true}else if(a&&a.tester){jset(SNAP,{});ready="empty"}}catch(e){}

 window.REZ_SYNC={changed(k,s){if(!canWrite())return;if(k.indexOf(P)!==0)return;const col=k.slice(P.length);if(COLS.indexOf(col)<0)return;pending.add(col);schedule()}};
 const net=()=>Error("Can't reach the shared database. Check your connection and try again.");
 window.REZ_SHARED={
  on:true,demoEmails:DEMO.slice(),
  email:()=>(auth()||{}).email||null,
  name:()=>(auth()||{}).name||"",
  canSave:canWrite,
  /** {type:"signup"|"recovery"|null, error} when this page was opened from an emailed link; read once by the app. */
  takeLink(){const x={type:afterLink,error:linkError};afterLink=null;linkError=null;return x},
  tableLink:"https://supabase.com/dashboard/project/"+S.ref+"/editor",
  /** Signs in through Supabase. A demo account nobody has used yet takes the password typed now. */
  async signIn(email,password){email=String(email||"").trim().toLowerCase();password=String(password||"");
   if(password.length<8)throw Error("Use at least 8 characters.");
   const demo=DEMO.indexOf(email)>=0;
   const tryIn=()=>fetch(S.url+"/auth/v1/token?grant_type=password",{method:"POST",headers:H(),body:JSON.stringify({email,password})});
   let r;try{r=await tryIn()}catch(e){throw net()}
   if(!r.ok){let why="";try{const j=await r.clone().json();why=String(j.error_code||j.msg||j.error_description||"")}catch(e){}
    if(!demo){if(/not.?confirmed/i.test(why))throw Error("Confirm your email first: open the link we sent you.");
     throw Error("That email and password don't match an account. Check them, or tap Forgot password.")}
    let c;try{c=await fetch(S.url+"/functions/v1/rez-demo-claim",{method:"POST",headers:H(),body:JSON.stringify({email,password})})}catch(e){throw net()}
    if(c.status===409)throw Error("That password doesn't match this demo account. Ask Claude to reset it if you've forgotten it.");
    if(!c.ok)throw Error("Couldn't set up this demo account just now. Try again in a minute.");
    r=await tryIn();if(!r.ok)throw Error("Couldn't sign in just now. Try again in a minute.")}
   const j=await r.json(),tester=await testerAsync(j.access_token),a=keep(j,tester);setAuth(a);
   const rows=await pullAsync(a.token);
   if(rows.length||!tester){apply(rows);return{email:a.email,fresh:false,tester}}
   jset(SNAP,{});pushAll();return{email:a.email,fresh:true,tester:true}},
  /** Email sign-up. Supabase emails a confirmation link that opens this page signed in. */
  async signUp({name,email,password}){email=String(email||"").trim().toLowerCase();
   if(DEMO.indexOf(email)>=0)throw Error("That's a demo account: use Sign in instead.");
   let r;try{r=await fetch(S.url+"/auth/v1/signup?redirect_to="+encodeURIComponent(back()),{method:"POST",headers:H(),body:JSON.stringify({email,password:String(password||""),data:{name:String(name||"").trim()}})})}catch(e){throw net()}
   const j=await r.json().catch(()=>({}));
   if(!r.ok){const m=String(j.msg||j.error_description||j.message||j.error_code||"");
    if(/registered|exists/i.test(m))throw Error("An account with this email already exists. Sign in, or tap Forgot password.");
    if(/rate|limit|sending|email/i.test(m))throw Error("We couldn't send the confirmation email just now. Try again later.");
    if(/password/i.test(m))throw Error("Choose a stronger password: at least 8 characters.");
    throw Error("Couldn't create the account just now. Try again in a minute.")}
   if(j.access_token){const tester=await testerAsync(j.access_token);setAuth(keep(j,tester));return{confirmed:true,email}}
   return{confirmed:false,email}},
  /** Emails a link that opens this page to set a new password. */
  async recover(email){email=String(email||"").trim().toLowerCase();if(!email)throw Error("Type your email first.");
   if(DEMO.indexOf(email)>=0)throw Error("Demo account passwords can't be reset by email. Ask Claude to reset it.");
   let r;try{r=await fetch(S.url+"/auth/v1/recover?redirect_to="+encodeURIComponent(back()),{method:"POST",headers:H(),body:JSON.stringify({email})})}catch(e){throw net()}
   if(r.status===429)throw Error("A reset email was sent a moment ago. Wait a minute, then try again.");
   if(!r.ok)throw Error("We couldn't send the reset email just now. Try again later.");
   return true},
  signOut(){const a=auth();setAuth(null);LS.removeItem(SNAP);
   // keep only what a signed-out visitor may see on this device
   COLS.forEach(c=>{if(["listings","reviews","pointsCfg","clock"].indexOf(c)<0)LS.removeItem(P+c)});
   if(a)fetch(S.url+"/auth/v1/logout",{method:"POST",headers:H(a.token)}).catch(()=>{})},
  async changePassword(pw){const t=await token();if(!t)throw Error("Sign in again first.");
   const r=await fetch(S.url+"/auth/v1/user",{method:"PUT",headers:H(t),body:JSON.stringify({password:String(pw)})});
   if(!r.ok){let m="";try{m=(await r.json()).msg||""}catch(e){}throw Error(/same/i.test(m)?"That's already the password for this account.":"Couldn't change the password just now. Try again.")}},
  /** After the app has added anything missing (sample listings, demo people), save it all once. */
  firstSave(){pushAll()}
 };
 if(ready==="empty")setTimeout(pushAll,0);
 // Coming back to the tab picks up changes made on other devices or in the Supabase table editor.
 document.addEventListener("visibilitychange",async()=>{if(document.visibilityState!=="visible"||pending.size||busy)return;const t=await token();
  try{const rows=await pullAsync(t);if(rows.length&&apply(rows)&&typeof window.route==="function")window.route(true)}catch(e){}});
})();
