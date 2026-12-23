// REZ Homes preview only: keeps the preview's data in one shared online database (Supabase), so every device and
// every demo account sees the same listings, applications and reviews. Each record is one row in the rez_rows table.
// Loaded before data.js. Only the four demo accounts can read or change the rows. The live site never loads this file.
(function(){
 const C=window.REZ_CONFIG||{},S=C.SHARED_DB;if(!S||!S.url||!S.key)return;
 const P=C.STORAGE_PREFIX||"rez_",AUTH="rezsh__auth",SNAP="rezsh__snap";
 const DEMO=["admin@demo.rezhomes","tenant@demo.rezhomes","landlord@demo.rezhomes","agent@demo.rezhomes"];
 // Shared records. "session" and "lastViewed" stay on this device.
 const COLS=["users","listings","apps","reviews","certs","tasks","referrals","targets","notifs","payments","occupants","commissions","points",
  "lreports","incidents","clock","visits","views","viewlog","enquiries","boostOffers","roleApps","pointsCfg"];
 const LS=(()=>{try{localStorage.setItem("rezsh__t","1");localStorage.removeItem("rezsh__t");return localStorage}catch(e){return null}})();
 if(!LS)return;
 const jget=(k,d)=>{try{const v=LS.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},jset=(k,v)=>LS.setItem(k,JSON.stringify(v));
 const tell=m=>{try{window.toast&&window.toast(m)}catch(e){}};
 // Passwords never go online: accounts sign in through Supabase.
 const clean=(col,x)=>{if(col!=="users"||!x||typeof x!=="object")return x;const y={};for(const k in x)if(!/^(password|pw|reset)/i.test(k))y[k]=x[k];return y};
 const toRows=(col,v)=>{
  if(Array.isArray(v)&&v.length&&v.every(x=>x&&typeof x==="object"&&x.id!=null)&&new Set(v.map(x=>String(x.id))).size===v.length)
   return v.map((x,i)=>({collection:col,id:String(x.id),pos:i,data:clean(col,x)}));
  return v==null?[]:[{collection:col,id:"_value",pos:0,data:v}]};
 const fromRows=rows=>{if(rows.length===1&&rows[0].id==="_value")return rows[0].data;return rows.sort((a,b)=>a.pos-b.pos).map(r=>r.data)};
 const auth=()=>jget(AUTH,null),setAuth=a=>a?jset(AUTH,a):LS.removeItem(AUTH);
 const H=t=>({apikey:S.key,Authorization:"Bearer "+(t||S.key),"Content-Type":"application/json"});
 const decode=t=>{try{return JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))}catch(e){return{}}};
 const keep=j=>({token:j.access_token,refresh:j.refresh_token,exp:Date.now()+((j.expires_in||3600)-60)*1000,email:(j.user&&j.user.email)||decode(j.access_token).email});

 // ---- talking to Supabase ----
 function xhr(method,url,headers,body){const r=new XMLHttpRequest();r.open(method,url,false);for(const k in headers)r.setRequestHeader(k,headers[k]);r.send(body||null);return r}
 function refreshSync(){const a=auth();if(!a)return null;if(a.exp>Date.now())return a;
  try{const r=xhr("POST",S.url+"/auth/v1/token?grant_type=refresh_token",H(),JSON.stringify({refresh_token:a.refresh}));
   if(r.status===200){const n=keep(JSON.parse(r.responseText));setAuth(n);return n}}catch(e){}
  setAuth(null);return null}
 async function token(){const a=auth();if(!a)return null;if(a.exp>Date.now())return a.token;
  try{const r=await fetch(S.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:H(),body:JSON.stringify({refresh_token:a.refresh})});
   if(r.ok){const n=keep(await r.json());setAuth(n);return n.token}}catch(e){return a.token}
  setAuth(null);return null}
 const SEL="/rest/v1/rez_rows?select=collection,id,pos,data&order=collection,pos";
 function pullSync(t){const all=[];for(let from=0;;from+=1000){const r=xhr("GET",S.url+SEL,{...H(t),Range:from+"-"+(from+999)});
   if(r.status>=300)throw Error("pull "+r.status);const b=JSON.parse(r.responseText);all.push(...b);if(b.length<1000)break}return all}
 async function pullAsync(t){const all=[];for(let from=0;;from+=1000){const r=await fetch(S.url+SEL,{headers:{...H(t),Range:from+"-"+(from+999)}});
   if(!r.ok)throw Error("pull "+r.status);const b=await r.json();all.push(...b);if(b.length<1000)break}return all}

 // Write what came from the database into this browser. Returns true when anything changed.
 function apply(rows){const by={};rows.forEach(r=>(by[r.collection]=by[r.collection]||[]).push(r));
  const snap={};let changed=false;
  COLS.forEach(col=>{const k=P+col,cur=LS.getItem(k);
   if(by[col]){snap[col]={};by[col].forEach(r=>snap[col][r.id]=JSON.stringify(r.data));
    const v=fromRows(by[col]);
    const s=JSON.stringify(v);if(cur!==s){LS.setItem(k,s);changed=true}}
   else if(cur!=null){LS.removeItem(k);changed=true}});
  jset(SNAP,snap);return changed}

 const pending=new Set();let timer=null,warned=false,busy=false;
 function schedule(){clearTimeout(timer);timer=setTimeout(push,700)}
 async function push(){if(busy){schedule();return}const t=await token();if(!t||!pending.size)return;busy=true;
  const cols=[...pending];pending.clear();const snap=jget(SNAP,{});
  try{for(const col of cols){const v=jget(P+col,null),rows=toRows(col,v),old=snap[col]||{},seen={};
    rows.forEach(r=>seen[r.id]=1);
    const gone=Object.keys(old).filter(id=>!seen[id]);
    const changedRows=rows.filter(r=>old[r.id]!==JSON.stringify(r.data));
    if(changedRows.length){const r=await fetch(S.url+"/rest/v1/rez_rows?on_conflict=collection,id",{method:"POST",
      headers:{...H(t),Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(changedRows)});if(!r.ok)throw Error("save "+r.status)}
    if(gone.length){const list=gone.map(id=>'"'+id.replace(/"/g,'\\"')+'"').join(",");
     const r=await fetch(S.url+"/rest/v1/rez_rows?collection=eq."+encodeURIComponent(col)+"&id=in.("+encodeURIComponent(list)+")",{method:"DELETE",headers:H(t)});
     if(!r.ok)throw Error("remove "+r.status)}
    snap[col]={};rows.forEach(r=>snap[col][r.id]=JSON.stringify(r.data))}
   jset(SNAP,snap)}
  catch(e){cols.forEach(c=>pending.add(c));if(!warned){warned=true;tell("Couldn't save to the shared database. Retrying.")}setTimeout(schedule,5000)}
  finally{busy=false}}
 function pushAll(){COLS.forEach(c=>{if(LS.getItem(P+c)!=null)pending.add(c)});schedule()}

 // ---- first load: if signed in, read the shared data before the app starts ----
 let ready=false;
 try{const a=refreshSync();if(a){const rows=pullSync(a.token);if(rows.length){apply(rows);ready=true}else{jset(SNAP,{});ready="empty"}}}catch(e){}

 window.REZ_SYNC={changed(k,s){if(!auth())return;if(k.indexOf(P)!==0)return;const col=k.slice(P.length);if(COLS.indexOf(col)<0)return;pending.add(col);schedule()}};
 window.REZ_SHARED={
  on:true,demoEmails:DEMO.slice(),
  email:()=>(auth()||{}).email||null,
  tableLink:"https://supabase.com/dashboard/project/"+S.ref+"/editor",
  /** Signs in through Supabase. A demo account nobody has used yet takes the password typed now. */
  async signIn(email,password){email=String(email||"").trim().toLowerCase();password=String(password||"");
   if(DEMO.indexOf(email)<0)throw Error("On this preview, sign in with one of the four demo accounts.");
   if(password.length<8)throw Error("Use at least 8 characters.");
   const tryIn=()=>fetch(S.url+"/auth/v1/token?grant_type=password",{method:"POST",headers:H(),body:JSON.stringify({email,password})});
   let r;try{r=await tryIn()}catch(e){throw Error("Can't reach the shared database. Check your connection and try again.")}
   if(!r.ok){let c;try{c=await fetch(S.url+"/functions/v1/rez-demo-claim",{method:"POST",headers:H(),body:JSON.stringify({email,password})})}catch(e){throw Error("Can't reach the shared database. Check your connection and try again.")}
    if(c.status===409)throw Error("That password doesn't match this demo account. Ask Claude to reset it if you've forgotten it.");
    if(!c.ok)throw Error("Couldn't set up this demo account just now. Try again in a minute.");
    r=await tryIn();if(!r.ok)throw Error("Couldn't sign in just now. Try again in a minute.")}
   const a=keep(await r.json());setAuth(a);
   const rows=await pullAsync(a.token);
   if(rows.length){apply(rows);return{email:a.email,fresh:false}}
   jset(SNAP,{});pushAll();return{email:a.email,fresh:true}},
  signOut(){const a=auth();setAuth(null);LS.removeItem(SNAP);
   if(a)fetch(S.url+"/auth/v1/logout",{method:"POST",headers:H(a.token)}).catch(()=>{})},
  async changePassword(pw){const t=await token();if(!t)throw Error("Sign in again first.");
   const r=await fetch(S.url+"/auth/v1/user",{method:"PUT",headers:H(t),body:JSON.stringify({password:String(pw)})});
   if(!r.ok){let m="";try{m=(await r.json()).msg||""}catch(e){}throw Error(/same/i.test(m)?"That's already the password for this account.":"Couldn't change the password just now. Try again.")}},
  /** After the app has added anything missing (sample listings, demo people), save it all once. */
  firstSave(){pushAll()}
 };
 if(ready==="empty")setTimeout(pushAll,0);
 // Coming back to the tab picks up changes made on other devices or in the Supabase table editor.
 document.addEventListener("visibilitychange",async()=>{if(document.visibilityState!=="visible"||pending.size||busy)return;const t=await token();if(!t)return;
  try{const rows=await pullAsync(t);if(rows.length&&apply(rows)&&typeof window.route==="function")window.route(true)}catch(e){}});
})();
