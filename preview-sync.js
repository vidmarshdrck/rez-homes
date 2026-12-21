// REZ Homes preview only (the private Claude preview page, not the live site).
// Saves the preview's data online for the signed-in viewer, so changes stick between visits and on other devices.
// Each storage key is one private document under data/users/<viewer id>/. The live site never loads this file.
(function(){
 if(!window.claude||typeof window.claude.use!=="function")return;
 const META="rez__syncmeta",tell=m=>{try{window.toast&&window.toast(m)}catch(e){}};
 const S=()=>window.REZ_STORE;
 const meta=()=>{try{return JSON.parse((S()&&S().get(META))||"{}")}catch(e){return{}}};
 const saveMeta=m=>{try{S()&&S().set(META,JSON.stringify(m))}catch(e){}};
 const safe=k=>k.replace(/[^A-Za-z0-9_-]/g,"_");
 let db=null,base=null,timer=null,warned=false;const pending=new Set();
 window.REZ_SYNC={changed(k,v){if(k===META)return;const m=meta();m.st=m.st||{};m.st[k]=Date.now();saveMeta(m);pending.add(k);schedule()}};
 const schedule=()=>{clearTimeout(timer);timer=setTimeout(push,800)};
 async function push(){if(!db||!base)return;const m=meta(),ks=[...pending];pending.clear();
  for(const k of ks){const v=S().get(k);if(v==null)continue;try{await db.doc(base+"/"+safe(k)).set({k,v,at:(m.st||{})[k]||Date.now()})}
   catch(e){if(!warned){warned=true;tell("Some photos are too big to save online. They stay on this device.")}}}}
 async function pull(){if(!db||!base)return;let snap;try{snap=await db.collection(base).get()}catch(e){return}
  const m=meta();m.st=m.st||{};const first=!m.synced;let changed=false;const remote={};
  snap.docs.forEach(d=>{const x=d.data();if(!x||!x.k)return;remote[x.k]=x.at||0;
   if(first||(x.at||0)>(m.st[x.k]||0)){if(S().get(x.k)!==x.v){S().set(x.k,x.v);changed=true}m.st[x.k]=x.at||0}});
  if(first&&!snap.docs.length&&snap.metadata&&snap.metadata.fromCache)return; // nothing confirmed yet: try again later
  m.synced=true;saveMeta(m);
  S().keys().filter(k=>k.indexOf("rez_")===0&&k.indexOf("rez__")!==0&&(m.st[k]||0)>(remote[k]||0)).forEach(k=>pending.add(k));
  if(!first)S().keys().filter(k=>k.indexOf("rez_")===0&&k.indexOf("rez__")!==0&&!(k in remote)).forEach(k=>pending.add(k));
  if(first&&!snap.docs.length)S().keys().filter(k=>k.indexOf("rez_")===0&&k.indexOf("rez__")!==0).forEach(k=>pending.add(k));
  schedule();if(changed&&typeof window.route==="function")try{window.route(true)}catch(e){}}
 (async()=>{try{db=await window.claude.use("db");const user=await window.claude.use("user");if(!db||!user)return;const id=await user.id();if(!id)return;base="data/users/"+id;
  await pull();document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")pull()})}catch(e){}})();
})();
