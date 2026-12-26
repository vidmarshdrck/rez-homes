// REZ Homes v5: hash-routed static app. Data via DB (data.js), settings via REZ_CONFIG (config.js).
const CFG=window.REZ_CONFIG, WA=CFG.WHATSAPP_NUMBER, BOOST=CFG.BOOST;
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const K=n=>"K"+Number(n||0).toLocaleString();
const D=t=>t?new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"—";
const TYPES={boarding:"Boarding house",room:"Room",apartment:"Apartment",flat:"Flat",house:"House",land:"Land / Plot",farm:"Farm",shop:"Shop / Store"};
// v7: all ten provinces, with the main towns REZ lists in. A listing's province comes from its town.
const PROVINCES={"Lusaka":["Lusaka"],"Copperbelt":["Ndola","Kitwe","Chingola"],"Central":["Kabwe"],"Southern":["Livingstone","Choma"],"Eastern":["Chipata"],"Northern":["Kasama"],"Muchinga":["Chinsali"],"Luapula":["Mansa"],"North-Western":["Solwezi"],"Western":["Mongu"]};
const CITIES=Object.values(PROVINCES).flat();
const provinceOf=c=>Object.keys(PROVINCES).find(p=>PROVINCES[p].includes(c))||"";
const CITYLL={Lusaka:[-15.4167,28.2833],Ndola:[-12.96,28.64],Kitwe:[-12.81,28.21],Kabwe:[-14.44,28.45],Livingstone:[-17.85,25.86],Chingola:[-12.53,27.85],Kasama:[-10.21,31.18],Choma:[-16.81,26.98],Chipata:[-13.63,32.65],Mongu:[-15.25,23.13],Solwezi:[-12.17,26.39],Mansa:[-11.2,28.89],Chinsali:[-10.55,32.07]};
// v7: REZ's three goals, from the launch proposal. Shown on the sign-in page and the home page.
const GOALS=[["Vacant homes, easy to find","Every empty room, house, shop and plot across Zambia in one place, free to browse.","#/","Browse homes"],["Landlords stay occupied","Landlords reach serious tenants fast and fill their properties sooner.","#/pricing","See plans for landlords"],["Earn by verifying","Approved REZ agents inspect and verify properties near them and earn points toward their pay.","#/agent-info","How agents work"]];
const PRICES=[["Under K1,000",0,999],["K1,000–2,000",1000,2000],["K2,000–5,000",2000,5000],["K5,000+",5000,1e9]];
const SLIDES=[["img/p3.jpg","Find your next <span>home</span>, fast."],["img/p8.jpg","Rooms for <span>students</span>, close to campus."],["img/p6.jpg","Family homes in <span>all ten provinces</span>."],["img/p2.jpg","Verified homes, <span>inspected</span> by REZ."]];
const VSTEPS=[["draft","Draft"],["awaiting_payment","Awaiting verification payment"],["inspection_scheduled","Inspection scheduled"],["verified","Verified"]];
const VLABEL={draft:"Draft",awaiting_payment:"Awaiting verification payment",inspection_scheduled:"Inspection scheduled",verified:"Verified",rejected:"Rejected"};
const SLABEL={removed:"Removed by REZ",draft:"Draft",verification:"In verification",rejected:"Rejected",unpaid:"Verified · pay plan to go live",active:"Active",occupied:"Occupied · hidden",expired:"Expired · fee unpaid"};
let F={provinces:[],cities:[],types:[],price:null,max:20000}, maps=[], timer;
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");setTimeout(()=>t.classList.remove("on"),2400)};
const wa=m=>`https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
const isFeat=l=>!!(l.featured||(l.boostUntil&&l.boostUntil>DB.now()));
const sortF=a=>a.sort((x,y)=>(isFeat(y)-isFeat(x)));
const vvv=l=>l.vstatus==="verified"&&!l.flagReverify&&!l.vexpired;
const vstatusLabel=l=>l.vexpired?(l.renewalPaid?"Re-verification fee recorded · inspection due":"Re-verification due"):l.vstatus==="awaiting_payment"&&l.payConfirmed?"Fee recorded · booking inspection":VLABEL[l.vstatus];
const tags=l=>`<div class="tags">${isFeat(l)?'<span class="tag f">★ Featured</span>':""}${vvv(l)?'<span class="tag v vb">Verified</span>':(l.vstatus&&l.vstatus!=='verified'?`<span class="tag p">${esc(vstatusLabel(l))}</span>`:"")}${l.leavingDate?`<span class="tag a">Available ${esc(D(l.leavingDate))}</span>`:""}</div>`;

/** Builds a swipeable photo strip with dots for a listing's photos. */
function photoCarousel(photos, opts={}){
  const list=(photos&&photos.length?photos:["img/p1.jpg"]).slice(0,30);
  const cls=opts.hero?"phero":"pcard";
  return `<div class="pcar ${cls}" tabindex="0" aria-label="Photos"><div class="ptrack">${list.map((src,i)=>`<div class="pslide${i?"":" on"}"><img loading="${i?"lazy":"eager"}" src="${esc(src)}" alt=""></div>`).join("")}</div>${list.length>1?`<div class="pdots">${list.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join("")}</div>`:""}</div>`;
}
/** Wires touch/mouse swipe and dots on every .pcar inside root. */
function bindPhotoCarousels(root){
  (root||document).querySelectorAll(".pcar").forEach(car=>{
    if(car.dataset.bound)return; car.dataset.bound="1";
    const slides=[...car.querySelectorAll(".pslide")], dots=[...car.querySelectorAll(".pdots i")];
    if(slides.length<2)return;
    let i=0, startX=0, dx=0;
    const show=n=>{i=(n+slides.length)%slides.length;slides.forEach((s,j)=>s.classList.toggle("on",j===i));dots.forEach((d,j)=>d.classList.toggle("on",j===i))};
    const onStart=x=>{startX=x;dx=0};
    const onMove=x=>{dx=x-startX};
    const onEnd=()=>{if(Math.abs(dx)>40)show(i+(dx<0?1:-1));dx=0};
    car.addEventListener("touchstart",e=>onStart(e.touches[0].clientX),{passive:true});
    car.addEventListener("touchmove",e=>onMove(e.touches[0].clientX),{passive:true});
    car.addEventListener("touchend",onEnd);
    let down=false;
    car.addEventListener("mousedown",e=>{down=true;onStart(e.clientX)});
    car.addEventListener("mousemove",e=>{if(down)onMove(e.clientX)});
    car.addEventListener("mouseup",()=>{if(down){down=false;onEnd()}});
    car.addEventListener("mouseleave",()=>{if(down){down=false;onEnd()}});
    dots.forEach((d,j)=>d.onclick=e=>{e.preventDefault();e.stopPropagation();show(j)});
  });
}
/** Horizontal featured listings strip for the home page. */
function featuredStrip(list){
  if(!list.length)return"";
  return `<section class="feat-row" aria-label="Featured homes"><div class="sechead"><h2>Featured</h2></div><div class="feat-scroller">${list.map(l=>`<a class="feat-card" href="#/l/${l.id}">${photoCarousel(l.photos)}<div class="feat-meta"><span class="city">${esc(l.city)}</span><b>${esc(l.title)}</b><span class="pr">${K(l.rent)}<small>/mo</small></span></div></a>`).join("")}</div></section>`;
}
const card=(l,n=0)=>{const r=DB.listingRating(l.id),dep=+l.deposit||0,up=+l.upfront||0,prov=provinceOf(l.city);
 return`<a class="card lcard" href="#/l/${l.id}" style="animation-delay:${Math.min(n,8)*40}ms"><div class="ph">${photoCarousel(l.photos)}${tags(l)}</div><div class="cb">
 <div class="lc-top"><span class="lc-price">${K(l.rent)}<small> / month</small></span>${r.count?`<span class="lc-rate" aria-label="${r.avg} out of 5">★ ${r.avg}</span>`:""}</div>
 <h3>${esc(l.title)}</h3><p class="lc-loc">${esc(l.city)}${prov?`, ${esc(prov)}`:""}</p>
 <div class="lc-facts"><span>${esc(TYPES[l.type]||l.type)}</span><span>${dep?"Deposit "+K(dep):"No deposit"}</span><span>${up?up+" month"+(up===1?"":"s")+" upfront":"No upfront"}</span></div></div></a>`};
function clearMaps(){maps.forEach(m=>m.remove());maps=[];clearInterval(timer)}
function mkMap(el,ll,z,sat){const m=L.map(el).setView(ll,z);const b=BASE().addTo(m);if(sat)L.control.layers({"Map":b,"Satellite":SAT()},null,{position:"topright"}).addTo(m);maps.push(m);return m}
L.Icon.Default.imagePath="vendor/images/";
const sv3d=l=>`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${l.lat},${l.lng}`, sat3d=l=>`https://www.google.com/maps/@${l.lat},${l.lng},150m/data=!3m1!1e3`;
const BASE=()=>L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"});
const SAT=()=>L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Tiles © Esri, Maxar, Earthstar Geographics"});
const isStaff=u=>u&&(u.role==="admin"||u.role==="staff");

// ---------- Recommendations ----------
// Rank by city/type/price match, then featured first, then the landlord's plan tier.
const tierOf=l=>l.sample?(l.featured?2:0):(CFG.PLANS.find(p=>p.id===(DB.userById(l.owner)||{}).plan)||{tier:0}).tier;
function recommend(ctx,n=3,exclude){const pool=DB.publicListings().filter(l=>l.id!==exclude);
 const score=l=>(ctx.cities?.includes(l.city)?3:0)+(ctx.types?.includes(l.type)?3:0)+(ctx.rent?(Math.abs(l.rent-ctx.rent)<=ctx.rent*.35?2:0):ctx.max<20000&&l.rent<=ctx.max?2:0);
 return pool.map(l=>({l,s:score(l)})).sort((a,b)=>b.s-a.s||isFeat(b.l)-isFeat(a.l)||tierOf(b.l)-tierOf(a.l)).slice(0,n).map(x=>x.l)}
function homeCtx(){const u=DB.user(),lv=DB.listing(DB.lastViewed()||""),sv=(u?.saved||[]).map(DB.listing).filter(Boolean),seed=[lv,...sv].filter(Boolean);
 const near=u&&(u.town||(u.agent&&u.agent.baseCity));return{cities:F.cities.length?F.cities:[...new Set([near,...seed.map(l=>l.city)].filter(Boolean))],types:F.types.length?F.types:[...new Set(seed.map(l=>l.type))],rent:seed[0]?.rent,max:F.max,why:seed.length?"Based on homes you viewed and saved":F.cities.length||F.types.length?"Based on your filters":"Featured and verified picks"}}
const recHTML=(title,why,list)=>list.length?`<section id="recs"><div class="sechead"><h2>${title}</h2></div>${why&&title!=="Recommended for you"?`<p class="note">${esc(why)}</p>`:""}<div class="grid">${list.map(card).join("")}</div></section>`:"";

// ---------- Home ----------
/** Renders the home page with listings leading on mobile and the carousel kept for desktop. */
// v7: each button opens its own page (Home, All homes, Pricing, Contact) instead of scrolling within one long page.
function home(){
 const q=hashParts().params,qp=q.get("province");
 if(qp&&PROVINCES[qp]){F.provinces=[qp];F.cities=F.cities.filter(c=>provinceOf(c)===qp);history.replaceState(history.state,"","#/")}
 app.innerHTML=`<div class="home-stack fade">
 <section class="carousel" id="car" aria-label="REZ Homes">${SLIDES.map((s,i)=>`<div class="slide${i?"":" on"}" style="background-image:url('${s[0]}')"></div>`).join("")}
  <div class="ovl"><h1 id="hl">${SLIDES[0][1]}</h1><p class="lead">Rooms, boarding houses, family homes and shops in all ten provinces. Rent, deposit and what the landlord asks for are on every listing.</p><a class="pill pill-gold" href="#/" id="carSearch">Search homes</a></div>
  <div class="dots">${SLIDES.map((_,i)=>`<button type="button" class="${i?"":"on"}" data-slide="${i}" aria-label="Picture ${i+1}"></button>`).join("")}</div></section>
 <section id="homesearch" aria-label="Search homes">${searchBar(true)}</section>
 <div id="recwrap">${recMarquee(homeCtx())}</div>
 <section id="listings"><div class="sechead"><h2>All homes</h2><span class="count" id="lcount"></span></div><div id="grid" class="grid"></div></section>
 <section id="howrez" class="howrez"><h2>How REZ works</h2>
  <ul class="howlist">${GOALS.map(g=>`<li><div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div><a class="textlink" href="${g[2]}">${esc(g[3])}</a></li>`).join("")}
  <li><div><h3>Need a hand?</h3><p>REZ customer service answers on WhatsApp.</p></div><a class="textlink" href="#/contact">Contact REZ</a></li></ul>
 </section>
 </div>`;
 bindPhotoCarousels(app);
 bindMarquee($("#recwrap"));
 // slides change every 5 seconds; tapping a dot jumps to that picture
 {let i=0;const sl=[...app.querySelectorAll(".slide")],dt=[...app.querySelectorAll(".dots button")],hl=$("#hl");
  const show=n=>{sl[i].classList.remove("on");dt[i].classList.remove("on");i=(n+sl.length)%sl.length;sl[i].classList.add("on");dt[i].classList.add("on");hl.innerHTML=SLIDES[i][1]};
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;if(!reduce)timer=setInterval(()=>show(i+1),5000);
  dt.forEach(b=>b.onclick=()=>{clearInterval(timer);show(+b.dataset.slide);if(!reduce)timer=setInterval(()=>show(i+1),5000)});
  $("#carSearch").onclick=e=>{e.preventDefault();openSearch()}}
 if(sessionGet("rez_openSearch")){sessionSet("rez_openSearch",null);setTimeout(openSearch,80)}
 bindSearchBar(()=>grid());
 grid();
 const hl=app.querySelector('#howrez a[href="#/"]');if(hl)hl.onclick=e=>{e.preventDefault();$("#homesearch").scrollIntoView({behavior:"smooth"})};
}
/** v7: compact search: province, town, type, price range on the left and a max-budget slider on the right. */
function searchBar(withButton){const prov=F.provinces[0]||"",towns=prov?PROVINCES[prov]:CITIES;
 return`<form class="sbar card" id="sbar" onsubmit="return false">
 <label class="sf"><span>Province</span><select id="sProv"><option value="">All provinces</option>${Object.keys(PROVINCES).map(p=>`<option${p===prov?" selected":""}>${p}</option>`).join("")}</select></label>
 <label class="sf"><span>Town</span><select id="sTown"><option value="">All towns</option>${towns.map(c=>`<option${F.cities[0]===c?" selected":""}>${c}</option>`).join("")}</select></label>
 <label class="sf sf-type"><span>Type</span><select id="sType"><option value="">Any type</option>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}"${F.types[0]===k?" selected":""}>${v}</option>`).join("")}</select></label>
 <label class="sf"><span>Price range</span><select id="sPrice"><option value="">Any price</option>${PRICES.map((p,i)=>`<option value="${i}"${F.price===i?" selected":""}>${p[0]}</option>`).join("")}</select></label>
 <label class="sf sf-bud"><span>Max budget <b id="sMaxL">${F.max>=20000?"Any":K(F.max)}</b></span><input type="range" id="sMax" min="500" max="20000" step="250" value="${F.max}" aria-label="Maximum monthly rent"></label>
 ${withButton?`<button type="submit" class="pill pill-green sf-go" id="sGo"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Search</span></button>`:""}
 </form>`}
function bindSearchBar(onChange){
 const read=()=>{const p=$("#sProv").value,t=$("#sTown").value,ty=$("#sType").value,pr=$("#sPrice").value;F.provinces=p?[p]:[];F.cities=t&&(!p||provinceOf(t)===p)?[t]:[];F.types=ty?[ty]:[];F.price=pr===""?null:+pr;F.max=+$("#sMax").value};
 $("#sProv").onchange=()=>{read();const p=F.provinces[0],towns=p?PROVINCES[p]:CITIES;$("#sTown").innerHTML=`<option value="">All towns</option>`+towns.map(c=>`<option${F.cities[0]===c?" selected":""}>${c}</option>`).join("");read();onChange&&onChange()};
 ["#sTown","#sType","#sPrice"].forEach(id=>$(id).onchange=()=>{read();onChange&&onChange()});
 $("#sMax").oninput=e=>{F.max=+e.target.value;$("#sMaxL").textContent=F.max>=20000?"Any":K(F.max)};
 $("#sMax").onchange=()=>{read();onChange&&onChange()};
 const go=$("#sGo");if(go)go.onclick=e=>{e.preventDefault();read();onChange&&onChange();const g=$("#listings");if(g)g.scrollIntoView({behavior:"smooth"});const c=$("#lcount");if(c)toast(c.textContent+" found")};
}
/** v7: All homes, with search and filters, on its own page. Filters update the list in place without moving the page. */
function listingsView(){const qp=hashParts().params.get("province");location.replace("#/"+(qp?"?province="+encodeURIComponent(qp):""))}
/** v7.2: a person's public profile. Everyone sees the same page; the owner also gets an Edit button. Tenant details (job, household) stay private. */
function publicProfileView(id){const me=DB.user(),pid=id==="me"&&me?me.id:id,p=DB.publicProfile(pid);
 if(!p){app.innerHTML=`<div class="card box" style="margin-top:20px"><h3>This profile isn't available</h3><p class="note"><a href="#/" style="color:var(--g);font-weight:700">Back to REZ Homes</a></p></div>`;return}
 const own=me&&me.id===p.id,RL={tenant:"Tenant",landlord:"Landlord",agent:"REZ agent"},prov=p.town?provinceOf(p.town):"";
 app.innerHTML=`<div class="fade profile-page">
 ${own?`<div class="status-banner">This is how other people see your profile. <a href="#/profile" style="font-weight:700;text-decoration:underline">Edit profile</a></div>`:""}
 <section class="card pcover"><div class="pcover-band"></div><div class="pcover-body">${avatar(p,112)}
  <div class="pcover-t"><h1>${esc(p.name)}</h1><p class="note" style="margin:2px 0 8px">${p.town?`${esc(p.town)}, ${esc(prov)} Province · `:""}Member since ${esc(D(p.memberSince))}</p>
  <div class="badges">${p.roles.map(r=>`<span class="badge-r r-${r}">${RL[r]||r}</span>`).join("")}${p.emailConfirmed?`<span class="badge-r r-ok">✓ Email confirmed</span>`:""}${p.agent&&p.agent.certNo?`<span class="badge-r r-ok">✓ REZ certified · ${esc(p.agent.certNo)}</span>`:""}</div></div>
  <div class="pcover-a">${own?`<a class="pill pill-green sm" href="#/profile">Edit profile</a>`:p.phone?`<a class="pill pill-green sm" target="_blank" rel="noopener" href="https://wa.me/${esc(String(p.phone).replace(/\D/g,"").replace(/^0/,"260"))}?text=${encodeURIComponent("Hi "+p.name.split(" ")[0]+", I found you on REZ Homes.")}">WhatsApp ${esc(p.name.split(" ")[0])}</a>`:""}</div></div></section>
 <div class="pgrid">
  <section class="card box"><h3>About</h3>${p.bio?`<p class="pbio">${esc(p.bio)}</p>`:`<p class="note" style="margin:0">${own?"Add a short bio so landlords, tenants and agents know who you are.":"No bio yet."}</p>`}
   ${p.languages?`<p class="note" style="margin:10px 0 0"><b>Speaks:</b> ${esc(p.languages)}</p>`:""}</section>
  ${p.agent?`<section class="card box"><h3>REZ agent</h3><div class="pstats"><div><b>${p.agent.inspections}</b><small>Inspections approved</small></div><div><b>${p.agent.areas.length||1}</b><small>Town${p.agent.areas.length===1?"":"s"} covered</small></div></div>${p.agent.areas.length?`<p class="note" style="margin:10px 0 0">Covers ${esc(p.agent.areas.join(", "))}</p>`:""}</section>`:""}
  ${p.roles.includes("landlord")?`<section class="card box"><h3>Landlord</h3><p class="drate" style="margin:0 0 10px">${(r=>stars(r.avg,r.count))(DB.landlordRating(p.id))}</p><div class="pstats"><div><b>${p.listings.length}</b><small>Home${p.listings.length===1?"":"s"} listed now</small></div><div><b>${p.listings.filter(vvv).length}</b><small>Verified by REZ</small></div></div></section>`:""}
 </div>
 ${p.listings.length?`<section><div class="sechead"><h2>Listed by ${esc(p.name.split(" ")[0])}</h2></div><div class="grid">${p.listings.map(card).join("")}</div></section>`:""}
 </div>`;
 bindPhotoCarousels(app);
}
/** v7.2: the owner edits their public profile: photo, name, bio, town, languages, phone and whether to show WhatsApp. */
function profileEdit(){const u=DB.user();if(!u)return authView("in");if(!DB.isVerified(u))return verifyView();history.replaceState(history.state,"","#/account");account();return editProfileModal();
 /* v8.6: the old full-page editor below is kept for reference but no longer reached. */
 let photo=u.photo||"";const canShowPhone=(u.roles||[]).some(r=>r==="landlord"||r==="agent");
 const miss=DB.kycMissing(u,(u.roles||[]).includes("landlord")?"landlord":(u.roles||[]).includes("agent")?"agent":"tenant");
 app.innerHTML=`<div class="fade profile-page"><h1 class="pagetitle">Edit profile</h1>
 <div class="split">
 <form class="f card box pedit" id="pef">
  <div class="pphoto"><span id="pav">${avatar({...u,photo},96)}</span><div><b>Profile photo</b><p class="note" style="margin:2px 0 8px">A clear photo of your face helps people trust you.</p><div class="btns"><label class="pill pill-ghost sm" for="pfile">Upload photo</label><input type="file" id="pfile" accept="image/*" hidden><button type="button" class="pill pill-ghost sm" id="prm"${photo?"":" hidden"}>Remove</button></div></div></div>
  <label class="sf"><span>Full name</span><input name="name" required value="${esc(u.name||"")}"></label>
  <label class="sf"><span>Bio <b id="bioN">${(u.bio||"").length}/300</b></span><textarea name="bio" rows="4" maxlength="300" placeholder="A few lines about you: what you do, what you're looking for or what you offer.">${esc(u.bio||"")}</textarea></label>
  <div class="row"><label class="sf"><span>Town</span><select name="town"><option value="">Choose a town</option>${Object.entries(PROVINCES).map(([p,cs])=>`<optgroup label="${p}">${cs.map(c=>`<option${(u.town||(u.agent&&u.agent.baseCity))===c?" selected":""}>${c}</option>`).join("")}</optgroup>`).join("")}</select></label>
  <label class="sf"><span>Languages</span><input name="languages" placeholder="e.g. English, Bemba, Nyanja" value="${esc(u.languages||"")}"></label></div>
  <label class="sf"><span>Phone / WhatsApp</span><input name="phone" inputmode="tel" placeholder="e.g. 097..." value="${esc(u.phone||"")}"></label>
  ${canShowPhone?`<label class="ck"><input type="checkbox" name="showPhone"${u.showPhone?" checked":""}> Show a WhatsApp button on my public profile</label>`:`<p class="note" style="margin:0">Your phone stays private. Landlords see it only when you apply to their property.</p>`}
  <p class="note" id="perr" style="color:#c33;margin:0"></p>
  <div class="btns"><button class="pill pill-green">Save profile</button><a class="pill pill-ghost" href="#/u/${esc(u.id)}">View public profile</a></div>
 </form>
 <aside class="side">
  <div class="card box pprev"><h3>How others see you</h3><div class="pprev-h"><span id="pvav">${avatar({...u,photo},64)}</span><div><b id="pvname">${esc(u.name||"")}</b><small class="note" id="pvtown">${esc(u.town||"")}</small></div></div><p id="pvbio" class="pvbio">${esc(u.bio||"")||'<span class="note">Your bio shows here.</span>'}</p><small class="note" id="pvlang">${u.languages?"Speaks "+esc(u.languages):""}</small></div>
  <div class="card box"><h3>Your details</h3>${miss.length?`<p class="note" style="margin:0 0 8px">Still missing: ${esc(miss.join(", "))}.</p><a class="pill pill-green sm" href="#/details">Finish your details</a>`:`<p class="note" style="margin:0 0 8px">Complete. REZ has what it needs for you to apply and list.</p><a class="pill pill-ghost sm" href="#/details">Review details</a>`}</div>
 </aside></div></div>`;
 const f=$("#pef"),bio=f.querySelector("textarea");
 const live=()=>{const d=Object.fromEntries(new FormData(f));$("#pvname").textContent=d.name||"";$("#pvtown").textContent=d.town||"";$("#pvlang").textContent=d.languages?"Speaks "+d.languages:"";$("#pvbio").textContent=d.bio||"";$("#bioN").textContent=bio.value.length+"/300"};
 f.addEventListener("input",live);f.addEventListener("change",live);
 $("#pfile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{photo=await compressAvatar(file);$("#pav").innerHTML=avatar({...u,photo},96);$("#pvav").innerHTML=avatar({...u,photo},64);$("#prm").hidden=false}catch(x){toast("Couldn't read that photo")}};
 $("#prm").onclick=()=>{photo="";$("#pav").innerHTML=avatar({...u,photo:""},96);$("#prm").hidden=true};
 f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));try{DB.saveProfile({...d,showPhone:!!d.showPhone,photo});toast("Profile saved");location.hash="#/u/"+u.id}catch(x){$("#perr").textContent=x.message}};
}
/** v8.6: Edit profile in a pop-up: photo, name, bio, town, languages, phone, and the "about you" landlords see. */
function editProfileModal(onSave){const u=DB.user();if(!u)return authView("in");let photo=u.photo||"";const p=tenantStatus(u),st={occ:p.occupation,hh:p.household};
 const canShowPhone=(u.roles||[]).some(r=>r==="landlord"||r==="agent");
 modal(`<h3 style="margin:0">Edit profile</h3><p class="note" style="margin:0">This is what landlords and other people on REZ see.</p>
 <form class="f" id="pef">
  <div class="pphoto"><span id="pav">${avatar({...u,photo},80)}</span><div><b>Profile photo</b><p class="note" style="margin:2px 0 8px">A clear photo of your face helps people trust you.</p><div class="btns"><label class="pill pill-ghost sm" for="pfile">Upload photo</label><input type="file" id="pfile" accept="image/*" hidden><button type="button" class="pill pill-ghost sm" id="prm"${photo?"":" hidden"}>Remove</button></div></div></div>
  <label class="fl2"><span>Full name</span><input name="name" required autocomplete="name" value="${esc(u.name||"")}"></label>
  <label class="fl2"><span>Bio <i id="bioN">${(u.bio||"").length}/300</i></span><small class="note fdesc">A few lines about you: what you do, what you're looking for or what you offer.</small><textarea name="bio" rows="3" maxlength="300">${esc(u.bio||"")}</textarea></label>
  <div class="row"><label class="fl2"><span>Town</span><select name="town"><option value="">Choose a town</option>${Object.entries(PROVINCES).map(([pv,cs])=>`<optgroup label="${pv}">${cs.map(c=>`<option${(u.town||(u.agent&&u.agent.baseCity))===c?" selected":""}>${c}</option>`).join("")}</optgroup>`).join("")}</select></label>
  <label class="fl2"><span>Languages</span><input name="languages" placeholder="e.g. English, Bemba, Nyanja" value="${esc(u.languages||"")}"></label></div>
  <label class="fl2"><span>Phone or WhatsApp</span><input name="phone" type="tel" placeholder="097..." value="${esc(u.phone||"")}"></label>
  ${canShowPhone?`<label class="ck"><input type="checkbox" name="showPhone"${u.showPhone?" checked":""}> Show a WhatsApp button on my public profile</label>`:`<p class="note" style="margin:0">Your phone stays private. Landlords see it only when you apply.</p>`}
  <span class="lbl" style="margin:6px 0 0">About you</span>${p.expired?`<p class="note" style="margin:0">It's been 2 years since you set your status. Choose it again.</p>`:""}
  ${aboutFieldsHTML(p,"ep")}
  <p class="note" id="perr" style="color:#c33;margin:0"></p>
  <button class="pill pill-green">Save profile</button></form>`);
 bindAboutFields("ep",st);const f=$("#pef"),bio=f.querySelector("textarea[name=bio]");bio.oninput=()=>{$("#bioN").textContent=bio.value.length+"/300"};
 $("#pfile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{photo=await compressAvatar(file);$("#pav").innerHTML=avatar({...u,photo},80);$("#prm").hidden=false}catch(x){toast("Couldn't read that photo")}};
 $("#prm").onclick=()=>{photo="";$("#pav").innerHTML=avatar({...u,photo:""},80);$("#prm").hidden=true};
 f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));try{DB.saveProfile({...d,showPhone:!!d.showPhone,photo});DB.saveTenantProfile(aboutFromForm(f,st,DB.user().profile||{}));closeSheet();toast("Profile saved");(onSave||rerender)()}catch(x){$("#perr").textContent=x.message}}}
/** v8.6: account settings in one pop-up: password, public profile, log out. */
function settingsModal(){const u=DB.user();modal(`<h3 style="margin:0 0 8px">Settings</h3><div class="setlist">
 <button type="button" class="setrow" id="st-pw"><b>Change password</b><span class="note">${u.google?"You sign in with Google":u.apple?"You sign in with Apple":"Choose a new password"}</span></button>
 <a class="setrow" href="#/u/${esc(u.id)}"><b>View public profile</b><span class="note">See your profile the way others do</span></a>
 <a class="setrow" href="#/inbox"><b>Notifications</b><span class="note">${DB.unread()?DB.unread()+" new":"Messages from REZ and landlords"}</span></a>
 <button type="button" class="setrow danger" id="st-out"><b>Log out</b><span class="note">${esc(u.email)}</span></button></div>`);
 $("#st-pw").onclick=()=>{if(u.google||u.apple)return toast("This account signs in with "+(u.google?"Google":"Apple"));passwordSheet()};
 $("#sheet").querySelectorAll("a.setrow").forEach(a=>a.addEventListener("click",closeSheet));
 $("#st-out").onclick=()=>{DB.signOut();closeSheet();toast("Logged out");location.hash="#/";route()}}
/** v8.6: "Your details" one step at a time, with a progress bar. */
const KSTEPS=[
 {k:"photo",t:"Your photo and name",d:"A clear photo of your face and your names as they are on your ID.",done:(u,k)=>!!u.photo&&(k.fullName||"").trim().split(/\s+/).length>=2},
 {k:"addr",t:"Where you live",d:"Your home now, and a second address such as your parents' or your work.",done:(u,k)=>!!(k.address1&&k.address2)},
 {k:"phone",t:"Phone numbers",d:"Numbers REZ and landlords can reach you on.",done:(u,k,two)=>(k.phones||[]).filter(Boolean).length>=(two?2:1)&&!!k.whatsapp},
 {k:"ref",t:"Referees",d:"People who know you and can vouch for you. One is enough; two is better.",done:(u,k)=>!!(k.referees||[]).length},
 {k:"id",t:"ID document",d:"Your NRC or passport number and photos of the front and back. Only REZ staff see these.",done:(u,k)=>!!(k.idNumber&&k.idFront&&k.idBack)}];
function kycProgress(u,role){const k=u.kyc||{},two=role==="landlord"||role==="agent";const d=KSTEPS.map(s=>s.done(u,k,two));return{done:d.filter(Boolean).length,total:KSTEPS.length,steps:d}}
function detailsWizard(role,start,onDone){const u0=DB.user();if(!u0)return authView("in");const two=role==="landlord"||role==="agent";
 let i=start!=null?start:Math.max(0,kycProgress(u0,role).steps.indexOf(false));if(i<0)i=0;let photo=null,idType=(u0.kyc||{}).idType||"nrc";
 const body=()=>{const u=DB.user(),k=u.kyc||{},ph=k.phones||[],rf=k.referees||[],pr=kycProgress(u,role),s=KSTEPS[i];
  const fields={
   photo:`<div class="kycphoto"><span id="kav">${avatar({...u,photo:photo||u.photo},80)}</span><div><label class="pill pill-ghost sm" for="kph">${u.photo?"Change photo":"Upload photo"}</label><input type="file" id="kph" accept="image/*" hidden></div></div>
    <label class="fl2"><span>Full names</span><small class="note fdesc">First and last name, as on your ID.</small><input name="fullName" required autocomplete="name" value="${esc(k.fullName||u.name||"")}"></label>`,
   addr:`<label class="fl2"><span>Primary address</span><small class="note fdesc">House number, street, area and town.</small><input name="address1" required value="${esc(k.address1||"")}"></label>
    <label class="fl2"><span>Second address</span><small class="note fdesc">For example your home village, your parents' or your work address.</small><input name="address2" required value="${esc(k.address2||"")}"></label>`,
   phone:`<label class="fl2"><span>Phone number</span><input name="p1" type="tel" required value="${esc(ph[0]||u.phone||"")}" placeholder="097..."></label>
    <label class="fl2"><span>Second phone number ${two?"":"<i>optional</i>"}</span>${two?`<small class="note fdesc">Landlords and agents give two numbers.</small>`:""}<input name="p2" type="tel" ${two?"required":""} value="${esc(ph[1]||"")}"></label>
    <label class="fl2"><span>WhatsApp number</span><input name="whatsapp" type="tel" required value="${esc(k.whatsapp||ph[0]||u.phone||"")}"></label>`,
   ref:`<div class="row"><label class="fl2"><span>Referee 1 name</span><input name="r1n" required value="${esc((rf[0]||{}).name||"")}"></label><label class="fl2"><span>Referee 1 phone</span><input name="r1p" type="tel" required value="${esc((rf[0]||{}).phone||"")}"></label></div>
    <div class="row"><label class="fl2"><span>Referee 2 name <i>optional</i></span><input name="r2n" value="${esc((rf[1]||{}).name||"")}"></label><label class="fl2"><span>Referee 2 phone <i>optional</i></span><input name="r2p" type="tel" value="${esc((rf[1]||{}).phone||"")}"></label></div>`,
   id:`<div class="seg" id="kidt"><button type="button" class="${idType==="nrc"?"on":""}" data-v="nrc">NRC</button><button type="button" class="${idType==="passport"?"on":""}" data-v="passport">Passport</button></div>
    <label class="fl2"><span id="kidl">${idType==="passport"?"Passport":"NRC"} number</span><input name="idNumber" required value="${esc(k.idNumber||"")}"></label>
    <div class="row"><label class="fl2"><span>Photo of the front</span><input type="file" id="kidf" accept="image/*,.pdf"><small class="note" style="margin:0">${k.idFront?"Added: "+esc(k.idFront):"Not added yet"}</small></label>
    <label class="fl2"><span>Photo of the back</span><input type="file" id="kidb" accept="image/*,.pdf"><small class="note" style="margin:0">${k.idBack?"Added: "+esc(k.idBack):"Not added yet"}</small></label></div>
    <p class="note" style="margin:0">For now the ID photos stay on your phone or computer. REZ checks the ID in person.</p>`};
  return`<div class="wiz"><div class="wizhead"><span class="note" style="margin:0">Step ${i+1} of ${KSTEPS.length} · ${pr.done} of ${pr.total} done</span>
   <div class="wizbar" role="progressbar" aria-valuemin="0" aria-valuemax="${pr.total}" aria-valuenow="${pr.done}"><i style="width:${Math.round(100*pr.done/pr.total)}%"></i></div>
   <ol class="wizsteps">${KSTEPS.map((x,j)=>`<li class="${pr.steps[j]?"ok":""}${j===i?" on":""}"><button type="button" data-step="${j}" aria-label="${esc(x.t)}">${pr.steps[j]?"✓":j+1}</button></li>`).join("")}</ol></div>
   <h3 style="margin:4px 0 2px">${esc(s.t)}</h3><p class="note" style="margin:0 0 10px">${esc(s.d)}</p>
   <form class="f" id="wf">${fields[s.k]}<p class="note" id="werr" style="color:#c33;margin:0"></p>
   <div class="wizbtns">${i?`<button type="button" class="pill pill-ghost" id="wback">Back</button>`:"<span></span>"}<button class="pill pill-green">${i===KSTEPS.length-1?"Save and finish":"Save and continue"}</button></div></form></div>`};
 const draw=()=>{const w=$("#wizwrap");w.innerHTML=body();bind()};
 const bind=()=>{const s=KSTEPS[i],f=$("#wf");
  $("#wizwrap").querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{i=+b.dataset.step;draw()});
  const bk=$("#wback");if(bk)bk.onclick=()=>{i--;draw()};
  const kp=$("#kph");if(kp)kp.onchange=async e=>{const fl=e.target.files[0];if(!fl)return;try{photo=await compressAvatar(fl);$("#kav").innerHTML=avatar({...DB.user(),photo},80)}catch(x){toast("That photo couldn't be read")}};
  const kt=$("#kidt");if(kt)kt.onclick=e=>{const b=e.target.closest("button");if(!b)return;idType=b.dataset.v;kt.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("#kidl").textContent=(idType==="passport"?"Passport":"NRC")+" number"};
  f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f)),k={...(DB.user().kyc||{})};
   try{if(s.k==="photo"){if(!photo&&!DB.user().photo)throw Error("Add a photo of your face");if(String(d.fullName).trim().split(/\s+/).length<2)throw Error("Give your first and last name")}
    const base={fullName:k.fullName,address1:k.address1,address2:k.address2,phones:k.phones||[],whatsapp:k.whatsapp,referees:k.referees||[],idType:k.idType,idNumber:k.idNumber};
    const ff=$("#kidf")&&$("#kidf").files[0],fb=$("#kidb")&&$("#kidb").files[0];
    const patch={photo:{fullName:d.fullName,photo},addr:{address1:d.address1,address2:d.address2},phone:{phones:[d.p1,d.p2],whatsapp:d.whatsapp},ref:{referees:[{name:d.r1n,phone:d.r1p},{name:d.r2n,phone:d.r2p}]},id:{idType,idNumber:d.idNumber,idFront:ff?ff.name:"",idBack:fb?fb.name:""}}[s.k];
    DB.saveKyc({...base,...patch});photo=null;
    const st2=kycProgress(DB.user(),role).steps,nx=st2.findIndex((ok,j)=>!ok&&j>i),nx2=nx<0?st2.findIndex(ok=>!ok):nx;if(nx2>=0&&!(nx<0&&i===KSTEPS.length-1&&nx2<=i)){i=nx2;draw()}else{closeSheet();const m=DB.kycMissing(DB.user(),role);toast(m.length?"Saved. Still to add: "+m.join(", "):"Your details are complete");(onDone||rerender)()}}
   catch(x){$("#werr").textContent=x.message}}};
 modal(`<div id="wizwrap"></div>`);draw()}
/** v8.6: the account's details card: progress and a button to carry on. */
function detailsCardHTML(u,role){const pr=kycProgress(u,role),m=DB.kycMissing(u,role);return`<div class="card box dcard"><div class="sechead"><h3>Your details</h3><span class="note" style="margin:0">${pr.done} of ${pr.total} done</span></div>
 <div class="wizbar"><i style="width:${Math.round(100*pr.done/pr.total)}%"></i></div>
 <p class="note" style="margin:8px 0 10px">${m.length?`REZ needs these before you ${role==="tenant"?"apply for a home":"work as a "+role}. Still to add: ${esc(m.join(", "))}.`:"Complete. REZ has what it needs."}</p>
 <button type="button" class="pill ${m.length?"pill-green":"pill-ghost"} sm" id="dwiz">${m.length?(pr.done?"Continue":"Start"):"Review details"}</button></div>`}
/** Square-crops and shrinks a profile photo to 320px so it stays small. */
function compressAvatar(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(i.width,i.height),c=document.createElement("canvas");c.width=c.height=320;c.getContext("2d").drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,320,320);res(c.toDataURL("image/jpeg",.8))};i.onerror=rej;i.src=r.result};r.onerror=rej;r.readAsDataURL(f)})}
/** v7: plans and boost prices on their own page. */
function pricingView(){
 app.innerHTML=`<div class="fade" style="padding-top:16px"><h1 class="pagetitle">Plans for landlords</h1>${pricingHTML()}
 <div class="card box"><h3>Ready to list?</h3><p class="note">Create an account, confirm your email, then tap Become a landlord on your account. You pay the first month once REZ approves you.</p><a class="pill pill-green" href="#/account">Go to my account</a></div></div>`;
 bindBoost($("#pboost"));bindBoostCalc(app);
}
/** v7: contact on its own page. */
function contactView(){
 app.innerHTML=`<div class="fade widepage" style="padding-top:16px"><h1 class="pagetitle">Contact REZ</h1>
 <section id="contact" class="card cta"><h2>Need a hand?</h2><p>Listing a home or looking for one — message us on WhatsApp.</p><a class="pill pill-gold" href="${wa("Hi REZ, I'd like to list my property / ask about a rental.")}" target="_blank" rel="noopener">Chat on WhatsApp</a><p class="note light">REZ customer service · ${esc(CFG.WHATSAPP_DISPLAY)}</p></section></div>`;
}
/** v7: recommended homes as a moving strip. Featured (boosted) homes come first. */
function recMarquee(c){
 const feat=DB.publicListings().filter(isFeat);
 const seen=new Set(),list=[...feat,...recommend(c,12)].filter(l=>!seen.has(l.id)&&seen.add(l.id)).slice(0,14);
 if(!list.length)return"";
 const item=l=>`<a class="mq-card" href="#/l/${l.id}" draggable="false"><div class="mq-ph"><img src="${esc(l.photos?.[0]||"img/p1.jpg")}" alt="" draggable="false" loading="lazy">${tags(l)}</div><div class="mq-meta"><span class="city">${esc(l.city)} · ${TYPES[l.type]||esc(l.type)}</span><b>${esc(l.title)}</b><span class="pr">${K(l.rent)}<small> /month</small></span></div></a>`;
 const cards=list.map(item).join("");
 return`<section id="recs" class="recs"><div class="sechead"><h2>Recommended for you</h2></div>
 <div class="mqwrap"><button type="button" class="mqarr mqprev" aria-label="Previous homes"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="marquee" id="mq" tabindex="0" aria-label="Recommended homes"><div class="mq-track">${cards}${list.length>2?cards:""}</div></div><button type="button" class="mqarr mqnext" aria-label="More homes"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></section>`}
/** Moves the strip left to right. Stops on hover, touch or focus; drag with the mouse to browse; click a home to open it. */
function bindMarquee(root){const mq=root&&root.querySelector("#mq");if(!mq)return;
 // v8.4: arrows step one home left or right. The strip pauses for a few seconds so the person can look.
 root.querySelectorAll(".mqarr").forEach(b=>b.onclick=()=>{const c=mq.querySelector(".mq-card"),step=c?c.getBoundingClientRect().width+14:280;mq.dispatchEvent(new Event("mouseenter"));
  const hw=mq.querySelector(".mq-track").scrollWidth/2;let x=mq.scrollLeft+(b.classList.contains("mqprev")?-step:step);if(hw>0){if(x<=0){mq.scrollLeft+=hw;x+=hw}else if(x>=hw*1.5){mq.scrollLeft-=hw;x-=hw}}mq.scrollTo?mq.scrollTo({left:x,behavior:"smooth"}):(mq.scrollLeft=x);clearTimeout(mq._arr);mq._arr=setTimeout(()=>mq.dispatchEvent(new Event("mouseleave")),4000)});const tr=mq.querySelector(".mq-track");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;let paused=reduce,drag=null,moved=false,resume;
 const half=()=>tr.scrollWidth/2;
 requestAnimationFrame(()=>{if(tr.children.length>2)mq.scrollLeft=half()});
 const speed=.6;let last=performance.now();
 const step=t=>{if(!document.body.contains(mq))return;const dt=Math.min(50,t-last);last=t;
  if(!paused&&!drag&&tr.children.length>2){mq.scrollLeft-=speed*dt/16;if(mq.scrollLeft<=1)mq.scrollLeft+=half()}
  requestAnimationFrame(step)};
 requestAnimationFrame(step);
 const stop=()=>{paused=true;clearTimeout(resume)},go=(ms=600)=>{clearTimeout(resume);resume=setTimeout(()=>{paused=reduce},ms)};
 mq.addEventListener("mouseenter",stop);mq.addEventListener("mouseleave",()=>{drag=null;go()});
 mq.addEventListener("focusin",stop);mq.addEventListener("focusout",()=>go());
 mq.addEventListener("touchstart",stop,{passive:true});mq.addEventListener("touchend",()=>go(2500));
 mq.addEventListener("wheel",()=>{stop();go(2500)},{passive:true});
 mq.addEventListener("mousedown",e=>{drag={x:e.clientX,s:mq.scrollLeft};moved=false;mq.classList.add("grab")});
 addEventListener("mouseup",()=>{drag=null;mq.classList.remove("grab")});
 mq.addEventListener("mousemove",e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5)moved=true;let v=drag.s-dx;const h=half();if(tr.children.length>2){if(v<=0){v+=h;drag.s+=h}else if(v>=h*2-mq.clientWidth){v-=h;drag.s-=h}}mq.scrollLeft=v});
 mq.addEventListener("click",e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
}
// ---------- Boost weeks selector (1–20 weeks, 5 recommended, live total) ----------
/** Weeks control: stepper + slider. Recommended week is marked on the track. */
const boostWidget=(w)=>`<div class="bw" data-w="${w}">
 <div class="bwrow"><button type="button" class="step" data-d="-1" aria-label="Fewer weeks">−</button><div class="bwv"><b class="bwn">${w}</b><span class="bwu"> week${w>1?"s":""}</span><small class="bwd">${bwDesc(w)}</small></div><button type="button" class="step" data-d="1" aria-label="More weeks">+</button></div>
 <input type="range" class="bwr" min="${BOOST.minWeeks}" max="${BOOST.maxWeeks}" value="${w}" aria-label="Boost weeks">
 <div class="bwmarks" aria-hidden="true"><span>1</span><span class="recmark">★ ${BOOST.recommendedWeeks} recommended</span><span>${BOOST.maxWeeks}</span></div>
 <div class="bwt"><span>${K(BOOST.week)} × <span class="bwn2">${w}</span> week(s)</span><b class="bwtotal">${K(w*BOOST.week)}</b></div>
 <p class="note bwrec" style="margin:0">${w===BOOST.recommendedWeeks?`Recommended: ${BOOST.recommendedWeeks} weeks.`:`Recommended: ${BOOST.recommendedWeeks} weeks. You picked ${w}.`}</p></div>`;
const bwDesc=w=>w===BOOST.recommendedWeeks?"Covers a full paid month (about 4.3 weeks)":w===4?"28 days — a little short of a calendar month":`${w*7} days`;
function bindBoost(root,onChange){const el=root&&root.querySelector(".bw");if(!el)return;const setW=w=>{w=Math.max(BOOST.minWeeks,Math.min(BOOST.maxWeeks,w||1));el.dataset.w=w;
  el.querySelector(".bwn").textContent=w;el.querySelector(".bwn2").textContent=w;el.querySelector(".bwu").textContent=` week${w>1?"s":""}`;el.querySelector(".bwd").textContent=bwDesc(w);const rec=el.querySelector(".bwrec");if(rec)rec.textContent=w===BOOST.recommendedWeeks?`Recommended: ${BOOST.recommendedWeeks} weeks.`:`Recommended: ${BOOST.recommendedWeeks} weeks. You picked ${w}.`;
  el.querySelector(".bwtotal").textContent=K(w*BOOST.week);el.querySelector(".bwr").value=w;onChange&&onChange(w)};
 el.querySelectorAll(".step").forEach(b=>b.onclick=()=>setW(+el.dataset.w+ +b.dataset.d));el.querySelector(".bwr").oninput=e=>setW(+e.target.value);return()=>+el.dataset.w}
/** Formats package + boost estimate line, e.g. K200 + 4 weeks × K100 = K600. */
function packageBoostLine(planId,weeks,pct=0){const x=DB.packageBoostQuote(planId,weeks,pct);const boostPart=x.total<x.was?`${K(x.weekRate)} (−${x.pct}%)`:`${K(x.weekRate)}`;
 return{...x,html:`${K(x.base)} + ${x.weeks} week${x.weeks>1?"s":""} × ${boostPart} = <b>${K(x.estimated)}</b>`,text:`${K(x.base)} + ${x.weeks} weeks × ${K(x.weekRate)} = ${K(x.estimated)}`}}
// v5: "Apply for a discount". One offer per listing, held for BOOST_DISCOUNT_OFFER_HOURS, so re-ticking or reloading shows the same offer.
function boostSheet(l){const allowDisc=!!CFG.BOOST_DISCOUNT_ENABLED;const band=allowDisc?DB.discountBand():{off:true};let offer=allowDisc?DB.boostOffer(l.id):null,on=!!offer;const paused="Discount offers are paused while boost demand is high. Check again later.";
 sheet(`<h3>Boost: ${esc(l.title)}</h3><p class="note" style="margin:0">Shown first in search with a gold ★ Featured badge. Pick how many weeks.</p>${boostWidget(BOOST.recommendedWeeks)}
 ${allowDisc?`<div class="card box disc" id="bdbox"><label class="ck"><input type="checkbox" id="bdisc" ${on?"checked":""} ${band.off&&!offer?"disabled":""}> Apply for a discount </label>
  <p class="note" id="bdnote" style="margin:0">${band.off&&!offer?paused:`Tick to see your discount offer: ${band.min}% to ${band.max}% off, depending on current demand. One offer per listing, held for ${CFG.BOOST_DISCOUNT_OFFER_HOURS} hours. A boost never costs less than ${K(CFG.BOOST_PRICE_FLOOR_PER_WEEK)} a week.`}</p>
  <div id="boffer" class="offer hide"></div></div>`:""}
 <p class="note" style="margin:0" id="bwend"></p><button class="pill pill-gold" id="bwgo">Continue to payment</button><button class="pill pill-ghost" id="cx">Cancel</button>`);
 const q=w=>on&&offer?DB.boostQuote(w,offer.pct,offer):DB.boostQuote(w,0);
 const paint=w=>{$("#bwend").textContent=`Featured until about ${D(Math.max(DB.now(),l.boostUntil||0)+w*7*DB.DAY)}.`;const x=q(w);
  $("#sheet .bwtotal").innerHTML=x.total<x.was?`<s class="was">${K(x.was)}</s> ${K(x.total)}`:K(x.total);
  const bo=$("#boffer");if(!bo)return;if(!(on&&offer))return bo.classList.add("hide");bo.classList.remove("hide");
  bo.innerHTML=`<div class="sechead"><b>Your discount offer</b><span class="offpct">${offer.pct}% off</span></div><p class="offline">Was <s class="was">${K(x.was)}</s> · now <b class="now">${K(x.total)}</b> for ${w} week${w>1?"s":""} · you save ${K(x.saved)}</p><small class="note">${x.floorApplied?`Capped at the ${K(offer.floorPerWeek)}/week minimum price. `:""}Held for this listing until ${esc(new Date(offer.expires).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}.</small>`};
 const gw=bindBoost($("#sheet"),paint);paint(gw());
 const cb=$("#bdisc");if(cb)cb.onchange=()=>{if(cb.checked){try{offer=DB.getBoostOffer(l.id)}catch(e){cb.checked=false;return toast(e.message)}
   if(!offer){cb.checked=false;cb.disabled=true;$("#bdnote").textContent=paused;on=false}else on=true}else on=false;paint(gw())};
 $("#cx").onclick=closeSheet;
 $("#bwgo").onclick=()=>{const w=gw(),x=q(w),d=on&&offer&&x.total<x.was?{offerId:offer.id,pct:offer.pct,was:x.was,floorApplied:x.floorApplied}:null;
  payFlow({purpose:"boost",amount:x.total,weeks:w,listingId:l.id,discount:d,label:`Boost ${w} week${w>1?"s":""}: ${l.title}${d?` (${d.pct}% discount offer)`:""}`,onDone:rerender})}}
function home2(){const y=scrollY;clearMaps();listingsView();scrollTo(0,y)}
function grid(){
 let list=DB.publicListings();
 if(F.provinces.length)list=list.filter(l=>F.provinces.includes(provinceOf(l.city)));
 if(F.cities.length)list=list.filter(l=>F.cities.includes(l.city));
 if(F.types.length)list=list.filter(l=>F.types.includes(l.type));
 if(F.price!=null){const[,a,b]=PRICES[F.price];list=list.filter(l=>l.rent>=a&&l.rent<=b)}
 list=list.filter(l=>l.rent<=F.max);sortF(list);
 const where=F.cities.length?F.cities:F.provinces.map(p=>p+" Province");const empty=`<p class="empty">No listings${where.length?` in ${esc(where.join(", "))}`:" yet"}. <a href="#/account">List your property</a></p>`;
 $("#grid").innerHTML=list.length?list.map(card).join(""):empty;const lc=$("#lcount");if(lc)lc.textContent=`${list.length} home${list.length===1?"":"s"}`;
 bindPhotoCarousels($("#grid"));
}
const pricingHTML=()=>`<section id="pricing"><div class="sechead"><h2>List your property</h2></div>
<p class="note">Landlords pay a monthly subscription to advertise. Tenants search free.</p><div class="tiers t4">
${CFG.PLANS.map(p=>`<div class="card tier pickable${p.popular?" best":""}" data-pick="${p.id}" role="button" tabindex="0" aria-pressed="false">${p.popular?'<span class="pop">Most popular</span>':p.tag?`<span class="pop start">${esc(p.tag)}</span>`:""}<h3>${esc(p.name)} </h3><p class="amt">${K(p.price)}<small>/mo</small></p><ul>${p.perks.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><span class="pickmark">Selected</span><button type="button" class="pill pill-ghost sm pickbtn">Choose ${esc(p.name)}</button></div>`).join("")}
<div class="card tier"><h3>Boost / Featured </h3><p class="amt">${K(BOOST.week)}<small>/week</small></p><ul><li>Shown first in search</li><li>Gold ★ Featured badge</li><li>Choose 1 to ${BOOST.maxWeeks} weeks</li></ul></div></div>
<div class="card box boostcalc" id="pboost"><div class="sechead"><h3>Boost calculator</h3></div>
<p class="note" style="margin:0 0 8px">Pick a package, then how many weeks to boost. The estimate updates as you move the slider.</p>
<div class="chips" id="bcplan">${CFG.PLANS.map((p,i)=>`<button type="button" class="chip${i===0?" on":""}" data-plan="${p.id}">${esc(p.name)} ${K(p.price)}</button>`).join("")}</div>
${boostWidget(BOOST.recommendedWeeks)}
<p class="bestline" id="bestline">${packageBoostLine("starter",BOOST.recommendedWeeks).html}</p>
</div>
<div class="card box vfee"><div><h3>✓ Property verification </h3><p class="note" style="margin:0">Yearly fee per property. A REZ inspector visits, checks the photos and claims are true, and the listing earns the Verified badge for 12 months. Re-verification is due each year. If a tenant finds it doesn't match, it's taken off the site.</p></div><p class="amt">${K(CFG.VERIFICATION_FEE)}<small> /year</small></p></div>
<p class="note">Pay by mobile money (MTN or Airtel), Binance (USDT, ETH or BTC), or PayPal. We'll send payment details after you submit.</p></section>`;
/** Wires the pricing-page boost calculator: plan chips + live package+boost estimate. */
/** v8.6: tapping a plan card selects it, updates the boost estimate and offers the next step. */
function bindPlanPick(root){const cards=[...root.querySelectorAll("[data-pick]")];if(!cards.length)return;
 const pick=id=>{cards.forEach(c=>{const on=c.dataset.pick===id;c.classList.toggle("picked",on);c.setAttribute("aria-pressed",on)});const b=root.querySelector(`#bcplan [data-plan="${id}"]`);if(b)b.click();
  const p=CFG.PLANS.find(x=>x.id===id),u=DB.user(),isLL=u&&(u.roles||[]).includes("landlord");let bar=root.querySelector("#plannext");if(!bar){root.querySelector(".tiers").insertAdjacentHTML("afterend",`<div class="plannext card box" id="plannext"></div>`);bar=root.querySelector("#plannext")}
  bar.innerHTML=`<p style="margin:0"><b>${esc(p.name)}</b> · ${K(p.price)} a month</p><a class="pill pill-green" href="${isLL?"#/account?role=landlord":u?"#/account?apply=landlord":"#/account"}">${isLL?"Change to this plan":u?"Become a landlord":"Create an account to list"}</a>`;
  try{sessionStorage.setItem("rez_planPick",id)}catch(e){}};
 cards.forEach(c=>{c.onclick=()=>pick(c.dataset.pick);c.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(c.dataset.pick)}}})}
function bindBoostCalc(root){bindPlanPick(root.closest?root.closest("#pricing")||root:root);const box=root&&root.querySelector("#pboost");if(!box)return;let planId="starter";
 const paint=w=>{const line=packageBoostLine(planId,w);const el=box.querySelector("#bestline");if(el)el.innerHTML=line.html};
 const gw=bindBoost(box,paint);paint(gw());
 box.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>{planId=b.dataset.plan;box.querySelectorAll("[data-plan]").forEach(x=>x.classList.toggle("on",x===b));paint(gw())})}

// ---------- Payments ----------
/** Shows payment method choices. We'll send details after submit — no account numbers here. */
function payFlow({purpose,amount,listingId,label,planId,weeks,discount,roleAppId,onDone}){const u=DB.user();
 sheet(`<h3>${esc(label)}</h3><p class="amt" style="margin:0">${discount?`<s class="was">${K(discount.was)}</s> `:""}${K(amount)}</p>${discount?`<p class="note" style="margin:0">Your discount: ${discount.pct}% off</p>`:""}
 <p class="note" style="margin:0">How would you like to pay?</p>
 <div class="paygrid">${CFG.PAY_METHODS.map(m=>`<button class="paybtn" data-m="${m.id}" style="--pc:${m.color}"><i>${m.icon}</i>${esc(m.name)}</button>`).join("")}</div>
 <p class="note" style="margin:0">We'll send payment details after you submit. Our team confirms payments.</p>
 <button class="pill pill-ghost" id="cx">Cancel</button>`);
 $("#cx").onclick=closeSheet;
 document.querySelectorAll(".paybtn").forEach(b=>b.onclick=()=>{const m=CFG.PAY_METHODS.find(x=>x.id===b.dataset.m);
  const p=DB.createPayment({purpose,listingId,landlord:u?.id,amount,method:m.id,planId,weeks,discount,roleAppId});
  const msg=`Hi REZ, I submitted a payment for ${label} by ${m.name}. Reference: ${p.ref}`;
  sheet(`<h3>Submitted</h3><p class="note">We'll send payment details for <b>${esc(m.name)}</b> shortly. Your reference is <b>${esc(p.ref)}</b>. Status stays pending until our team confirms.</p>
  <a class="pill pill-green" id="wap" target="_blank" href="${wa(msg)}">Message REZ on WhatsApp</a>
  <button class="pill pill-ghost" id="cp">Copy reference</button><button class="pill pill-ghost" id="cx">Done</button>`);
  $("#cp").onclick=()=>{navigator.clipboard?.writeText(p.ref);toast("Reference copied")};
  $("#cx").onclick=()=>{closeSheet();onDone&&onDone(p)};$("#wap").onclick=()=>{closeSheet();onDone&&onDone(p)};
 });
}

/** v7.3: who the landlord is and how tenants rate them. */
function landlordCardHTML(l){const o=!l.sample&&DB.userById(l.owner);
 if(!o)return`<div class="card box"><h3>About the landlord</h3><p class="note" style="margin:0">Landlord details show here for every home listed by a REZ landlord.</p></div>`;
 const r=DB.landlordRating(o.id),homes=DB.publicListings().filter(x=>x.owner===o.id).length,idOk=(o.roles||[]).includes("landlord");
 return`<div class="card box"><h3>About the landlord</h3><a class="llrow" href="#/u/${esc(o.id)}">${avatar(o,56)}<span><b>${esc(o.name)}</b><small>Member since ${esc(D(o.created))}</small></span></a>
 <p class="drate" style="margin:10px 0 6px">${stars(r.avg,r.count)}</p>
 <div class="badges">${idOk?`<span class="badge-r r-ok">✓ ID checked by REZ</span>`:""}<span class="badge-r">${homes} home${homes===1?"":"s"} on REZ</span></div>
 <a class="note" style="display:inline-block;margin:10px 0 0;color:var(--g);font-weight:700" href="#/u/${esc(o.id)}">View profile</a></div>`}
/** v7.3: a tenant the landlord accepted rates the home and the landlord, once. */
function rateSheet(l){let hs=0,ls=0;const starRow=id=>`<div class="starpick" id="${id}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" aria-label="${n} star${n>1?"s":""}">★</button>`).join("")}</div>`;
 modal(`<h3 style="margin:0">Rate ${esc(l.title)}</h3><p class="note" style="margin:0">Your first name, stars and comment show on the listing and the landlord's profile.</p>
 <form class="f" id="rvf"><span class="lbl">The home</span>${starRow("hs")}<span class="lbl">The landlord</span>${starRow("ls")}
 <div class="row"><label class="sf"><span>Moved in</span><input type="month" name="livedFrom"></label><label class="sf"><span>Moved out (leave empty if still there)</span><input type="month" name="livedTo"></label></div>
 <textarea name="comment" rows="3" maxlength="500" placeholder="What was it like to live here? (optional)"></textarea>
 <p class="note" id="rverr" style="color:#c33;margin:0"></p><button class="pill pill-green">Submit rating</button></form>`);
 const WORD=["","Poor","Fair","Good","Very good","Excellent"];
 const bind=(id,set)=>{const row=$("#"+id),paint=n=>row.querySelectorAll("button").forEach(x=>x.classList.toggle("on",+x.dataset.n<=n));let cur=0;
  row.insertAdjacentHTML("afterend",`<small class="starword" id="${id}w" aria-live="polite"></small>`);
  row.onclick=e=>{e.preventDefault();const b=e.target.closest("button");if(!b)return;cur=+b.dataset.n;set(cur);paint(cur);$("#"+id+"w").textContent=`${cur} of 5 · ${WORD[cur]}`};
  row.onmouseover=e=>{const b=e.target.closest("button");if(b)paint(+b.dataset.n)};row.onmouseleave=()=>paint(cur)};
 bind("hs",n=>hs=n);bind("ls",n=>ls=n);
 $("#rvf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{DB.addReview({listingId:l.id,homeStars:hs,landlordStars:ls,...d});closeSheet();toast("Thanks for rating");const L2=DB.listing(l.id),me=DB.user();swapPart(".hist",histHTML(L2,me));bindHist(L2);const dr=$(".drate");if(dr){const r=DB.listingRating(l.id);dr.innerHTML=stars(r.avg,r.count)}}catch(x){$("#rverr").textContent=x.message}};
}
/** v7.3: anyone signed in can report a safety problem; REZ checks it before it shows on the listing. */
const LREASONS=[["photos","The photos don't match the place"],["price","The price or deposit is different"],["taken","It's already taken"],["place","The location is wrong"],["scam","It looks like a scam"],["other","Something else"]];
/** v8.6: report a listing inside REZ. It goes to REZ admin under Listing reports. */
function listingReportSheet(l){const u=DB.user();modal(`<h3 style="margin:0">Report a problem with this listing</h3><p class="note" style="margin:0">REZ checks every report about <b>${esc(l.title)}</b>. The landlord doesn't see who reported it.</p>
 <form class="f" id="lrf"><fieldset class="reasons"><legend class="lbl" style="margin:0 0 6px">What's wrong?</legend>${LREASONS.map(([k,v])=>`<label class="ck"><input type="radio" name="reason" value="${k}" required> ${v}</label>`).join("")}</fieldset>
 <label class="fl2"><span>Tell us more <i>optional</i></span><textarea name="details" rows="3" maxlength="600" placeholder="What did you see?"></textarea></label>
 ${u?"":`<label class="fl2"><span>Phone or email <i>optional, so REZ can reply</i></span><input name="contact" autocomplete="email"></label>`}
 <p class="note" id="lrerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Send report to REZ</button></form>`);
 $("#lrf").onsubmit=e=>{e.preventDefault();try{DB.reportListing({listingId:l.id,...Object.fromEntries(new FormData(e.target))});closeSheet();toast("Thanks. REZ will check this listing.")}catch(x){$("#lrerr").textContent=x.message}}}
function incidentSheet(l){modal(`<h3 style="margin:0">Report a safety problem</h3><p class="note" style="margin:0">REZ checks every report before it shows on <b>${esc(l.title)}</b>. If someone is in danger now, call emergency services first.</p>
 <form class="f" id="icf"><label class="sf"><span>What happened</span><select name="kind" required><option value="">Choose one</option>${INCIDENTS.map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
 <label class="sf"><span>When (month)</span><input type="month" name="when"></label>
 <textarea name="details" rows="3" maxlength="600" required placeholder="What happened, and has it been fixed?"></textarea>
 <p class="note" id="icerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Send report to REZ</button></form>`);
 $("#icf").onsubmit=e=>{e.preventDefault();try{DB.reportIncident({listingId:l.id,...Object.fromEntries(new FormData(e.target))});closeSheet();toast("Report sent. REZ will check it.")}catch(x){$("#icerr").textContent=x.message}};
}
// ---------- Detail ----------
/** v8.3: listing gallery. Big photo with left and right arrows (also swipe and the arrow keys), a counter, and a row of every photo below it. */
function galleryHTML(photos){const list=(photos&&photos.length?photos:["img/p1.jpg"]);const one=list.length<2;
 const arrow=(dir,d)=>`<button type="button" class="garr g${dir}" data-go="${dir==="prev"?-1:1}" aria-label="${dir==="prev"?"Previous":"Next"} photo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
 return`<div class="gallery" tabindex="0" aria-label="Photos of this home"><div class="gmain">${list.map((src,i)=>`<img class="gimg${i?"":" on"}" src="${esc(src)}" alt="Photo ${i+1} of ${list.length}" ${i?'loading="lazy"':""} draggable="false">`).join("")}
 ${one?"":arrow("prev","M15 5l-7 7 7 7")+arrow("next","M9 5l7 7-7 7")+`<span class="gcount" aria-live="polite">1 / ${list.length}</span>`}</div>
 ${one?"":`<div class="gthumbs" role="list">${list.map((src,i)=>`<button type="button" class="gthumb${i?"":" on"}" data-i="${i}" role="listitem" aria-label="Show photo ${i+1}"><img src="${esc(src)}" alt="" loading="lazy" draggable="false"></button>`).join("")}</div>`}</div>`}
function bindGallery(root){const g=(root||document).querySelector(".gallery");if(!g)return;const imgs=[...g.querySelectorAll(".gimg")],th=[...g.querySelectorAll(".gthumb")],cnt=g.querySelector(".gcount");if(imgs.length<2)return;let i=0;
 const show=n=>{i=(n+imgs.length)%imgs.length;imgs.forEach((x,j)=>x.classList.toggle("on",j===i));th.forEach((x,j)=>x.classList.toggle("on",j===i));if(cnt)cnt.textContent=`${i+1} / ${imgs.length}`;const t=th[i];if(t&&t.parentElement){const p=t.parentElement;{const x=t.offsetLeft-(p.clientWidth-t.clientWidth)/2;p.scrollTo?p.scrollTo({left:x,behavior:"smooth"}):(p.scrollLeft=x)}}};
 g.querySelectorAll(".garr").forEach(b=>b.onclick=e=>{e.preventDefault();show(i+ +b.dataset.go)});
 th.forEach(b=>b.onclick=()=>show(+b.dataset.i));
 g.onkeydown=e=>{if(e.key==="ArrowLeft"){e.preventDefault();show(i-1)}if(e.key==="ArrowRight"){e.preventDefault();show(i+1)}};
 const m=g.querySelector(".gmain");let sx=null;m.addEventListener("touchstart",e=>{sx=e.touches[0].clientX},{passive:true});m.addEventListener("touchend",e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>40)show(i+(dx<0?1:-1))})}
/** v8.2: the listing's ratings and history card, rebuilt on its own after someone rates or reports. */
function histHTML(l,u){const lr=DB.listingRating(l.id),llr=DB.landlordRating(l.owner),rez=DB.pastTenants(l.id),inc=DB.incidents(l.id,{confirmedOnly:true}),revs=DB.reviews(l.id),sp=DB.ratingSpread(l.id);
 const total=l.pastTenants!=null?Math.max(l.pastTenants,rez):rez,since=l.lettingSince,starRow=(n,cls="")=>`<span class="stars ${cls}" aria-hidden="true"><span class="st-on">${"★".repeat(n)}</span><span class="st-off">${"★".repeat(5-n)}</span></span>`;
 return`<div class="card box hist"><h3>Ratings and history</h3>
 <div class="hsum">
  <div class="hscore">${lr.count?`<b class="hbig">${lr.avg.toFixed(1)}</b>${starRow(Math.round(lr.avg),"lg")}<span class="note" style="margin:0">${lr.count} rating${lr.count===1?"":"s"} from past tenants</span>`:`<b class="hbig hnone">–</b>${starRow(0,"lg")}<span class="note" style="margin:0">No ratings yet</span>`}</div>
  ${lr.count?`<ul class="hbars" aria-label="How tenants rated this home">${sp.map((c,i)=>`<li><span>${5-i}</span><span class="st-on">★</span><i><b style="width:${Math.round(100*c/lr.count)}%"></b></i><em>${c}</em></li>`).join("")}</ul>`:""}
 </div>
 <dl class="hfacts">
  <div><dt>Past tenants</dt><dd>${total?`<b>${total}</b>${since?` since ${since}`:""}`:"<b>None recorded</b>"}${rez?`<small>${rez} through REZ</small>`:""}</dd></div>
  <div><dt>Landlord rating</dt><dd>${llr.count?`<b>${llr.avg.toFixed(1)}</b> ${starRow(Math.round(llr.avg))}`:"<b>No ratings yet</b>"}</dd></div>
  <div><dt>Safety record</dt><dd><b class="${inc.length?"bad":"ok"}">${inc.length?`${inc.length} incident${inc.length===1?"":"s"} confirmed`:"No incidents reported"}</b></dd></div>
 </dl>
 ${inc.length?`<ul class="inclist">${inc.map(i=>`<li><b>${esc(INCL[i.kind]||i.kind)}</b>${i.when?` · ${esc(i.when)}`:""}<br><span class="note" style="margin:0">${esc(i.details)}</span></li>`).join("")}</ul>`:""}
 ${revs.length?`<div class="revs">${revs.slice(0,4).map(r=>`<article class="rev"><div class="rev-h"><span class="rav">${esc((r.tenantName||"T")[0])}</span><div><b>${esc(r.tenantName||"Tenant")}</b><span class="note" style="margin:0;display:block">Lived here ${r.livedFrom?esc(r.livedFrom)+(r.livedTo?" to "+esc(r.livedTo):" to now"):""}</span></div>${starRow(r.homeStars)}</div>${r.comment?`<p>${esc(r.comment)}</p>`:""}${r.reply?`<p class="rezreply"><b>REZ replied:</b> ${esc(r.reply)}</p>`:""}</article>`).join("")}</div>${revs.length>4?`<p class="note" style="margin:8px 0 0">${revs.length-4} more rating${revs.length-4===1?"":"s"}</p>`:""}`:""}
 <p class="note" style="margin:12px 0 0">Ratings come from people who lived here.${revs.some(r=>r.sample)?" The ratings on this preview are samples for testing.":""}</p>
 <div class="btns" style="margin-top:12px">${DB.canReview(l.id)?`<button class="pill pill-green sm" id="rate">Rate this home</button>`:""}${u?`<button class="pill pill-ghost sm" id="increp">Report a safety problem</button>`:""}</div></div>`}
function bindHist(l){const rb=$("#rate");if(rb)rb.onclick=()=>rateSheet(l);const ib=$("#increp");if(ib)ib.onclick=()=>incidentSheet(l)}
/** Swap one part of the page without redrawing the rest. */
function swapPart(sel,html){const el=$(sel);if(!el)return null;const t=document.createElement("div");t.innerHTML=html.trim();const n=t.firstElementChild;el.replaceWith(n);return n}
function detail(id){
 const l=DB.listing(id),u=DB.user();
 if(!l||(l.status!=="active"&&l.owner!==u?.id&&!isStaff(u))){app.innerHTML="<div class='card box' style='margin-top:20px'><h3>This listing isn't available right now</h3><p class='note'>It may be occupied or waiting for verification. <a href='#/' style='color:var(--g);font-weight:700'>Browse other homes</a></p></div>";return}
 if(l.owner!==u?.id&&!isStaff(u))DB.trackView(id);
 // carousels bound after HTML set
 const meets=(u?.meets||{})[id]||[],saved=u?.saved?.includes(id);
 const prov=provinceOf(l.city),lr=DB.listingRating(l.id),pt=DB.pastTenants(l.id),inc=DB.incidents(l.id,{confirmedOnly:true}),revs=DB.reviews(l.id);
 app.innerHTML=`<div class="detail fade">${l.status!=="active"?`<div class="status-banner" style="margin:8px 0">Not public yet: ${esc(SLABEL[l.status])}. Only you and REZ staff can see this.</div>`:""}
 <div class="dtop">
  <div class="dleft"><div class="detail-hero">${galleryHTML(l.photos)}${tags(l)}</div>
  <div class="card box dloc"><div class="dloc-h"><h3>Location</h3><span class="note">${esc(l.address||l.city)}</span></div><div class="mini" id="mini"></div><div class="dloc-b"><button class="pill pill-gold sm" id="dir">Directions</button><a class="pill pill-ghost sm" id="sv3d" target="_blank" rel="noopener" href="${sv3d(l)}">Street View</a><a class="pill pill-ghost sm" id="sat3d" target="_blank" rel="noopener" href="${sat3d(l)}">3D satellite</a></div></div></div>
  <aside class="dsum card box">
   <h1 class="dtitle">${esc(l.title)}</h1>
   <p class="dplace">${esc(TYPES[l.type]||"")} · ${esc(l.address||l.city)}${prov?`, ${esc(prov)} Province`:""}</p>
   <p class="drate">${stars(lr.avg,lr.count)}</p>
   <div class="kv"><div><small>Monthly rent</small><b>${K(l.rent)}</b></div><div><small>Security deposit</small><b>${+l.deposit?K(l.deposit):"None"}</b></div><div><small>Upfront</small><b>${+l.upfront?l.upfront+" month"+(+l.upfront===1?"":"s"):"None"}</b></div><div><small>Yard / plot</small><b style="font-size:15px">${esc(l.yard||"—")}</b></div></div>
   <p class="movein">${(()=>{const m=Math.max(1,+l.upfront||0),dp=+l.deposit||0;return`Move-in cost: ${K(l.rent*m)} rent${m>1?` (${m} months)`:""}${dp?` + ${K(dp)} deposit`:""} = <b>${K(l.rent*m+dp)}</b>`})()}</p>
   ${l.owner!==u?.id?`<button class="pill pill-green applybtn" id="apply">Apply to rent this home</button><p class="note" style="margin:-4px 0 0;font-size:13px">Opens a short form. Nothing is sent until you press Submit.</p>`:""}
   <div class="btns dact"><button class="pill pill-ghost" id="sv">${saved?"♥ Saved":"♡ Save"}</button><a class="pill pill-ghost" id="enq" target="_blank" href="${wa("Hi, I'm interested in: "+l.title+" ("+l.city+") on REZ Homes")}">WhatsApp</a></div>
   ${!l.sample&&DB.userById(l.owner)?(o=>`<a class="listedby" href="#/u/${esc(o.id)}">${avatar(o,40)}<span><small>Listed by</small><b>${esc(o.name)}</b></span></a>`)(DB.userById(l.owner)):""}
   <button class="role-quiet" id="rep">Report a problem with this listing</button>
  </aside>
 </div>
 <div class="dcols">
  ${vvv(l)&&!l.sample&&l.inspection?`<div class="card box"><h3 class="vh">Verified</h3><p class="note" style="margin:0">Inspected by ${esc(l.inspection.inspector)} on ${esc(D(l.inspection.date))}. Photos and claims checked on site.${l.verifiedUntil?` Valid until ${esc(D(l.verifiedUntil))}.`:""}</p></div>`:""}
  ${l.leavingDate?`<div class="card box"><b>Available from ${esc(D(l.leavingDate))}</b><p class="note" style="margin:4px 0 0">The current tenant is moving out. Apply now to be next.</p></div>`:""}
  <div class="card box"><h3>What the landlord asks for</h3>${(l.criteria||[]).length?`<ul class="reqlist">${l.criteria.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>`:"<p class='note' style='margin:0'>No special requirements.</p>"}<p class="note" style="margin:10px 0 0">You'll confirm these in the application.</p></div>
  ${(l.rules||[]).length?`<div class="card box"><h3>House rules</h3><ol class="rulelist">${l.rules.map(r=>`<li>${esc(r)}</li>`).join("")}</ol></div>`:""}
  ${landlordCardHTML(l)}
  ${histHTML(l,u)}
  <div class="card box"><h3>Amenities</h3><div class="fl">${(l.amenities||[]).map(a=>`<span class="chip">${esc(a)}</span>`).join("")||"<p class='note'>Not listed.</p>"}</div></div>
 </div>
 ${recHTML("Similar homes","Same town, type or price range",recommend({cities:[l.city],types:[l.type],rent:l.rent},4,l.id))}</div>`;
 const m=mkMap("mini",[l.lat,l.lng],15,true);L.marker([l.lat,l.lng]).addTo(m);
 bindGallery(app);bindPhotoCarousels(app);
 $("#dir").onclick=()=>{if(l.owner!==u?.id)DB.trackVisit(id,"directions");dirSheet(l)};
 $("#enq").onclick=()=>DB.addEnquiry({listingId:id,landlord:l.owner,channel:"whatsapp",tenant:u?.id||null});
 $("#rep").onclick=()=>listingReportSheet(l);
 $("#sv").onclick=e=>{const me=DB.user();if(!me||!DB.isVerified(me))return location.hash="#/account";const s=me.saved||[],on=s.includes(id);DB.updateUser({saved:on?s.filter(x=>x!==id):[...s,id]});e.currentTarget.textContent=on?"♡ Save":"♥ Saved";e.currentTarget.setAttribute("aria-pressed",String(!on));toast(on?"Removed from saved":"Saved")};
 bindHist(l);
 const ab=$("#apply");if(ab)ab.onclick=()=>{if(!u||!DB.isVerified(u))return location.hash="#/account";if(DB.kycMissing(u,"tenant").length){toast("Add your details first. It takes a minute.");return detailsWizard("tenant",null,()=>{if(!DB.kycMissing(DB.user(),"tenant").length)applySheet(DB.listing(id));else rerender()})}applySheet(l)};
}
function sheet(html){const s=$("#sheet");s.innerHTML=`<div class="in">${html}</div>`;s.classList.remove("hide");s.onclick=e=>{if(e.target===s)closeSheet()}}
const closeSheet=()=>{const s=$("#sheet");s.classList.add("hide");s.classList.remove("modal")};
function dirSheet(l){
 sheet(`<h3>Directions to ${esc(l.title)}</h3><p class="note">${esc(l.address)}</p><a class="pill pill-green" id="go" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}">Start trip now</a><button class="pill pill-gold" id="later">Save trip for later</button><button class="pill pill-ghost" id="cx">Cancel</button>`);
 $("#go").onclick=closeSheet;$("#cx").onclick=closeSheet;
 $("#later").onclick=()=>{const u=DB.user();const t={id:l.id,title:l.title,lat:l.lat,lng:l.lng,at:Date.now()};if(u)DB.updateUser({trips:[...(u.trips||[]).filter(x=>x.id!==l.id),t]});else{const g=JSON.parse(localStorage.getItem((CFG.STORAGE_PREFIX||"rez_")+"guestTrips")||"[]").filter(x=>x.id!==l.id);g.push(t);localStorage.setItem((CFG.STORAGE_PREFIX||"rez_")+"guestTrips",JSON.stringify(g))}closeSheet();toast("Trip saved. Find it in Saved.")};
}
const OCC=[["student","Student"],["employed","Employed"],["self","Self-employed"],["none","Not working"],["other","Other"]];
const OCCL=Object.fromEntries(OCC),HH=[["single","Single"],["couple","Couple"],["family","Family"]],HHL=Object.fromEntries(HH);
const instLabel=o=>({student:"School / college / university",employed:"Employer",self:"Business name",none:"Anything to add",other:"Details"}[o]||"School or employer");
const segH=(id,opts,v)=>`<div class="seg wrapseg" id="${id}">${opts.map(([k,t])=>`<button type="button" class="${k===v?"on":""}" data-v="${k}">${t}</button>`).join("")}</div>`;
const segBind=(id,cb)=>{const r=$("#"+id);r.onclick=e=>{const b=e.target.closest("button");if(!b)return;r.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");cb(b.dataset.v)}};
const hhText=a=>a.household==="family"?`Family · ${a.adults||1} adult${(a.adults||1)>1?"s":""}${+a.children?`, ${a.children} child${+a.children>1?"ren":""}`:""}`:a.household==="couple"?"Couple · 2 adults":a.household==="single"?"Single · 1 adult":`${a.people||1} people`;
/** v8.6: the status and household a tenant gave on their profile. Status expires after 2 years so they set it again. */
const STATUS_DAYS=730;
function tenantStatus(u){const p=(u&&u.profile)||{};const fresh=p.occupation&&(!p.statusSetAt||DB.now()-p.statusSetAt<STATUS_DAYS*DB.DAY);return{...p,occupation:fresh?p.occupation:"",expired:!!p.occupation&&!fresh}}
/** v8.6: the profile fields a landlord sees (status, school or employer, where from, household), shared by Edit profile and Apply. */
function aboutFieldsHTML(p,pre){return`<div class="fl2"><span>I am</span><small class="note fdesc">Your status now. We ask again every 2 years.</small>${segH(pre+"occ",OCC,p.occupation||"")}</div>
 <label class="fl2"><span id="${pre}instl">${instLabel(p.occupation)} <i>optional</i></span><small class="note fdesc">Where you study or work, so landlords know you.</small><input name="institution" value="${esc(p.institution||"")}"></label>
 <label class="fl2"><span>Coming from</span><small class="note fdesc">The city or town you live in now, for example Kasama.</small><input name="fromTown" value="${esc(p.fromTown||"")}"></label>
 <div class="fl2"><span>Who will live with you</span><small class="note fdesc">Landlords plan rooms and water around this.</small>${segH(pre+"hh",HH,p.household||"")}</div>
 <div class="row" id="${pre}fam" style="${p.household==="family"?"":"display:none"}"><label class="fl2"><span>Adults</span><input name="adults" type="number" min="1" max="20" value="${esc(p.adults||2)}"></label><label class="fl2"><span>Children</span><input name="children" type="number" min="0" max="20" value="${esc(p.children??0)}"></label></div>`}
function bindAboutFields(pre,st){segBind(pre+"occ",v=>{st.occ=v;$("#"+pre+"instl").innerHTML=instLabel(v)+" <i>optional</i>"});segBind(pre+"hh",v=>{st.hh=v;$("#"+pre+"fam").style.display=v==="family"?"":"none"})}
function aboutFromForm(f,st,old){const g=n=>(f.querySelector(`[name=${n}]`)||{}).value||"";const hh=st.hh;
 return{occupation:st.occ||"",statusSetAt:st.occ&&st.occ!==old.occupation?DB.now():(old.statusSetAt||DB.now()),institution:g("institution").trim(),fromTown:g("fromTown").trim(),household:hh||"",adults:hh==="family"?Math.max(1,+g("adults")||1):hh==="couple"?2:1,children:hh==="family"?Math.max(0,+g("children")||0):0}}
const aboutSummary=p=>[OCCL[p.occupation]+(p.institution?` at ${p.institution}`:""),p.fromTown?`from ${p.fromTown}`:"",p.household?hhText(p):""].filter(Boolean).join(" · ");
function applySheet(l){const u=DB.user(),meets=(u.meets||{})[l.id]||[],p=tenantStatus(u),st={occ:p.occupation,hh:p.household};let seen="";
 const own=!l.sample&&DB.userById(l.owner),done=!!(p.occupation&&p.household&&p.fromTown),dp=+l.deposit||0;
 modal(`<h3 style="margin:0">Apply to rent ${esc(l.title)}</h3>
 <p class="note" style="margin:0">${esc(l.city)} · ${K(l.rent)} a month · move-in cost ${K(l.rent*Math.max(1,+l.upfront||0)+dp)}${own?` · landlord ${esc(own.name)}`:""}. The landlord sees what you send here.</p>
 <form class="f" id="af">
 ${(l.criteria||[]).length?`<div class="reqbox"><span class="lbl" style="margin-top:0">The landlord asks for</span>${l.criteria.map((c,i)=>`<label class="ck"><input type="checkbox" name="meet" value="${i}" ${meets.includes(i)?"checked":""}> I have: ${esc(c)}</label>`).join("")}</div>`:""}
 <label class="fl2"><span>Full name</span><small class="note fdesc">As it appears on your NRC or passport.</small><input name="name" required autocomplete="name" value="${esc(u.name||"")}"></label>
 <label class="fl2"><span>Phone or WhatsApp</span><small class="note fdesc">The landlord calls or messages you on this number.</small><input name="phone" type="tel" required autocomplete="tel" placeholder="097..." value="${esc(u.phone||"")}"></label>
 ${done?`<div class="aboutsum"><div><span class="lbl" style="margin:0">About you, from your profile</span><p style="margin:2px 0 0">${esc(aboutSummary(p))}</p></div><button type="button" class="textlink" id="abch">Change</button></div><div id="abf" hidden>${aboutFieldsHTML(p,"ap")}</div>`
  :`<div class="aboutnew"><span class="lbl" style="margin:0">About you</span><p class="note" style="margin:0 0 4px">${p.expired?"It's been 2 years, so tell us your status again. ":""}This saves to your profile, so you won't be asked next time.</p>${aboutFieldsHTML(p,"ap")}</div>`}
 <div class="fl2"><span>Have you seen this home?</span><small class="note fdesc">If not, the landlord offers you a viewing time.</small>${segH("seen",[["yes","Yes, I've seen it"],["no","No, I'd like to view it"]],"")}</div>
 <label class="fl2"><span>Move-in date</span><small class="note fdesc">The day you'd like to move in.</small><input name="moveIn" type="date" required></label>
 ${dp>0?`<div class="depappeal"><label class="ck"><input type="checkbox" name="dapp" id="dapp"> Ask the landlord to lower the security deposit (${K(dp)})</label>
 <div id="dappf" hidden><label class="fl2"><span>Deposit you can pay (K)</span><small class="note fdesc">Less than ${K(dp)}. The landlord can agree or keep the full deposit.</small><input name="depOffer" type="number" min="0" max="${dp-1}" inputmode="numeric"></label><label class="fl2"><span>Why <i>optional</i></span><textarea name="depReason" rows="2" maxlength="300" placeholder="For example, you can pay the rest in two months"></textarea></label></div></div>`:""}
 <label class="fl2"><span>Message to the landlord <i>optional</i></span><textarea name="msg" rows="2"></textarea></label>
 <p class="note" id="aerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Submit application</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 bindAboutFields("ap",st);segBind("seen",v=>seen=v);
 const ch=$("#abch");if(ch)ch.onclick=()=>{$("#abf").hidden=false;ch.closest(".aboutsum").remove()};
 $("#cx").onclick=closeSheet;const dapp=$("#dapp");if(dapp)dapp.onchange=()=>{$("#dappf").hidden=!dapp.checked;if(dapp.checked)$("#dappf input").focus()};
 $("#af").onsubmit=e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),err=t=>{$("#aerr").textContent=t};
  const prof=aboutFromForm(f,st,(DB.user().profile||{}));
  if(!prof.occupation)return err("Choose your status: student, employed and so on.");if(!prof.household)return err("Choose who will live with you.");if(!prof.fromTown)return err("Tell the landlord which town you're coming from.");
  if(!seen)return err("Tell the landlord whether you've already seen the home.");
  let depOffer=null;if(d.dapp){depOffer=Math.floor(+d.depOffer);if(!(d.depOffer!==""&&depOffer>=0&&depOffer<dp))return err(`Enter the deposit you can pay, less than ${K(dp)}.`)}
  DB.saveTenantProfile(prof);if(!u.phone)DB.updateUser({phone:d.phone});
  const mt=[...f.querySelectorAll('input[name=meet]:checked')].map(x=>+x.value);DB.updateUser({meets:{...(DB.user().meets||{}),[l.id]:mt}});
  DB.apply({name:d.name,phone:d.phone,moveIn:d.moveIn,msg:d.msg,...prof,people:prof.adults+prof.children,seen,listingId:l.id,listingTitle:l.title,landlord:l.owner,tenant:u.id,tenantEmail:u.email,meets:mt.map(i=>l.criteria[i]),criteriaTotal:(l.criteria||[]).length,...(depOffer!=null?{depOffer,depReason:String(d.depReason||"").trim(),depAsked:dp}:{})});
  closeSheet();toast("Application sent");location.hash="#/account"};
}
// ---------- Applicant card (landlord) ----------
/** v7.3: star rating text, e.g. ★★★★☆ 4.2 */
const stars=(avg,count)=>count?`<span class="stars" aria-label="${avg} out of 5"><span class="st-on">${"★".repeat(Math.round(avg))}</span><span class="st-off">${"★".repeat(5-Math.round(avg))}</span></span> <b>${avg.toFixed(1)}</b> <span class="note" style="margin:0">(${count} rating${count===1?"":"s"})</span>`:`<span class="note" style="margin:0">No ratings yet</span>`;
const INCIDENTS=[["fire","Fire"],["break_in","Break-in or theft"],["flooding","Flooding"],["structural","Structural damage (roof, walls)"],["injury","Someone was injured"],["electrical","Electrical fault"],["other","Other safety problem"]],INCL=Object.fromEntries(INCIDENTS);
/** v7.3: a floating window in the middle of the screen (sheet() is the bottom panel on phones). */
function modal(html){sheet(`<button type="button" class="mclose" id="mclose" aria-label="Close">✕</button>${html}`);$("#sheet").classList.add("modal");$("#mclose").onclick=closeSheet}
/** v7.2: a person's photo, or their initials when they haven't added one. */
const avatar=(u,size=48)=>u&&u.photo?`<img class="avatar" src="${esc(u.photo)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`:`<span class="avatar avatar-i" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.38)}px">${esc(initials(u&&u.name))}</span>`;
const initials=n=>String(n||"?").split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase();
function applicantCard(a){const pct=a.criteriaTotal?Math.round(100*a.meets.length/a.criteriaTotal):100;
 const tu=DB.userById(a.tenant);return`<div class="appcard" data-app="${a.id}"><div class="ach">${tu?`<a href="#/u/${esc(tu.id)}">${avatar(tu,44)}</a>`:`<div class="av">${esc(initials(a.name))}</div>`}<div style="flex:1;min-width:0"><b>${tu?`<a href="#/u/${esc(tu.id)}">${esc(a.name)}</a>`:esc(a.name)}</b><small class="note" style="display:block;margin:0">${esc(a.listingTitle)} · applied ${D(a.created)}</small></div><span class="st ${a.status==="Submitted"?"warn":a.status==="Declined"?"bad":""}">${esc(a.status==="Submitted"?"New":a.status)}</span></div>
 <div class="facts"><span title="Occupation">${esc(OCCL[a.occupation]||"Not given")}${a.institution?` · ${esc(a.institution)}`:""}</span>
  <span title="Coming from">From ${esc(a.fromTown||"not given")}</span><span title="Household">${esc(hhText(a))}</span>
  <span class="${a.seen==="yes"?"seen":"view"}">${a.seen==="yes"?"✓ Already seen the property":a.seen==="no"?"Wants to view it first":"Viewing: not stated"}</span><span>Move-in ${esc(a.moveIn||"—")}</span><span>Phone ${esc(a.phone)}</span></div>
 <div class="crit"><div class="sechead"><small>Meets ${a.meets.length} of ${a.criteriaTotal} criteria</small><small>${pct}%</small></div><div class="bar"><i style="width:${pct}%"></i></div>${a.meets.length?`<small class="note" style="margin:4px 0 0;display:block">${esc(a.meets.join(" · "))}</small>`:""}</div>
 ${a.msg?`<p class="amsg">“${esc(a.msg)}”</p>`:""}
 ${a.depOffer!=null?`<div class="depask"><b>Asks to pay a ${K(a.depOffer)} deposit</b> instead of ${K(a.depAsked)}${a.status==="Accepted"?` · <span class="${a.depAgreed===a.depOffer?"ok":""}">${a.depAgreed===a.depOffer?"You agreed":"You kept "+K(a.depAgreed)}</span>`:""}${a.depReason?`<p class="note" style="margin:4px 0 0">“${esc(a.depReason)}”</p>`:""}</div>`:""}
 ${a.status==="Accepted"?`<p class="note" style="margin:6px 0 0">${a.viewingAt?`Viewing invite sent for <b>${esc(new Date(a.viewingAt).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</b>`:"Told to confirm and pay to secure it (first come, first served)"} · <a href="#" data-prev="${a.id}" style="color:var(--g);font-weight:700">See messages</a></p>`:""}
 ${a.status==="Submitted"?`<div class="btns"><button class="pill pill-green sm" data-acc="${a.id}">Accept</button><button class="pill pill-ghost sm" data-dec="${a.id}">Decline</button><a class="pill pill-ghost sm" target="_blank" rel="noopener" href="${REZ_TPL.waLink(a.phone,`Hi ${a.name.split(" ")[0]}, about your REZ Homes application for ${a.listingTitle}`)}">WhatsApp</a></div>`:""}</div>`}
function acceptSheet(a,done){const seen=a.seen==="yes";const min=new Date(DB.now()+36e5).toISOString().slice(0,16);
 sheet(`<h3>Accept ${esc(a.name)}</h3>${seen?`<div class="card box" style="box-shadow:none;background:var(--g2);margin:0"><b>They've already seen the property.</b><p class="note" style="margin:4px 0 0">We'll tell them: <i>“Accepted. First come, first served: confirm and pay to secure it.”</i></p></div>`:`<div class="card box" style="box-shadow:none;background:var(--gold2);margin:0"><b>They'd like to view it first.</b><p class="note" style="margin:4px 0 0">Propose a viewing time. We'll tell them: <i>“Your application was accepted. The landlord invites you to view the property.”</i></p></div>`}
 <form class="f" id="accf">${a.depOffer!=null?`<fieldset class="reasons"><legend class="lbl" style="margin:0 0 6px">They asked to pay a ${K(a.depOffer)} deposit instead of ${K(a.depAsked)}</legend><label class="ck"><input type="radio" name="dep" value="offer" required> Agree to ${K(a.depOffer)}</label><label class="ck"><input type="radio" name="dep" value="keep"> Keep the deposit at ${K(a.depAsked)}</label></fieldset>`:""}${seen?"":`<span class="lbl">Viewing date and time</span><input type="datetime-local" name="viewingAt" required min="${min}">`}<textarea name="note" rows="2" placeholder="Note to the applicant (optional), e.g. ask for the caretaker at the gate"></textarea>
 <p class="note" id="acerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Accept and notify</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 $("#cx").onclick=closeSheet;$("#accf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{const n=DB.acceptApplication(a.id,d);msgPreviewSheet(n,a,done)}catch(x){$("#acerr").textContent=x.message}}}
// Channel templates from templates.js. Delivery stays off until switched on.
function msgPreviewSheet(n,a,done){const data=n.data,key=n.key;let ch="in_app";
 const body=()=>{const r=REZ_TPL.render(key,ch,data)||{};return`${r.subject?`<p class="note" style="margin:0"><b>Subject:</b> ${esc(r.subject)}</p>`:""}${r.title?`<b>${esc(r.title)}</b>`:""}<pre class="msgbody">${esc(r.body)}</pre>`};
 sheet(`<h3>${a.tenantView?"Message versions":"Notification created"}</h3><p class="note" style="margin:0">${a.tenantView?"How this message will reach you at launch.":esc(a.name)+" sees this in their REZ inbox now."}</p><div class="tabs mini" id="cht">${REZ_TPL.CHANNELS.map(([k,t])=>`<button class="${k===ch?"on":""}" data-c="${k}">${t}</button>`).join("")}</div>
 <div class="card box msgprev" id="mp">${body()}</div><p class="note" id="dlv">Email, SMS and WhatsApp copies are ready — we send them once delivery is switched on.</p>
 ${a.tenantView?"":`<a class="pill pill-green" id="wact" target="_blank" rel="noopener" href="${REZ_TPL.waLink(a.phone,(REZ_TPL.render(key,"whatsapp",data)||{}).body)}">Open WhatsApp chat with ${esc(a.name.split(" ")[0])} (prefilled)</a>`}<button class="pill pill-ghost" id="cx">Done</button>`);
 $("#cht").onclick=e=>{const b=e.target.closest("button");if(!b)return;ch=b.dataset.c;$("#cht").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("#mp").innerHTML=body()};
 $("#cx").onclick=()=>{closeSheet();done&&done()};const wl=$("#wact");if(wl)wl.onclick=()=>{closeSheet();done&&done()}}
// ---------- Map ----------
function mapView(){
 app.innerHTML=`<div class="fade"><div class="sechead" style="margin-top:20px"><h2>Map</h2></div><div class="mapbig" id="bigmap"></div></div>`;
 const m=mkMap("bigmap",[-13.9,28.0],6,true),ls=DB.publicListings();
 ls.forEach(l=>L.marker([l.lat,l.lng]).addTo(m).bindPopup(`<b>${esc(l.title)}</b><br>${K(l.rent)}/month · ${esc(l.city)}<br><a href="#/l/${l.id}">View</a> · <a href="#" class="pdir" data-id="${l.id}">Directions</a><br><a href="${sv3d(l)}" target="_blank" rel="noopener" class="p3d">3D or Street View</a> · <a href="${sat3d(l)}" target="_blank" rel="noopener">Satellite</a><br><small style="color:#6B7A72">Street View coverage varies</small>`));
 m.on("popupopen",e=>{const a=e.popup.getElement().querySelector(".pdir");if(a)a.onclick=ev=>{ev.preventDefault();dirSheet(DB.listing(a.dataset.id))}});
}

// ---------- Saved ----------
function savedView(){const u=DB.user(),trips=u?u.trips||[]:JSON.parse(localStorage.getItem((CFG.STORAGE_PREFIX||"rez_")+"guestTrips")||"[]"),sv=(u?.saved||[]).map(DB.listing).filter(Boolean);
 app.innerHTML=`<div class="fade" style="padding-top:20px"><h2>Saved</h2><div class="card box"><h3>Saved trips</h3><div class="list">${trips.map(t=>`<div class="it"><a href="#/l/${t.id}"><b>${esc(t.title)}</b></a><a class="pill pill-green sm" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lng}">Start trip</a></div>`).join("")||"<p class='note'>No saved trips yet. Tap Directions on a listing, then Save trip for later.</p>"}</div></div>
 <div class="card box"><h3>Saved homes</h3>${u?`<div class="grid">${sv.map(card).join("")||"<p class='note'>Nothing saved yet.</p>"}</div>`:"<p class='note'><a href='#/account' style='color:var(--g);font-weight:700'>Sign in</a> to save homes.</p>"}</div></div>`}

// ---------- Account / profile ----------
const ACCT_ROLES=["tenant","landlord","agent"];
const ACCT_LABEL={tenant:"Tenant",landlord:"Landlord",agent:"Agent"};
/** Hash path plus ?role= query. `#/account?role=landlord` stays one account shell. */
function hashParts(){
 const raw=(location.hash||"").replace(/^#\/?/,"");
 const i=raw.indexOf("?");
 const path=i<0?raw:raw.slice(0,i);
 const params=new URLSearchParams(i<0?"":raw.slice(i+1));
 const bits=path.split("/");
 return {path,r:bits[0]||"",id:bits[1]||"",params};
}
/** A role is held only after approval (or a seeded approved profile). Pending apps do not count. */
function accountRoleHeld(u,kind){
 if(!u||isStaff(u))return false;
 if(kind==="tenant")return true;
 const roles=u.roles||[];
 if(kind==="landlord")return roles.includes("landlord");
 if(kind==="agent")return roles.includes("agent")||!!(u.agent&&u.agent.status==="approved");
 return false;
}
function roleAppOpen(u,kind){
 const a=DB.latestRoleApp(kind);
 if(a&&(a.status==="submitted"||a.status==="under_review"||a.status==="approved"))return true;
 return kind==="agent"&&!!(u.agent&&u.agent.status==="pending");
}
/** Picks ?role= when it is held, otherwise the last role this person used, otherwise tenant. */
function resolveAccountRole(u){
 const held=ACCT_ROLES.filter(k=>accountRoleHeld(u,k));
 const requested=(hashParts().params.get("role")||"").toLowerCase();
 const role=held.includes(requested)?requested:(held.includes(u.lastRole)?u.lastRole:"tenant");
 return {held,role};
}
/** Account home: one dashboard. Extra roles appear in the text toggle only once approved. */
function account(){const u=DB.user();if(!u)return authView("in");
 if(isStaff(u)){location.hash="#/admin";return}
 if(!DB.isVerified(u))return verifyView();
 const {held,role}=resolveAccountRole(u),ap=hashParts().params.get("apply");
 const desired="#/account?role="+role;
 if(location.hash!==desired)history.replaceState(history.state,"",desired);
 if(u.lastRole!==role)DB.updateUser({lastRole:role});
 const lines=[];
 if(!accountRoleHeld(u,"landlord")){
  const a=DB.latestRoleApp("landlord");
  if(a&&(a.status==="submitted"||a.status==="under_review"))lines.push("Landlord application under review");
  else if(a&&a.status==="approved")lines.push({pay:"landlord",t:"Landlord application approved. Pick a plan and pay the first month to start listing."});
  else if(a&&a.status==="declined")lines.push("Landlord application declined"+(a.reviewNote?" — "+a.reviewNote:""));
 }
 if(!accountRoleHeld(u,"agent")){
  const a=DB.latestRoleApp("agent");
  if(a&&(a.status==="submitted"||a.status==="under_review"))lines.push("Agent application under review");
  else if(a&&a.status==="approved")lines.push({pay:"agent",t:`Agent application approved. Pay the ${K(CFG.AGENT_KIT_FEE)} agent kit fee to start inspecting.`});
  else if(u.agent&&u.agent.status==="pending")lines.push("Agent application under review");
  else if(a&&a.status==="declined")lines.push("Agent application declined"+(a.reviewNote?" — "+a.reviewNote:""));
  else if(u.agent&&u.agent.status==="rejected")lines.push("Agent application declined"+(u.agent.reviewNote?" — "+u.agent.reviewNote:""));
 }
 const quiet=[];
 if(!accountRoleHeld(u,"landlord")&&!roleAppOpen(u,"landlord"))quiet.push(`<button type="button" class="role-quiet" id="applyLL">Become a landlord</button>`);
 if(!accountRoleHeld(u,"agent")&&!roleAppOpen(u,"agent"))quiet.push(`<button type="button" class="role-quiet" id="applyAG">Become an agent</button>`);
 const toggle=held.length>1?`<nav class="role-toggle${held.length===3?" is-three":""}" aria-label="Account role">${held.map((k,i)=>`${i?`<span class="role-dot" aria-hidden="true">·</span>`:""}<button type="button" class="role-word${k===role?" on":""}" data-role="${k}"${k===role?` aria-current="page"`:""}>${ACCT_LABEL[k]}</button>`).join("")}</nav>`:"";
 const town=u.town||(u.agent&&u.agent.baseCity)||"";
 app.innerHTML=`<div class="fade acct" style="padding-top:20px">
 <section class="card prohead">${avatar(u,72)}<div class="prohead-t"><h1>${esc(u.name||"Hi there")}</h1><p class="note" style="margin:0">${esc(u.email)}${town?` · ${esc(town)}, ${esc(provinceOf(town))}`:""}</p>${u.bio?`<p class="probio">${esc(u.bio)}</p>`:`<button type="button" class="textlink" id="addbio">Add a short bio</button>`}</div>
 <div class="prohead-b"><button type="button" class="pill pill-green sm" id="epbtn">Edit profile</button><button type="button" class="pill pill-ghost sm gearbtn" id="setbtn" aria-label="Settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg><span>Settings</span></button></div></section>
 ${detailsCardHTML(u,role)}
 ${lines.length?`<div class="role-status">${lines.map(t=>typeof t==="string"?`<p class="role-pending">${esc(t)}</p>`:`<div class="card box role-pay"><p style="margin:0">${esc(t.t)}</p><button type="button" class="pill pill-green sm" data-paykind="${t.pay}">${t.pay==="landlord"?"Choose plan and pay":"Pay agent kit fee"}</button></div>`).join("")}</div>`:""}
 ${quiet.length?`<div class="role-apply">${quiet.join("")}</div>`:""}
 ${toggle}
 <div id="rolepanel"></div></div>`;
 $("#epbtn").onclick=()=>editProfileModal();$("#setbtn").onclick=settingsModal;const ab=$("#addbio");if(ab)ab.onclick=()=>editProfileModal();
 $("#dwiz").onclick=()=>detailsWizard(role);
 const tog=$(".role-toggle");if(tog)tog.onclick=e=>{const b=e.target.closest(".role-word");if(!b)return;const next=b.dataset.role;if(!held.includes(next)||next===role)return;DB.updateUser({lastRole:next});location.hash="#/account?role="+next};
 const needKyc=k=>{if(DB.kycMissing(DB.user(),k).length){toast("Add your details first");detailsWizard(k,null,()=>{if(!DB.kycMissing(DB.user(),k).length)roleApplicationSheet(k);else rerender()});return true}return false};
 const aLL=$("#applyLL");if(aLL)aLL.onclick=()=>needKyc("landlord")||roleApplicationSheet("landlord");
 const aAG=$("#applyAG");if(aAG)aAG.onclick=()=>needKyc("agent")||roleApplicationSheet("agent");
 if((ap==="landlord"||ap==="agent")&&!accountRoleHeld(u,ap)&&!roleAppOpen(u,ap)&&!DB.kycMissing(u,ap).length)setTimeout(()=>roleApplicationSheet(ap),0);
 app.querySelectorAll("[data-paykind]").forEach(b=>b.onclick=()=>roleFeeSheet(b.dataset.paykind));
 if(role==="landlord")landlord();
 else if(role==="agent")agentView();
 else renderTenantPanel(DB.user());
}
/** Tenant panel: about, applications, saved, notifications. */
function renderTenantPanel(u){
 const apps=DB.applications().filter(a=>a.tenant===u.id);
 $("#rolepanel").innerHTML=`<div class="role-panel tenant-grid">
 ${(p=>`<div class="card box aboutcard"><div class="sechead"><h3>About you</h3><button type="button" class="textlink" id="abedit">Edit</button></div>
 ${p.occupation||p.household||p.fromTown?`<dl class="kvlist"><div><dt>Status</dt><dd>${p.occupation?esc(OCCL[p.occupation]):"<span class='note'>Not set</span>"}${p.institution?` · ${esc(p.institution)}`:""}</dd></div><div><dt>Coming from</dt><dd>${esc(p.fromTown||"Not set")}</dd></div><div><dt>Living with you</dt><dd>${p.household?esc(hhText(p)):"Not set"}</dd></div><div><dt>Phone</dt><dd>${esc(u.phone||"Not set")}</dd></div></dl>`:`<p class="note" style="margin:0">Tell landlords who you are. It fills in your applications for you.</p>`}
 ${p.expired?`<p class="note" style="margin:8px 0 0">It's been 2 years since you set your status. Tap Edit to set it again.</p>`:""}<p class="note" style="margin:8px 0 0">Landlords see this when you apply.</p></div>`)(tenantStatus(u))}
 <div class="card box"><h3>My applications</h3><div class="list">${apps.map(a=>`<div class="it"><a href="#/l/${a.listingId}">${esc(a.listingTitle)}<br><small class="note">Move-in ${esc(a.moveIn)}</small></a><span class="st">${esc(a.status)}</span></div>`).join("")||"<p class='note'>No applications yet.</p>"}</div></div>
 <div class="card box"><h3>Saved</h3><p class="note">${(u.saved||[]).length} homes · ${(u.trips||[]).length} trips. <a href="#/saved" style="color:var(--g);font-weight:700">Open Saved</a></p></div>
 <div class="card box"><div class="sechead"><h3>Notifications</h3><a class="pill pill-ghost sm" href="#/inbox">Open inbox${DB.unread()?` (${DB.unread()} new)`:""}</a></div></div>
 </div>`;
 $("#abedit").onclick=()=>editProfileModal();
}

/** Collects ID and documents for a landlord or agent application (file names only — never uploaded to a public repo). */
function roleApplicationSheet(kind){
 const isLL=kind==="landlord",u=DB.user(),k=u.kyc||{};
 sheet(`<h3>Become a ${isLL?"landlord":"REZ agent"}</h3>
 <ol class="steps-mini"><li>Apply</li><li>REZ reviews</li><li>Pay ${isLL?"your first month":`the ${K(CFG.AGENT_KIT_FEE)} agent kit`}</li><li>${isLL?"Start listing":"Start inspecting"}</li></ol>
 <p class="note" style="margin:0">${isLL?"Landlords list houses, rooms, boarding houses, flats, shops and other commercial property, and land. You pay only after REZ approves you.":`The agent kit covers your ${esc((CFG.AGENT_KIT||[]).join(", ").toLowerCase())}. Wear them on every visit so landlords know you're from REZ. You pay only after REZ approves you.`}</p>
 <p class="note" style="margin:0">REZ uses <a href="#/details" style="color:var(--g);font-weight:700">your details</a> for this application: ${esc(k.fullName||u.name)}, ${esc((k.idType||"nrc").toUpperCase())} ${esc(k.idNumber||"")}, ${esc(k.address1||"")}.</p>
 <form class="f" id="raf">
  <label class="fl2"><span>TPIN</span><input name="tpin" required inputmode="numeric"></label>
  ${isLL?"":`<label class="fl2"><span>Town you live in (we offer you inspections near it)</span><select name="baseCity" required>${Object.entries(PROVINCES).map(([p,cs])=>`<optgroup label="${p}">${cs.map(c=>`<option>${c}</option>`).join("")}</optgroup>`).join("")}</select></label>
  <label class="fl2"><span>Years of property experience (0 is fine)</span><input name="experienceYears" type="number" min="0" max="70" required></label>
  <label class="fl2"><span>Tell us about yourself (optional)</span><textarea name="experience" rows="2"></textarea></label>`}
  ${isLL?`<span class="lbl">Proof of ownership (title deed or land document)</span>
  <label class="ck"><input type="radio" name="own" value="upload" checked> Upload a photo</label>
  <label class="ck"><input type="radio" name="own" value="email"> I'll email the documents instead</label>
  <input type="file" id="ownfile" accept="image/*,.pdf">
  <p class="note" id="ownemail" style="display:none;margin:0">Email your documents to REZ after you submit. We'll reply with the address.</p>`:""}
  <p class="note" id="raerr" style="color:#c33;margin:0"></p>
  <button class="pill pill-green">Submit application</button>
  <button type="button" class="pill pill-ghost" id="cx">Cancel</button>
 </form>`);
 const ownRadios=[...document.querySelectorAll('input[name=own]')];
 ownRadios.forEach(r=>r.onchange=()=>{const email=r.value==="email"&&r.checked;const of=$("#ownfile"),oe=$("#ownemail");if(of)of.style.display=email?"none":"";if(oe)oe.style.display=email?"":"none"});
 $("#cx").onclick=closeSheet;
 $("#raf").onsubmit=e=>{e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target)),of=$("#ownfile")?.files?.[0];
  const own=(document.querySelector('input[name=own]:checked')||{}).value||"upload";
  if(isLL&&own==="upload"&&!of)return $("#raerr").textContent="Add proof of ownership, or choose email instead.";
  try{
    DB.submitRoleApplication(kind,{
      idType:k.idType||"nrc",idNumber:k.idNumber,address:[k.address1,k.address2].filter(Boolean).join(" · "),tpin:d.tpin,
      idFileName:[k.idFront,k.idBack].filter(Boolean).join(" + "),selfieFileName:u.photo?"Profile photo":"",
      ownershipVia:isLL?own:null,ownershipFileName:isLL&&of?of.name:null,
      baseCity:isLL?null:d.baseCity,experienceYears:isLL?null:d.experienceYears,experience:isLL?null:(d.experience||"").trim(),
      agentId:kind==="agent"?("REZ-AG-"+Math.random().toString(36).slice(2,8).toUpperCase()):null
    });
    const app=DB.latestRoleApp(kind); if(app) DB.setRoleAppStatus(app.id,"under_review");
    closeSheet();toast("Application submitted. REZ will approve or decline it");location.hash="#/account";account();
  }catch(x){$("#raerr").textContent=x.message}};
}
/** v7: after approval the applicant pays. Landlord picks a plan (first month); agent pays the kit fee. REZ records the payment, which switches the role on. */
function roleFeeSheet(kind){const a=DB.latestRoleApp(kind);if(!a||a.status!=="approved")return toast("Nothing to pay yet");
 const go=(purpose,amount,label,planId)=>payFlow({purpose,amount,label,planId,roleAppId:a.id,onDone:()=>{toast("Thanks. Your role switches on once REZ confirms the payment");account()}});
 if(kind==="agent")return go("agent_kit",CFG.AGENT_KIT_FEE,"REZ agent kit");
 sheet(`<h3>Pick your landlord plan</h3><p class="note" style="margin:0">You pay the first month now. Your landlord tools switch on once REZ confirms the payment.</p>
 <div class="list">${CFG.PLANS.map(p=>`<button type="button" class="planpick" data-plan="${p.id}"><b>${esc(p.name)}</b><span>${K(p.price)}/month</span><small>${esc(p.perks.slice(0,2).join(" · "))}</small></button>`).join("")}</div>
 <button class="pill pill-ghost" id="cx">Cancel</button>`);
 $("#cx").onclick=closeSheet;
 document.querySelectorAll(".planpick").forEach(b=>b.onclick=()=>{const p=CFG.PLANS.find(x=>x.id===b.dataset.plan);go("subscription",p.price,`${p.name} plan, first month`,p.id)});
}
/** v7: email sign-ups enter the 6-digit code before they can apply, save, list or inspect. */
function verifyView(){const u=DB.user();
 if(!u.verifyCode)DB.resendCode();const code=DB.user().verifyCode;
 app.innerHTML=`<div class="fade verify-wrap"><div class="card box"><h2 style="margin-top:0">Confirm your email</h2>
 <p class="note">We sent a 6-digit code to <b>${esc(u.email)}</b>. Enter it to start applying for homes, saving them, or becoming a landlord or agent. You can keep browsing in the meantime.</p>
 ${CFG.EMAIL_CODE_ON_SCREEN?`<p class="note preview-code">Email sending isn't switched on in this preview, so here is your code: <b>${esc(code)}</b></p>`:""}
 <form class="f" id="vf"><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required placeholder="6-digit code"><p class="note" id="verr" style="color:#c33;margin:0"></p><button class="pill pill-green">Confirm email</button></form>
 <div class="btns" style="margin-top:8px"><button class="pill pill-ghost sm" id="rs">Send a new code</button><a class="pill pill-ghost sm" href="#/">Keep browsing</a><button class="pill pill-ghost sm" id="so">Sign out</button></div></div></div>`;
 $("#vf").onsubmit=e=>{e.preventDefault();try{DB.verifyEmail(new FormData(e.target).get("code"));toast("Email confirmed");route()}catch(x){$("#verr").textContent=x.message}};
 $("#rs").onclick=()=>{DB.resendCode();toast("New code sent");verifyView()};
 $("#so").onclick=()=>{DB.signOut();toast("Signed out");route()};
}
function tenantProfileHTML(u){const p=u.profile||{};return`<div class="card box" id="tprof"><div class="sechead"><h3>About me</h3><span class="note" style="margin:0">Landlords see this when you apply</span></div>
 <form class="f" id="tpf"><span class="lbl">I am</span>${segH("tocc",OCC,p.occupation||"")}<input name="institution" placeholder="School or employer (optional)" value="${esc(p.institution||"")}"><input name="fromTown" placeholder="Coming from (city / town)" value="${esc(p.fromTown||"")}">
 <span class="lbl">Household</span>${segH("thh",HH,p.household||"")}<div class="row" id="tfam" style="${p.household==="family"?"":"display:none"}"><label class="mini-l">Adults<input name="adults" type="number" min="1" value="${esc(p.adults||2)}"></label><label class="mini-l">Children (optional)<input name="children" type="number" min="0" value="${esc(p.children??0)}"></label></div>
 <button class="pill pill-ghost sm">Save profile</button></form></div>`}
function bindTenantProfile(){const f=$("#tpf");if(!f)return;const p=DB.user().profile||{};let occ=p.occupation,hh=p.household;segBind("tocc",v=>occ=v);segBind("thh",v=>{hh=v;$("#tfam").style.display=v==="family"?"":"none"});
 f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));DB.saveTenantProfile({occupation:occ||"",institution:d.institution.trim(),fromTown:d.fromTown.trim(),household:hh||"",adults:hh==="family"?Math.max(1,+d.adults||1):hh==="couple"?2:1,children:hh==="family"?Math.max(0,+d.children||0):0});toast("Profile saved")}}
/** v7: sign-in / create-account beside a panel that explains REZ and its goals. New accounts are tenants. */
function authView(mode){
 const plan=id=>CFG.PLANS.find(p=>p.id===id)||{price:0};
 const G=`<svg class="pmark" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
 const A=`<svg class="pmark" viewBox="0 0 814 1000" width="17" height="20" fill="currentColor" aria-hidden="true"><path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/></svg>`;
 app.innerHTML=`<div class="fade authpage">
 <div class="authcard card box"><div class="seg" id="mode"><button class="${mode==="in"?"on":""}" data-m="in">Sign in</button><button class="${mode==="up"?"on":""}" data-m="up">Create account</button></div>
 <form class="f" id="auth">${mode==="up"?`<label class="fl2"><span>Full name</span><input name="name" required autocomplete="name"></label>`:""}
 <label class="fl2"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
 ${pwField("password","Password",mode==="up"?"new-password":"current-password")}
 ${mode==="up"?pwField("password2","Confirm password","new-password"):`<button type="button" class="textlink forgot" id="forgot">Forgot password?</button>`}
 <p class="note" id="err" style="color:#c33;margin:0"></p><button class="pill pill-green">${mode==="up"?"Create account":"Sign in"}</button></form>
 <p class="ordiv"><span>or</span></p>
 <button class="pill gbtn" id="g">${G}<span>Continue with Google</span></button>
 <button class="pill abtn" id="ap">${A}<span>Continue with Apple</span></button>
 </div>
 <section class="authintro">
  <div class="authimg" role="img" aria-label="A family home listed on REZ"></div>
  <h1>Find a home. Fill your property. Earn by verifying.</h1>
  <p class="lead">REZ Homes lists rooms, boarding houses, family homes, shops and land across all ten provinces of Zambia. Browsing is free, and every listing shows the rent, deposit and what the landlord asks for.</p>
  <ul class="howlist">${GOALS.map(g=>`<li><div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div></li>`).join("")}</ul>
  <p class="note" style="margin:0">Everyone starts as a tenant. Landlords list from ${K(plan("starter").price)} a month, and agents apply from their account.</p>
 </section></div>`;
 $("#mode").onclick=e=>{const b=e.target.closest("button");if(b)authView(b.dataset.m)};
 $("#auth").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{
  if(mode==="up"){if(String(d.password).length<8)throw Error("Use a password of at least 8 characters");if(d.password!==d.password2)throw Error("The two passwords don't match");delete d.password2;
   const p=DB.signUp({...d,role:"tenant"});
   if(p&&p.then){const btn=e.target.querySelector("button.pill-green");btn.disabled=true;btn.textContent="Creating account…";$("#err").textContent="";
    p.then(r=>{if(r.pending){checkEmailView(r.email);return}toast("Welcome!");afterSignIn()}).catch(x=>{$("#err").textContent=x.message;btn.disabled=false;btn.textContent="Create account"});return}}
  else{const u=DB.signIn(d.email,d.password);
   if(u&&u.then){const btn=e.target.querySelector("button.pill-green");btn.disabled=true;btn.textContent="Signing in…";$("#err").textContent="";
    u.then(()=>{toast("Welcome!");afterSignIn()}).catch(x=>{$("#err").textContent=x.message;btn.disabled=false;btn.textContent="Sign in"});return}
   if(u.pwSetAtSignIn&&u.demo){DB.updateUser({pwSetAtSignIn:false},u.id);toast("Password saved for this demo account")}}
  toast("Welcome!");afterSignIn()}catch(x){$("#err").textContent=x.message;if(mode==="in")demoHelp(d.email)}};
 bindPwEyes(app);
 const fg=$("#forgot");if(fg)fg.onclick=()=>forgotSheet($("#auth [name=email]").value);
 // Google and Apple sign-in are stand-ins until Supabase Auth is connected. Their emails count as confirmed.
 $("#g").onclick=()=>{if(window.REZ_SHARED){$("#err").textContent="Google sign-in comes at launch. Sign up with your email for now.";return}const email="google.user."+Date.now()+"@example.com";try{DB.signUp({name:"Google User",email,password:"",role:"tenant",google:true});toast("Welcome!");afterSignIn()}catch(x){$("#err").textContent=x.message}};
 $("#ap").onclick=()=>{if(window.REZ_SHARED){$("#err").textContent="Apple sign-in comes at launch. Sign up with your email for now.";return}const email="apple.user."+Date.now()+"@privaterelay.example.com";try{DB.signUp({name:"Apple User",email,password:"",role:"tenant",apple:true});toast("Welcome!");afterSignIn()}catch(x){$("#err").textContent=x.message}};
}
/** v9 (preview): after an email sign-up, the account waits for the emailed link. */
function checkEmailView(email){app.innerHTML=`<div class="fade card box checkmail" role="status"><h1 class="pagetitle">Check your email</h1>
 <p>We sent a link to <b>${esc(email)}</b>. Open it on this phone to confirm your email and finish creating your account.</p>
 <p class="note">No email after a few minutes? Look in your spam folder, or go back and check the address.</p>
 <button class="pill" id="cmback">Back to sign in</button></div>`;$("#cmback").onclick=()=>{location.hash="#/account";route()}}
/** v8.6: a password box with a show/hide eye inside it. */
function pwField(name,label,ac){return`<label class="fl2"><span>${label}</span><span class="pwbox"><input name="${name}" type="password" required autocomplete="${ac}"><button type="button" class="pweye" aria-label="Show password" aria-pressed="false">${EYE}</button></span></label>`}
const EYE=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
 EYEOFF=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.5 19 2 12 2 12a18.5 18.5 0 0 1 4.1-5.1M9.9 5.2A9.6 9.6 0 0 1 12 5c6.5 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/></svg>`;
function bindPwEyes(root){root.querySelectorAll(".pweye").forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,show=i.type==="password";i.type=show?"text":"password";b.innerHTML=show?EYEOFF:EYE;b.setAttribute("aria-pressed",show);b.setAttribute("aria-label",show?"Hide password":"Show password");i.focus()})}
/** v8.6: forgot password. Until email is connected, the 6-digit code shows on screen in place of the email. */
function forgotSheet(email){modal(`<div id="fpwrap"><h3 style="margin:0 0 6px">Reset your password</h3><p class="note" style="margin:0 0 12px">${window.REZ_SHARED?"Enter your email and we'll send you a link to choose a new password.":"Enter your email and we'll send you a 6-digit code."}</p>
 <form class="f" id="fp1"><label class="fl2"><span>Email</span><input name="email" type="email" required autocomplete="email" value="${esc(email||"")}"></label><p class="note" id="fperr" style="color:#c33;margin:0"></p><button class="pill pill-green">${window.REZ_SHARED?"Send link":"Send code"}</button></form></div>`);
 $("#fp1").onsubmit=e=>{e.preventDefault();const em=e.target.querySelector("[name=email]").value;
  if(window.REZ_SHARED){const btn=e.target.querySelector("button");btn.disabled=true;$("#fperr").textContent="";
   window.REZ_SHARED.recover(em).then(()=>{$("#fpwrap").innerHTML=`<h3 style="margin:0 0 6px">Check your email</h3><p class="note" style="margin:0">If <b>${esc(em)}</b> has a REZ account, we've sent it a link. Open the link on this phone to choose a new password.</p>`})
    .catch(x=>{$("#fperr").textContent=x.message;btn.disabled=false});return}
  try{const code=DB.startReset(em);
  $("#fpwrap").innerHTML=`<h3 style="margin:0 0 6px">Enter the code and a new password</h3><p class="note" style="margin:0 0 12px">Email sending isn't connected yet, so here is your code: <b class="mono">${code}</b></p>
  <form class="f" id="fp2"><label class="fl2"><span>6-digit code</span><input name="code" inputmode="numeric" required autocomplete="one-time-code"></label>${pwField("pw","New password","new-password")}${pwField("pw2","Confirm new password","new-password")}<p class="note" id="fperr" style="color:#c33;margin:0"></p><button class="pill pill-green">Save and sign in</button></form>`;
  bindPwEyes($("#sheet"));
  $("#fp2").onsubmit=ev=>{ev.preventDefault();const f=ev.target;try{if(f.querySelector("[name=pw]").value!==f.querySelector("[name=pw2]").value)throw Error("The two passwords don't match");DB.finishReset(em,f.querySelector("[name=code]").value,f.querySelector("[name=pw]").value);closeSheet();toast("Password changed. You're signed in.");afterSignIn()}catch(x){$("#fperr").textContent=x.message}}}
 catch(x){$("#fperr").textContent=x.message}}}
/** v8.4: a demo email that won't sign in gets a plain reason and a way in. Demo accounts have no password until the
 person sets one (Account > Change password), and they only exist on the preview. */
function demoHelp(email){if(window.REZ_SHARED)return;const m=String(email||"").trim().toLowerCase().match(/^(admin|tenant|landlord|agent)@demo\.rezhomes$/);const box=$("#demohelp");if(box)box.remove();if(!m)return;
 const role=m[1],err=$("#err");if(!err)return;
 if(!CFG.DEMO_LOGINS){err.insertAdjacentHTML("afterend",`<p class="note" id="demohelp" style="margin:0">Demo accounts work only on the preview: <a class="textlink" href="preview/#/demo">open the demo accounts</a>.</p>`);return}
 const u=DB.userById("demo-"+role),own=u&&u.pwChangedAt;
 err.textContent=own?"That password doesn't match the one saved for this demo account on this device.":"Use at least 8 characters.";
 err.insertAdjacentHTML("afterend",`<div id="demohelp" class="demohelp"><button type="button" class="pill pill-green" id="demogo">Open the ${role} demo account</button><p class="note" style="margin:0">Or tap Forgot password to set a new one.</p></div>`);
 $("#demogo").onclick=()=>{try{DB.demoSignIn(role);toast("Signed in as the "+role+" demo");location.hash=role==="admin"?"#/admin":"#/account?role="+role}catch(e){toast(e.message)}}}
/** After signing in, carry on where the person was going (e.g. a referral code they scanned). */
function afterSignIn(){const ref=sessionGet("rez_pendingRef");if(ref&&location.hash.indexOf("role=landlord")<0){location.hash="#/account?role=landlord";return}route()}
const sessionGet=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}}, sessionSet=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}};
/** Days a listing has been live since verification (or creation). */
const daysListed=l=>l.verifiedAt||l.created?Math.max(0,Math.floor((DB.now()-(l.verifiedAt||l.created))/DB.DAY)):0;
function vstepper(l){if(l.vstatus==="rejected")return`<div class="steps"><span class="s bad">✕ Rejected</span></div>`;const i=VSTEPS.findIndex(s=>s[0]===l.vstatus);
 return`<div class="steps">${VSTEPS.map((s,j)=>`<span class="s${j<i?" done":j===i?" cur":""}">${j<i?"✓ ":""}${s[1]}</span>`).join("")}</div>`}
/** Renders the landlord panel inside the account shell: plan, listings and applicant actions. */
function landlord(){const u=DB.user();
 const root=$("#rolepanel");
 if(!u){location.hash="#/account";return}
 if(isStaff(u)){location.hash="#/admin";return}
 if(!root){location.hash="#/account?role=landlord";return}
 if(!accountRoleHeld(u,"landlord"))return;
 const mine=DB.listings().filter(l=>l.owner===u.id),apps=DB.applications().filter(a=>a.landlord===u.id),enq=DB.enquiries().filter(e=>e.landlord===u.id),pl=DB.plan(u),sub=DB.subActive(u);
 const tv=mine.reduce((a,l)=>a+l.views,0),act=mine.filter(l=>l.status==="active").length;
 const wk=DB.viewlog().filter(v=>mine.some(l=>l.id===v.id)&&v.at>DB.now()-7*DB.DAY).length;
 const payments=DB.payments().filter(p=>p.landlord===u.id);
 root.innerHTML=`<div class="role-panel">
 <div class="card box profile"><div class="av">${esc(u.name[0]||"?")}</div><div style="flex:1"><h3 style="margin:0">${esc(u.name)}</h3><p class="note" style="margin:2px 0">${esc(u.email)} · ${esc(u.phone||"no phone yet")}</p>
  <p style="margin:6px 0 0"><b>${esc(pl.name)}</b> plan · ${K(pl.price)}/mo  · ${sub?`<span class="st">Paid until ${D(u.subPaidUntil)}</span>`:`<span class="st warn">${u.subPaidUntil?"Expired "+D(u.subPaidUntil):"Not paid yet"}</span>`}</p>
  <p class="acct-public-row"><a class="acct-public" href="#/company/${esc(u.id)}">View public page</a></p></div>
  <div class="btns"><button class="pill pill-green sm" id="paysub">${sub?"Pay next month":"Pay 1 month"} (${K(pl.price)})</button></div></div>
 <div class="seg" id="plan" style="margin-bottom:14px">${CFG.PLANS.map(p=>`<button class="${p.id===pl.id?"on":""}" data-p="${p.id}">${esc(p.name)} ${K(p.price)}</button>`).join("")}</div>
 <div class="kpis"><div class="card"><small>Total views</small><b>${tv}</b><em>${wk} this week</em></div><div class="card"><small>Visits</small><b>${mine.reduce((a,l)=>a+DB.visits(l.id),0)}</b><em>directions and viewings</em></div><div class="card"><small>Enquiries</small><b>${enq.length}</b><em>WhatsApp taps</em></div><div class="card"><small>Applications</small><b>${apps.length}</b><em>${apps.filter(a=>a.status==="Accepted").length} accepted</em></div><div class="card"><small>Active listings</small><b>${act}/${pl.listings>99?"∞":pl.listings}</b><em>${tv?Math.round(100*(enq.length+apps.length)/tv):0}% view→contact</em></div></div>
 ${upgradeHTML(u,pl,mine,tv)}
 <div class="card box"><div class="sechead"><h3>My listings</h3><button class="pill pill-gold sm" id="addbtn">+ Add listing</button></div>
 <div class="mylist">${mine.map(l=>{const la=apps.filter(a=>a.listingId===l.id).length,le=enq.filter(e=>e.listingId===l.id).length;return`<div class="ml" data-id="${l.id}"><img src="${esc(l.photos?.[0]||"img/p1.jpg")}"><div class="mlb"><div class="sechead"><a href="#/l/${l.id}"><b>${esc(l.title)}</b></a><span class="st s-${l.status}">${esc(SLABEL[l.status])}</span></div>
  <small class="note">${esc(l.city)} · ${K(l.rent)}/mo${isFeat(l)?" · ★ Featured":""}${l.leavingDate?` · tenant leaving ${D(l.leavingDate)}`:""}</small>${vstepper(l)}
  <div class="mstats"><span><b>${l.views}</b> views</span><span><b>${DB.visits(l.id)}</b> visits</span><span><b>${le}</b> enquiries</span><span><b>${la}</b> applications</span><span><b>${daysListed(l)}</b> days listed</span><span>Verification: <b>${esc(vstatusLabel(l))}</b>${l.verifiedUntil&&!l.vexpired?` · until ${D(l.verifiedUntil)}`:""}</span>${isFeat(l)&&l.boostUntil?`<span>★ Boosted until <b>${D(l.boostUntil)}</b></span>`:""}<span>Fee due: <b>${l.vstatus==="awaiting_payment"&&!l.payConfirmed?`${K(CFG.VERIFICATION_FEE)} verification now`:["draft","verification","rejected"].includes(l.status)?"after verification":l.status==="occupied"?"paused while occupied":sub?D(u.subPaidUntil):`${K(pl.price)} now`}</b></span></div>
  ${l.vstatus==="rejected"&&l.inspection?.notes?`<p class="note" style="margin:6px 0">Inspector notes: ${esc(l.inspection.notes)}</p>`:""}${l.inspection?.scheduledFor&&l.vstatus==="inspection_scheduled"?`<p class="note" style="margin:6px 0">Inspection ${D(l.inspection.scheduledFor)} with ${esc(l.inspection.inspector)}</p>`:""}
  ${l.removed?`<p class="note" style="margin:6px 0;color:#a33">REZ removed this listing: ${esc(l.removedReason||"")}. Contact REZ on WhatsApp if you've fixed it.</p>`:""}
  <div class="btns">${actionsFor(l,sub)}${l.type==="boarding"&&!l.removed?`<button class="pill pill-ghost sm" data-occs="${l.id}">Occupants (${DB.occupants(l.id).length})</button>`:""}</div></div></div>`}).join("")||"<p class='note'>No listings yet. Add your first property below.</p>"}</div></div>
 <div class="card box hide" id="addbox"><h3>Add a property</h3>${listingForm()}</div>
 <div class="card box" id="recv"><div class="sechead"><h3>Received applications</h3><span class="note" style="margin:0">${apps.filter(a=>a.status==="Submitted").length} new</span></div><div class="appcards">${apps.slice().reverse().map(applicantCard).join("")||"<p class='note'>No applications yet.</p>"}</div></div>
 <div class="card box"><h3>Payment references</h3><div class="list">${payments.slice().reverse().map(p=>`<div class="it"><div><b>${p.ref}</b><br><small class="note">${esc(p.purpose)} · ${K(p.amount)} · ${esc(p.method)} · ${D(p.created)}</small></div><span class="st ${p.status==="pending"?"warn":""}">${p.status==="pending"?"Awaiting payment":"Recorded · Boaz to verify"}</span></div>`).join("")||"<p class='note'>None yet. Payment references appear here after you submit.</p>"}</div></div>
 ${careHTML()}
 ${pricingHTML()}</div>`;
 app.querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>{const np=CFG.PLANS.find(p=>p.id===b.dataset.up);DB.updateUser({plan:np.id});payFlow({purpose:"subscription",amount:np.price,label:`${np.name} plan, 1 month`,planId:np.id,onDone:rerender})});
 if(!mine.length)$("#addbox").classList.remove("hide");
 $("#addbtn").onclick=()=>{const panel=$("#addbox").parentElement;[...panel.children].forEach(c=>{if(c.id!=="addbox"){c.dataset.wasHidden=c.classList.contains("hide")?"1":"";c.classList.add("hide")}});$("#addbox").classList.remove("hide");
  if(!$("#addback")){$("#addbox").insertAdjacentHTML("afterbegin",`<button type="button" class="role-quiet" id="addback">← Back to my listings</button>`);$("#addback").onclick=()=>rerender()}
  window.scrollTo(0,0);setTimeout(()=>maps.forEach(m=>m.invalidateSize()),300)};
 $("#plan").onclick=e=>{const b=e.target.closest("button");if(!b)return;DB.updateUser({plan:b.dataset.p});toast("Plan set to "+b.textContent+" (applies from your next payment)");rerender()};
 $("#paysub").onclick=()=>payFlow({purpose:"subscription",amount:pl.price,label:`${pl.name} plan, 1 month`,planId:pl.id,onDone:rerender});
 bindListingForm(u);
 app.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>listingAction(b.dataset.act,DB.listing(b.closest(".ml").dataset.id),u));
 app.querySelectorAll("[data-occs]").forEach(b=>b.onclick=()=>occupantsSheet(DB.listing(b.dataset.occs)));
 const A=id=>DB.applications().find(x=>x.id===id);
 app.querySelectorAll("[data-acc]").forEach(b=>b.onclick=()=>acceptSheet(A(b.dataset.acc),rerender));
 app.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>{if(!confirm("Decline this application? The applicant gets a polite notice."))return;DB.declineApplication(b.dataset.dec);toast("Declined · applicant notified");rerender()});
 app.querySelectorAll("[data-prev]").forEach(b=>b.onclick=e=>{e.preventDefault();const a=A(b.dataset.prev),n=DB.notifications(a.tenant).find(x=>x.appId===a.id&&x.key!=="application_declined");if(n)msgPreviewSheet(n,a)});
}
function upgradeHTML(u,pl,mine,tv){const live=Math.max(1,mine.filter(l=>["active","occupied","expired"].includes(l.status)).length),vpl=tv/live;
 const gain=(p)=>{if(p.listings>99)return"Upgrade to get unlimited listings, top spot on the homepage and a gold ★ Featured badge, so tenants see you first";const extra=p.listings-pl.listings;return vpl>0?`Upgrade to get about ${Math.round(vpl*extra)} more views: room for ${extra} more listings at your current ${Math.round(vpl)} views per listing (estimate)`:`Upgrade to get more views: room for ${extra} more listings, so more tenants find you`};
 return`<div class="card box"><div class="sechead"><h3>Grow with REZ</h3></div><p class="note" style="margin-top:0">Start small, upgrade when you're ready. Each step puts your properties in front of more tenants.</p>
 <div class="ladder">${CFG.PLANS.map((p,i)=>`<div class="rung${p.id===pl.id?" cur":""}${p.tier<pl.tier?" past":""}"><div class="sechead"><b>${i+1}. ${esc(p.name)}</b><span>${K(p.price)}/mo</span></div>${p.popular?'<span class="tag f" style="margin:4px 0">Most popular</span>':p.tag?`<span class="tag v" style="margin:4px 0">${esc(p.tag)}</span>`:""}<ul>${p.perks.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
  ${p.id===pl.id?'<p class="note" style="margin:6px 0 0"><b>Your plan</b></p>':p.tier>pl.tier?`<p class="gain">${esc(gain(p))}</p><button class="pill pill-green sm" data-up="${p.id}">Upgrade to ${esc(p.name)}</button>`:""}</div>${i<CFG.PLANS.length-1?'<div class="arrow">›</div>':""}`).join("")}</div></div>`}
const CARE=[["🧹","Keep it clean and fresh","First impressions count. Sweep, air out the rooms and clear the yard before every viewing. A tidy place rents faster and for a better price."],
 ["📸","Great photos sell","Shoot in daylight with doors and curtains open. Show every room, the bathroom, kitchen, yard and the street. Our inspectors check that photos match, so keep them honest and up to date."],
 ["⚡","Reply quickly","Tenants message several landlords at once. Answering on WhatsApp within an hour often decides who gets the tenant. Turn on notifications for REZ enquiries."],
 ["🔧","Fix small things early","A dripping tap, a broken lock or a loose socket puts tenants off and grows into a big bill. Check water, power, locks and the roof every few months."],
 ["🤝","Be clear about money","Put the rent, deposit and upfront months in your listing and stick to them. Give receipts. Clear terms build trust and bring referrals."],
 ["📅","Plan ahead for move-outs","When a tenant gives notice, tap \"Tenant leaving soon\" so new tenants can apply before the room goes empty."]];
const careHTML=()=>`<div class="card box"><h3>Property care tips from REZ</h3><p class="note" style="margin-top:0">A well-kept home earns more and fills faster. Here's what works for landlords across Zambia.</p><ul class="howlist">${CARE.map(c=>`<li><div><h3>${esc(c[1])}</h3><p>${esc(c[2])}</p></div></li>`).join("")}</ul></div>`;
const rerender=()=>{const y=scrollY;clearMaps();route(true);scrollTo(0,y)};
/** v8.6: the landlord changes what tenants must bring, and the home's history, after the listing is up. */
function editReqSheet(l){const row=v=>`<div class="reqrow"><input name="req" value="${esc(v)}" placeholder="e.g. Payslip" maxlength="60"><button type="button" class="pweye reqdel" aria-label="Remove">✕</button></div>`;
 modal(`<h3 style="margin:0">Edit requirements</h3><p class="note" style="margin:0">${esc(l.title)}. Tenants see these on the listing and confirm them when they apply.</p>
 <form class="f" id="erf"><span class="lbl" style="margin:0">What tenants need to bring</span><div id="reqs">${((l.criteria||[]).length?l.criteria:[""]).map(row).join("")}</div>
 <button type="button" class="pill pill-ghost sm" id="reqadd" style="justify-self:start">+ Add a requirement</button>
 <span class="lbl" style="margin:8px 0 0">History of the home</span>
 <div class="row3"><label class="fl2"><span>People who have lived here <i>everyone, not only through REZ</i></span><input name="pastTenants" type="number" min="0" max="999" value="${l.pastTenants??""}"></label><label class="fl2"><span>Letting it since <i>year</i></span><input name="lettingSince" type="number" min="1950" max="${new Date().getFullYear()}" value="${l.lettingSince??""}" placeholder="e.g. 2018"></label></div>
 <p class="note" id="ererr" style="color:#c33;margin:0"></p><button class="pill pill-green">Save changes</button></form>`);
 const box=$("#reqs"),bindDel=()=>box.querySelectorAll(".reqdel").forEach(b=>b.onclick=()=>{b.parentElement.remove();if(!box.children.length)box.insertAdjacentHTML("beforeend",row(""));bindDel()});bindDel();
 $("#reqadd").onclick=()=>{box.insertAdjacentHTML("beforeend",row(""));bindDel();box.lastElementChild.querySelector("input").focus()};
 $("#erf").onsubmit=e=>{e.preventDefault();const f=e.target;try{DB.setListingDetails(l.id,{criteria:[...f.querySelectorAll("input[name=req]")].map(i=>i.value),pastTenants:f.querySelector("[name=pastTenants]").value,lettingSince:f.querySelector("[name=lettingSince]").value});closeSheet();toast("Requirements saved");rerender()}catch(x){$("#ererr").textContent=x.message}}}
/** Builds the action buttons for one landlord listing row. */
function actionsFor(l,sub){return actionsCore(l,sub)+`<button class="pill pill-ghost sm" data-act="editreq">Edit requirements</button>`}
function actionsCore(l,sub){const b=(a,t,c="pill-ghost")=>`<button class="pill ${c} sm" data-act="${a}">${t}</button>`;const renewB=l=>l.vexpired&&!l.renewalPaid?b("renew",`Renew verification ${K(CFG.VERIFICATION_FEE)}/yr`,"pill-green"):"";
 switch(l.status){
  case"draft":return b("submit","Submit for verification","pill-green");
  case"verification":return l.vstatus==="awaiting_payment"&&!l.payConfirmed?b("payverify",`Pay verification fee ${K(CFG.VERIFICATION_FEE)}`,"pill-green"):`<span class="note">REZ staff will contact you to inspect the property.</span>`;
  case"rejected":return b("resubmit","Fix & resubmit");
  case"unpaid":return`<button class="pill pill-green sm" data-act="paysub">Pay 1 month to go live (${K(DB.plan(DB.user()).price)})</button>`;
  case"active":return b("occupied","Mark occupied (hide)")+b("boost",isFeat(l)?"★ Extend boost":`★ Boost from ${K(BOOST.week)}/wk`,"pill-gold")+renewB(l);
  case"occupied":return b("reactivate","Reactivate","pill-green")+b("leaving","Tenant leaving soon","pill-gold")+renewB(l);
  case"expired":return b("reactivate",`Reactivate (pay 1 month)`,"pill-green")+b("occupied","It's occupied")+renewB(l);
 }return""}
function listingAction(a,l,u){const pl=DB.plan(u);if(a==="editreq")return editReqSheet(l);
 if(a==="submit"||a==="resubmit"){DB.submitForVerification(l.id);toast("Submitted for verification");return rerender()}
 if(a==="payverify")return payFlow({purpose:"verification",amount:CFG.VERIFICATION_FEE,listingId:l.id,label:`Verification: ${l.title}`,onDone:rerender});
 if(a==="boost")return boostSheet(l);
 if(a==="renew")return payFlow({purpose:"verification",amount:CFG.VERIFICATION_FEE,listingId:l.id,label:`Annual re-verification: ${l.title}`,onDone:rerender});
 if(a==="paysub")return payFlow({purpose:"subscription",amount:pl.price,label:`${pl.name} plan, 1 month`,planId:pl.id,onDone:rerender});
 if(a==="occupied"){DB.markOccupied(l.id,"landlord");toast("Hidden from search. It stays verified.");return rerender()}
 const after=r=>{if(r.limit)return toast(`Your ${pl.name} plan allows ${pl.listings} active listing(s). Upgrade or hide another.`);
  if(r.reverify){toast("REZ asked to re-inspect this property before it goes live");return rerender()}
  if(r.needPayment){rerender();return payFlow({purpose:"subscription",amount:pl.price,label:`${pl.name} plan, 1 month (reactivate)`,planId:pl.id,onDone:rerender})}
  toast("Live again");rerender()};
 if(a==="reactivate")return after(DB.reactivate(l.id));
 if(a==="leaving"){sheet(`<h3>Tenant leaving soon</h3><p class="note">Relist early so new tenants can apply before the move-out date. The listing shows "Available from" that date.</p><form class="f" id="lvf"><input type="date" name="d" required min="${new Date(DB.now()).toISOString().slice(0,10)}"><button class="pill pill-green">Relist now</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
  $("#cx").onclick=closeSheet;$("#lvf").onsubmit=e=>{e.preventDefault();const d=new FormData(e.target).get("d");closeSheet();after(DB.reactivate(l.id,{leavingDate:d}))}}
}
const AMENITIES=["Borehole","Wi-Fi","Universal kitchen","Water included","Electricity included","Prepaid ZESCO meter","Solar backup","Water tank","Security guard","Walled and gated","Parking","Garden"];
function listingForm(){const ref=sessionGet("rez_pendingRef")||"";return`<form class="f" id="lf"><label class="fl2"><span>Title</span><input name="title" required placeholder="e.g. 2 rooms near CBU"></label>
 <span class="lbl">Listing type</span><div class="fl" id="lt">${Object.entries(TYPES).map(([k,v],i)=>`<button type="button" class="chip t${i?"":" on"}" data-t="${k}">${v}</button>`).join("")}</div>
 <span class="lbl">Town</span><div class="fl" id="lc">${CITIES.map((c,i)=>`<button type="button" class="chip t${i?"":" on"}" data-c="${c}" title="${provinceOf(c)} Province">${c}</button>`).join("")}</div><small class="note" id="lprov" style="margin:0">${provinceOf(CITIES[0])} Province</small>
 <label class="fl2"><span>Address / area</span><input name="address" required></label><span class="lbl">Drop a pin (tap the map)</span><div id="pinmap"></div><small class="note" id="pinl">No pin yet: defaults to the town centre.</small>
 <span class="lbl">Pricing</span>
 <div class="row3"><label class="fl2"><span>Monthly rent (K)</span><input name="rent" type="number" required min="0"></label><label class="fl2"><span>Upfront months <i>optional</i></span><input name="upfront" type="number" min="0" max="12"></label><label class="fl2"><span>Security deposit (K) <i>optional</i></span><input name="deposit" type="number" min="0"></label></div>
 <label class="fl2"><span>Yard / plot size <i>optional</i></span><input name="yard" placeholder="e.g. 30 × 40 m"></label>
 <label class="fl2"><span>What tenants need to bring <i>comma separated</i></span><input name="criteria" placeholder="Student ID, Payslip, References"></label>
 <span class="lbl">Amenities</span><div class="amen">${AMENITIES.map(a=>`<label class="ck"><input type="checkbox" name="am" value="${esc(a)}"> ${esc(a)}</label>`).join("")}</div>
 <label class="fl2"><span>Other amenities <i>optional, comma separated</i></span><input name="amenities"></label>
 <span class="lbl">House rules</span><p class="note" style="margin:0">Add each rule on its own line. Tenants see them before they apply.</p><div id="rules"></div><button type="button" class="pill pill-ghost sm" id="addrule">+ Add a rule</button>
 <span class="lbl" id="phlbl">Photos (up to 10)</span><input type="file" id="ph" accept="image/*" multiple><div class="thumbs" id="thumbs"></div><small class="note" id="phnote" style="margin:0">Up to 10 photos. They're made smaller before saving.</small>
 <label class="fl2"><span>Agent referral code <i>optional</i></span><input name="refCode" value="${esc(ref)}" placeholder="e.g. RZ-7K2QX" autocapitalize="characters"></label>
 <div class="card box" style="background:var(--gold2);box-shadow:none;margin:4px 0"><b>Verification ${K(CFG.VERIFICATION_FEE)}/year </b><p class="note" style="margin:4px 0 0">${CFG.VERIFICATION_FEE_SCOPE==="property"?"Each property":"Your first listing"} pays a yearly verification fee. A REZ inspector visits to confirm the photos and details are true, then your listing goes live with the ✓ Verified badge (valid 12 months) once your monthly plan is paid.</p></div>
 <div class="verify-choice"><span class="lbl">Verification</span>
 <label class="ck"><input type="radio" name="vpay" value="now" checked> Pay for verification now</label>
 <label class="ck"><input type="radio" name="vpay" value="later"> Verify later</label></div>
 <p class="note" id="lferr" style="color:#c33;margin:0"></p>
 <div class="btns"><button class="pill pill-green" type="submit">List this property</button></div></form>`}
/** Wires the add-listing form: photos stay on-device; landlord picks pay-now or verify-later. */
function bindListingForm(u){let type="boarding",city=CITIES[0],pin=null,photos=[];
 const pick=(id,attr,set)=>$(id).onclick=e=>{const b=e.target.closest(".chip");if(!b)return;$(id).querySelectorAll(".chip").forEach(x=>x.classList.remove("on"));b.classList.add("on");set(b.dataset[attr])};
 const m=mkMap("pinmap",CITYLL[city],12);let mk;
 pick("#lt","t",v=>type=v);pick("#lc","c",v=>{city=v;$("#lprov").textContent=provinceOf(v)+" Province";if(!pin)m.setView(CITYLL[v],12)});
 m.on("click",e=>{pin=[+e.latlng.lat.toFixed(5),+e.latlng.lng.toFixed(5)];mk?mk.setLatLng(e.latlng):mk=L.marker(e.latlng).addTo(m);$("#pinl").textContent=`Pin: ${pin.join(", ")}`});
 const addRule=v=>{const r=document.createElement("div");r.className="rulerow";r.innerHTML=`<input name="rule" placeholder="e.g. No visitors after 21:00" value="${esc(v||"")}"><button type="button" class="pill pill-ghost sm" aria-label="Remove rule">✕</button>`;r.querySelector("button").onclick=()=>r.remove();$("#rules").appendChild(r)};
 addRule();$("#addrule").onclick=()=>addRule();
 const cap=DB.photoLimit(u);$("#phlbl").textContent=`Photos (up to ${cap})`;
 $("#ph").onchange=async e=>{const room=Math.max(0,cap-photos.length);for(const f of [...e.target.files].slice(0,room))photos.push(await compress(f));if(photos.length>cap)photos=photos.slice(0,cap);$("#thumbs").innerHTML=photos.map(p=>`<img src="${p}">`).join("");if(e.target.files.length>room)toast(`Up to ${cap} photos per listing`)};
 $("#lf").onsubmit=e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));const vpay=(f.querySelector('input[name=vpay]:checked')||{}).value||"now";
  const ll=pin||CITYLL[city];const sp=s=>(s||"").split(",").map(x=>x.trim()).filter(Boolean);
  const amenities=[...new Set([...[...f.querySelectorAll('input[name=am]:checked')].map(x=>x.value),...sp(d.amenities)])];
  const rules=[...f.querySelectorAll('input[name=rule]')].map(x=>x.value.trim()).filter(Boolean);
  const code=String(d.refCode||"").trim().toUpperCase();
  if(code){const r=DB.referral(code);if(!r)return $("#lferr").textContent="That referral code isn't valid. Check it with your agent, or leave it empty.";if(r.listingId)return $("#lferr").textContent="That referral code was already used. Ask your agent for a new one."}
  let listing;
  try{listing=DB.addListing({title:d.title,type,city,address:d.address,lat:ll[0],lng:ll[1],rent:+d.rent,deposit:+d.deposit||0,upfront:+d.upfront||0,yard:d.yard,criteria:sp(d.criteria),amenities,rules,photos:photos.slice(0,cap),owner:u.id},{draft:vpay==="later"})}
  catch(x){return $("#lferr").textContent="Could not save. Try fewer or smaller photos."}
  if(code){try{DB.useReferral(code,listing.id);sessionSet("rez_pendingRef",null)}catch(x){toast(x.message)}}
  if(vpay==="now"){toast("Property saved. Choose how to pay");rerender();return payFlow({purpose:"verification",amount:CFG.VERIFICATION_FEE,listingId:listing.id,label:`Verification: ${listing.title}`,onDone:rerender})}
  toast("Saved. Pay for verification later from your listings.");rerender()};
}
function compress(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const s=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*s;c.height=i.height*s;c.getContext("2d").drawImage(i,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.7))};i.onerror=rej;i.src=r.result};r.readAsDataURL(f)})}


// ---------- Staff / admin (demo role) ----------
let ATAB="roles",ADMQ="";
const TGKIND={inspections:"Approved inspections",referrals:"Referred listings",custom:"Task the agent ticks"};
function admin(){const u=DB.user();
 if(!isStaff(u))return app.innerHTML=`<div class="card box" style="max-width:480px;margin:30px auto"><h3>REZ staff portal</h3><p class="note">For REZ staff and admins. Sign in with your staff account to continue.</p><button class="pill pill-green" id="sd">Continue as staff</button></div>`,$("#sd").onclick=()=>{if(window.REZ_SHARED){location.hash="#/demo";return}DB.staffDemo();toast("Signed in as staff");route()};
 const all=DB.listings(),own=all.filter(l=>!l.sample),pays=DB.payments(),users=DB.users(),U=id=>users.find(x=>x.id===id)||{name:"(unknown)",phone:""};
 const queue=own.filter(l=>l.vstatus==="awaiting_payment"||l.vstatus==="inspection_scheduled");
 const overdue=own.filter(l=>l.status==="expired");
 const occ=own.filter(l=>l.status==="occupied");
 const pend=pays.filter(p=>p.status==="pending");
 const tasks=DB.tasks(),agents=DB.agents(),submitted=tasks.filter(t=>t.status==="submitted"),renewDue=own.filter(l=>l.vexpired);
 const ras=DB.roleAppsAll(),raOpen=ras.filter(a=>a.status==="submitted"||a.status==="under_review"),incs=DB.incidents(),incOpen=incs.filter(i=>i.status==="reported");
 const T=[["roles","Role applications",raOpen.length],["lreports","Listing reports",DB.listingReports().filter(r=>r.status==="new").length],["safety","Safety reports",incOpen.length],["queue","Verification queue",queue.length+renewDue.length],["tasks","Inspection tasks",submitted.length],["agents","Inspector applications",agents.filter(a=>a.agent.status==="pending").length],["listings","All listings",all.length],["payments","Payments",pend.length],["overdue","Overdue fees",overdue.length],["occupied","Occupied follow-up",occ.length],["people","People",""],["targets","Targets and points",DB.targets().reduce((a,t)=>a+Object.values(t.done||{}).filter(d=>d.status==="claimed").length,0)],["ratings","Ratings",""],["tools","Tools",""]];
 const TLABEL={open:"Open · waiting for an agent",offered:"Offered to agent",accepted:"Agent accepted",submitted:"Report submitted · review it",approved:"Report approved",handled_by_staff:"Handled by staff"};
 const taskOf=lid=>tasks.filter(t=>t.listingId===lid).slice(-1)[0];
 const approved=agents.filter(a=>DB.canInspect(a));
 const assignSel=(t,l)=>approved.length?`<form class="f inl" data-assign="${t.id}"><select name="agent" required>${approved.map(a=>({a,d:DB.km(a.agent,l)})).sort((x,y)=>x.d-y.d).map(({a,d})=>`<option value="${a.id}">${esc(a.name)} · ${d.toFixed(1)} km</option>`).join("")}</select><button class="pill pill-ghost sm">Assign to agent</button></form>`:`<span class="note">No certified REZ inspectors yet.</span>`;
 const wal=(p,m)=>p?`<a class="pill pill-ghost sm" target="_blank" href="https://wa.me/${esc(String(p).replace(/\D/g,"").replace(/^0/,"260"))}?text=${encodeURIComponent(m)}">WhatsApp landlord</a>`:`<span class="note">no phone</span>`;
 const row=(l,extra)=>{const o=U(l.owner);return`<div class="ml" data-id="${l.id}"><img src="${esc(l.photos?.[0]||"img/p1.jpg")}"><div class="mlb"><div class="sechead"><a href="#/l/${l.id}"><b>${esc(l.title)}</b></a><span class="st s-${l.status}">${esc(SLABEL[l.status])}</span></div><small class="note">${esc(l.city)} · ${esc(l.address)} · landlord ${esc(o.name)} ${esc(o.phone||"")} · ${K(l.rent)}/mo · ${l.views} views</small>${extra}</div></div>`};
 let body="";
 if(ATAB==="queue")body=renewDue.map(l=>row(l,`<p class="note" style="margin:6px 0"><b>${esc(vstatusLabel(l))}</b> · verified until ${D(l.verifiedUntil)}. Badge hidden until re-inspected.</p>`)).join("")+queue.map(l=>{const vp=pays.filter(p=>p.listingId===l.id&&p.purpose==="verification"&&p.status==="pending");
  const tk=taskOf(l.id);return row(l,`<p class="note" style="margin:6px 0"><b>${esc(vstatusLabel(l))}</b>${l.flagReverify?" · re-verification requested":""}${tk&&["open","offered","accepted","submitted"].includes(tk.status)?` · task: <b>${esc(TLABEL[tk.status])}</b>${tk.agentId?` (${esc(U(tk.agentId).name)})`:""}`:""}</p>`+
  (l.vstatus==="awaiting_payment"&&!l.payConfirmed?(vp.length?`<div class="btns">${vp.map(p=>`<button class="pill pill-green sm" data-rec="${p.id}">Record payment ${p.ref}</button>`).join("")}</div>`:`<span class="note">Landlord hasn't started the ${K(CFG.VERIFICATION_FEE)} payment yet.</span>`):
   l.vstatus==="awaiting_payment"?`<form class="f inl" data-sched="${l.id}"><input type="date" name="date" required><input name="inspector" required placeholder="Inspector name"><button class="pill pill-green sm">Schedule inspection</button></form>`:
   `<p class="note" style="margin:0">Booked ${D(l.inspection?.scheduledFor)} · ${esc(l.inspection?.inspector)}</p><button class="pill pill-green sm" data-insp="${l.id}">Record inspection result</button>`))}).join("")||"<p class='note'>Queue is empty.</p>";
 if(ATAB==="tasks")body=`<p class="note">A task is created when a verification fee is recorded (or a re-verification is paid). Field agents near the property can accept it, or you can assign one. Approving a report sets the property's verification and credits the agent's commission (amount agreed with REZ).</p>`+(tasks.slice().reverse().filter(t=>DB.listing(t.listingId)).map(t=>{const l=DB.listing(t.listingId);return row(l,`<p class="note" style="margin:6px 0">${tkind(t)} · <b>${esc(TLABEL[t.status]||t.status)}</b>${t.agentId?` · ${esc(U(t.agentId).name)}`:""}${t.visitDate?` · visit ${D(t.visitDate)}`:""} · commission due</p><div class="btns">${t.status==="open"?assignSel(t,l):""}${t.status==="submitted"?`<button class="pill pill-green sm" data-review="${t.id}">Review report</button>`:""}</div>`)}).join("")||"<p class='note'>No inspection tasks yet.</p>");
 if(ATAB==="agents")body=`<p class="note">Estate agents and property people applying to inspect for REZ. Check their experience and documents (and their NRC/ID in person), then approve to issue a <b>REZ Certified Inspector</b> certificate, or reject with a reason. Licence numbers are self-declared until we verify them in person.</p>`+(agents.slice().sort((x,y)=>(y.agent.status==="pending")-(x.agent.status==="pending")).map(a=>{const g=a.agent,cm=DB.commissions(a.id),c=DB.certFor(a.id),cs=DB.certStatus(c),docs=g.docs||[];
  const stl={pending:"Pending review",approved:cs==="valid"?"Approved · certified":"Approved · certificate "+cs,rejected:"Rejected · waiting for resubmission",suspended:"Suspended"}[g.status]||g.status;
  return`<div class="ml insp" data-ag="${a.id}"><div class="av" style="width:56px;height:56px;flex:none">${esc(initials(a.name))}</div><div class="mlb"><div class="sechead"><b>${esc(a.name)}</b><span class="st ${g.status==="approved"&&cs==="valid"?"":g.status==="pending"?"warn":"bad"}">${esc(stl)}</span></div><small class="note">${esc(a.phone||"")} · ${esc(g.email||a.email)} · base ${esc(g.baseCity)} · covers ${esc((g.areas||[]).join(", "))}${g.areaText?` (${esc(g.areaText)})`:""} · ${esc((g.availability||[]).join(", ")||"availability not set")} · NRC/ID ${g.nrc?"given (check in person)":"not given"} · agreement ${esc(g.agreementVersion||"")} ticked ${D(g.agreementAt)}${g.submittedAt?` · applied ${D(g.submittedAt)}`:""}</small>
  <div class="facts"><span>${g.experienceYears!=null?esc(g.experienceYears)+" yr"+(+g.experienceYears===1?"":"s")+" property experience":"Experience not given"}</span><span>${g.licenceType&&g.licenceType!=="none"?`${esc(LICL[g.licenceType]||g.licenceType)} licence ${esc(g.licenceNo||"(no number)")} · self-declared, not checked`:"No licence declared"}</span><span>${docs.length} document${docs.length===1?"":"s"}</span></div>
  ${g.experience?`<p class="amsg">“${esc(g.experience)}”</p>`:""}${docList(docs)}
  ${g.status==="rejected"&&g.reviewNote?`<p class="note" style="margin:6px 0;color:#a33">Rejected by ${esc(g.reviewedBy||"REZ")}: ${esc(g.reviewNote)}</p>`:""}${c?`<p class="note" style="margin:6px 0">Certificate <b>${esc(c.no)}</b> · ${esc(cs)} · expires ${D(c.expires)}</p>`:""}
  <div class="btns">${g.status==="pending"?`<button class="pill pill-green sm" data-agok="${a.id}">Approve &amp; issue certificate</button><button class="pill pill-ghost sm" data-agrej="${a.id}">Reject</button>`:g.status==="suspended"?`<button class="pill pill-green sm" data-agok="${a.id}">Reinstate &amp; issue new certificate</button>`:g.status==="approved"?`${c?`<a class="pill pill-ghost sm" href="#/cert/${c.id}">View certificate</a>`:""}${cs!=="valid"?`<button class="pill pill-green sm" data-agcert="${a.id}">Issue new certificate</button>`:""}<button class="pill pill-ghost sm" data-agsus="${a.id}">Suspend</button>`:""}</div>
  ${cm.length?`<div class="list" style="margin-top:8px">${cm.map(c=>`<div class="it"><small>${esc((DB.listing(c.listingId)||{}).title||"")} · ${K(c.amount)}</small>${c.status==="pending"?`<button class="pill pill-ghost sm" data-cpay="${c.id}">Record payout (mock)</button>`:`<span class="st">Paid · ${esc(c.payoutRef)}</span>`}</div>`).join("")}</div>`:""}</div></div>`}).join("")||"<p class='note'>No inspector applications yet. Share the “Apply as a REZ inspector” page with local estate agents.</p>");
 if(ATAB==="listings")body=all.map(l=>row(l,`<p class="note" style="margin:6px 0">Verification: ${esc(vstatusLabel(l))}${l.inspection?.inspector?` · inspected by ${esc(l.inspection.inspector)} ${D(l.inspection.date)}`:""}</p>${l.sample?"":`<div class="btns">${l.status==="active"?`<button class="pill pill-ghost sm" data-occ="${l.id}">Mark occupied</button>`:""}${l.vstatus==="verified"&&!l.flagReverify?`<button class="pill pill-ghost sm" data-flag="${l.id}">Flag for re-verification</button>`:""}<button class="pill pill-ghost sm" data-hist="${l.id}">History</button>${l.removed?`<button class="pill pill-ghost sm" data-unrm="${l.id}">Restore</button>`:`<button class="pill pill-ghost sm" data-rm="${l.id}">Remove listing</button>`}</div>${l.removed?`<p class="note" style="margin:6px 0;color:#a33">Removed: ${esc(l.removedReason)}</p>`:""}`}`)).join("");
 if(ATAB==="payments")body=`<p class="note">Payments arrive outside the site for now (mobile money etc.). Staff records the <b>transaction ID, amount and timestamp</b> against the reference, and Boaz verifies all three before anything counts as paid.</p><div class="list">${pays.slice().reverse().map(p=>`<div class="it"><div><b>${p.ref}</b> · ${esc(p.purpose)} · ${K(p.amount)} · ${esc(p.method)}<br><small class="note">${esc(U(p.landlord).name)} · created ${D(p.created)}${p.transaction_id?` · txn <b>${esc(p.transaction_id)}</b> · ${K(p.paid_amount)} · ${esc(p.paid_at)} · by ${esc(p.recorded_by)} · Boaz: not yet verified`:""}</small></div>${p.status==="pending"?`<button class="pill pill-green sm" data-rec="${p.id}">Record payment</button>`:`<span class="st">Recorded</span>`}</div>`).join("")||"<p class='note'>No payment references yet.</p>"}</div>`;
 if(ATAB==="overdue")body=`<p class="note">Fee unpaid, so these are hidden. Follow up by WhatsApp, email or a call. If the landlord says it's occupied, mark it occupied: it stays verified in the database.</p>`+(overdue.map(l=>{const o=U(l.owner);return row(l,`<p class="note" style="margin:6px 0">Plan expired ${D(o.subPaidUntil)}</p><div class="btns">${wal(o.phone,`Hi ${o.name}, this is REZ Homes. Your listing "${l.title}" is hidden because this month's fee is unpaid. Is it still available, or is it occupied?`)}<button class="pill pill-ghost sm" data-occ="${l.id}">Landlord says occupied</button><button class="pill pill-ghost sm" data-note="${l.id}">Log follow-up</button></div>`)}).join("")||"<p class='note'>No overdue listings.</p>");
 if(ATAB==="occupied")body=`<p class="note">Occupied listings stay verified but hidden. Check in about ${CFG.OCCUPIED_FOLLOWUP_DAYS} days after they were marked occupied, in case a tenant is leaving.</p>`+(occ.map(l=>{const o=U(l.owner),due=(l.occupiedSince||0)+CFG.OCCUPIED_FOLLOWUP_DAYS*DB.DAY;return row(l,`<p class="note" style="margin:6px 0">Occupied since ${D(l.occupiedSince)} (by ${esc(l.hiddenBy||"?")}) · check-in ${due<DB.now()?"<b style='color:#c33'>due now</b>":"due "+D(due)}</p><div class="btns">${wal(o.phone,`Hi ${o.name}, REZ Homes here. Is your tenant at "${l.title}" staying, or will it be available soon?`)}<button class="pill pill-ghost sm" data-note="${l.id}">Log check-in</button></div>`)}).join("")||"<p class='note'>No occupied listings.</p>");
 if(ATAB==="roles"){const RST={submitted:"New",under_review:"Waiting for review",approved:"Approved · waiting for payment",active:"Active",declined:"Declined"};
  body=`<p class="note">Tenants applying to become landlords or REZ agents. Check the ID and documents, then approve or decline. Approved people pay (landlord: first month of a plan; agent: the ${K(CFG.AGENT_KIT_FEE)} kit). Record that payment in Payments and the role switches on. Agents also get their inspector certificate then.</p>`+(ras.slice().sort((x,y)=>(["submitted","under_review"].includes(y.status))-(["submitted","under_review"].includes(x.status))||y.created-x.created).map(a=>{const p=U(a.userId);
  return`<div class="ml"><div class="av" style="width:56px;height:56px;flex:none">${esc(initials(p.name))}</div><div class="mlb"><div class="sechead"><b>${esc(p.name)} · ${a.kind==="landlord"?"Landlord":"Agent"}</b><span class="st ${a.status==="declined"?"bad":a.status==="active"?"":"warn"}">${esc(RST[a.status]||a.status)}</span></div>
  <small class="note">${esc(p.email||"")} · ${esc(p.phone||"")} · applied ${D(a.created)} · ${esc((a.idType||"").toUpperCase())} ${esc(a.idNumber||"")} · TPIN ${esc(a.tpin||"")} · ${esc(a.address||"")}${a.baseCity?` · lives in ${esc(a.baseCity)} (${esc(provinceOf(a.baseCity))})`:""}${a.experienceYears!=null&&a.kind==="agent"?` · ${esc(a.experienceYears)} yr experience`:""}</small>
  <div class="facts"><span>ID: ${esc(a.idFileName||"none")}</span><span>Photo: ${esc(a.selfieFileName||"none")}</span>${a.kind==="landlord"?`<span>Ownership: ${a.ownershipVia==="email"?"Ownership papers by email":esc(a.ownershipFileName||"no ownership file")}</span>`:""}</div>
  ${a.experience?`<p class="amsg">“${esc(a.experience)}”</p>`:""}${a.reviewNote?`<p class="note" style="margin:6px 0">Note: ${esc(a.reviewNote)}</p>`:""}
  ${["submitted","under_review"].includes(a.status)?`<div class="btns"><button class="pill pill-green sm" data-raok="${a.id}">Approve</button><button class="pill pill-ghost sm" data-ranok="${a.id}">Decline</button></div>`:""}</div></div>`}).join("")||"<p class='note'>No landlord or agent applications yet.</p>")}
 if(ATAB==="lreports")body=`<p class="note">Reports that a listing doesn't match. Check the listing, ask the landlord or send an agent, then mark it handled.</p>`+(DB.listingReports().map(r=>{const l=DB.listing(r.listingId)||{title:"(listing removed)"};return`<div class="ml"><div class="mlb"><div class="sechead"><a href="#/l/${esc(r.listingId)}"><b>${esc(l.title)}</b></a><span class="st ${r.status==="new"?"warn":""}">${r.status==="new"?"New":"Handled"}</span></div><small class="note">${esc((LREASONS.find(x=>x[0]===r.reason)||[,r.reason])[1])} · ${D(r.created)} · ${r.reportedBy?esc(U(r.reportedBy).name):"Not signed in"}${r.contact?" · "+esc(r.contact):""}</small>${r.details?`<p class="amsg">“${esc(r.details)}”</p>`:""}${r.status==="new"?`<div class="btns"><button class="pill pill-green sm" data-lrok="${r.id}">Mark handled</button></div>`:""}</div></div>`}).join("")||"<p class='note'>No listing reports.</p>");
 if(ATAB==="safety")body=`<p class="note">Safety problems reported on listings. Check with the landlord, and the agent if needed. Confirmed reports show on the listing's safety record; dismissed ones don't.</p>`+(incs.map(i=>{const l=DB.listing(i.listingId)||{title:"(listing removed)"};return`<div class="ml"><div class="mlb"><div class="sechead"><a href="#/l/${esc(i.listingId)}"><b>${esc(l.title)}</b></a><span class="st ${i.status==="reported"?"warn":i.status==="confirmed"?"bad":""}">${esc({reported:"New",confirmed:"Confirmed",dismissed:"Dismissed"}[i.status])}</span></div><small class="note">${esc(INCL[i.kind]||i.kind)}${i.when?` · ${esc(i.when)}`:""} · reported ${D(i.created)} by ${esc(U(i.reportedBy).name)}</small><p class="amsg">“${esc(i.details)}”</p>${i.status==="reported"?`<div class="btns"><button class="pill pill-green sm" data-incok="${i.id}">Confirm</button><button class="pill pill-ghost sm" data-incno="${i.id}">Dismiss</button></div>`:""}</div></div>`}).join("")||"<p class='note'>No safety reports.</p>");
 if(ATAB==="people"){const q=(ADMQ||"").toLowerCase(),list=users.filter(p=>!q||[p.name,p.email,p.phone,(p.kyc||{}).idNumber].join(" ").toLowerCase().includes(q));
  body=`<form class="f inl" id="newu"><input name="name" required placeholder="Full name"><input name="email" type="email" required placeholder="Email"><input name="phone" placeholder="Phone"><select name="role"><option value="tenant">Tenant</option><option value="landlord">Landlord</option><option value="agent">Agent</option></select><button class="pill pill-green sm">Create account</button></form>
  <p class="note" style="margin:6px 0 12px">The person finishes the account by signing up with the same email and choosing a password.</p>
  <input class="search" id="pq" placeholder="Search names, emails, phones, ID numbers" value="${esc(ADMQ||"")}">
  ${list.map(p=>{const roles=p.roles||[p.role||"tenant"],miss=isStaff(p)?[]:DB.kycMissing(p,roles.includes("landlord")?"landlord":roles.includes("agent")?"agent":"tenant");
  return`<div class="ml"><div style="flex:none">${avatar(p,48)}</div><div class="mlb"><div class="sechead"><b>${esc(p.name||"(no name)")}</b><span class="st ${p.locked?"bad":""}">${p.locked?"Locked":roles.map(r=>ACCT_LABEL[r]||(r==="admin"?"Admin":r)).join(" · ")}</span></div>
  <small class="note">${esc(p.email||"")} · ${esc(p.phone||"no phone")} · joined ${D(p.created)}${p.createdByAdmin&&!p.password?" · not claimed yet":""} · details ${miss.length?`missing ${miss.length}`:"complete"}${p.locked?` · locked by ${esc(p.lockedBy||"REZ")}: ${esc(p.lockReason||"")}`:""}</small>
  ${isStaff(p)?"":`<div class="btns"><a class="pill pill-ghost sm" href="#/u/${esc(p.id)}">Profile</a><button class="pill pill-ghost sm" data-kyc="${esc(p.id)}">Details</button>${p.locked?`<button class="pill pill-green sm" data-unlock="${esc(p.id)}">Unlock</button>`:`<button class="pill pill-ghost sm" data-lock="${esc(p.id)}">Lock</button>`}</div>`}</div></div>`}).join("")||"<p class='note'>No one matches.</p>"}`}
 if(ATAB==="targets"){const P=DB.pointsCfg(),tg=DB.targets(),ags=agents;
  body=`<h3 style="margin:0 0 6px">How agents earn points</h3><form class="f" id="ptcfg"><div class="row3">
  <label class="fl2"><span>Small property</span><input name="small" type="number" min="0" value="${P.inspection.small}"></label><label class="fl2"><span>Medium property</span><input name="medium" type="number" min="0" value="${P.inspection.medium}"></label><label class="fl2"><span>Large property</span><input name="large" type="number" min="0" value="${P.inspection.large}"></label>
  <label class="fl2"><span>Free walking km</span><input name="freeKm" type="number" min="0" value="${P.freeKm}"></label><label class="fl2"><span>Points per extra km</span><input name="perKm" type="number" min="0" value="${P.perKm}"></label><label class="fl2"><span>Most travel points</span><input name="maxTravel" type="number" min="0" value="${P.maxTravel}"></label>
  <label class="fl2"><span>Referral that passes inspection</span><input name="referral" type="number" min="0" value="${P.referral}"></label><label class="fl2"><span>One point is worth (K)</span><input name="kwachaPerPoint" type="number" min="0" value="${P.kwachaPerPoint}"></label></div><button class="pill pill-green sm">Save points rules</button></form>
  <h3 style="margin:18px 0 6px">Set a target</h3><form class="f" id="newt"><div class="row3"><label class="fl2"><span>Agent</span><select name="agentId"><option value="all">All agents</option>${ags.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select></label>
  <label class="fl2"><span>Target</span><input name="title" required placeholder="e.g. Inspect 5 properties in Kitwe"></label><label class="fl2"><span>Counts</span><select name="kind">${Object.entries(TGKIND).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
  <label class="fl2"><span>Number to reach</span><input name="goal" type="number" min="1" value="5"></label><label class="fl2"><span>Due</span><input name="due" type="date"></label><label class="fl2"><span>Points when confirmed</span><input name="points" type="number" min="0" value="20"></label></div><button class="pill pill-green sm">Add target</button></form>
  <h3 style="margin:18px 0 6px">Targets</h3>${tg.map(t=>{const who=t.agentId==="all"?ags:ags.filter(a=>a.id===t.agentId);return`<div class="ml"><div class="mlb"><div class="sechead"><b>${esc(t.title)}</b><button class="pill pill-ghost sm" data-trm="${t.id}">Remove</button></div><small class="note">${t.agentId==="all"?"All agents":esc((DB.userById(t.agentId)||{}).name||"")} · ${esc(TGKIND[t.kind])} · goal ${t.goal}${t.due?` · due ${D(t.due)}`:""} · ${t.points} points</small>
   <div class="list">${who.map(a=>{const d=(t.done||{})[a.id];return`<div class="it"><small>${esc(a.name)} · ${Math.min(t.goal,DB.targetProgress(t,a.id))} of ${t.goal}</small>${d?d.status==="claimed"?`<span><button class="pill pill-green sm" data-tok="${t.id}|${a.id}">Confirm</button> <button class="pill pill-ghost sm" data-tno="${t.id}|${a.id}">Send back</button></span>`:`<span class="st">Confirmed</span>`:`<span class="note">Open</span>`}</div>`}).join("")||"<p class='note'>No agents yet.</p>"}</div></div></div>`}).join("")||"<p class='note'>No targets yet.</p>"}
  <h3 style="margin:18px 0 6px">Points by agent</h3><div class="list">${ags.map(a=>({a,t:DB.pointsTotal(a.id)})).sort((x,y)=>y.t-x.t).map(({a,t})=>`<div class="it"><span>${esc(a.name)}</span><b>${t} points · ${K(t*P.kwachaPerPoint)}</b></div>`).join("")||"<p class='note'>No agents yet.</p>"}</div>`}
 if(ATAB==="ratings"){const rv=DB.reviewsAll();body=`<p class="note">Ratings from tenants the landlord accepted. Reply as REZ, or hide a rating that breaks the rules (hidden ratings don't count).</p>`+(rv.map(r=>{const l=DB.listing(r.listingId)||{title:"(listing)"};return`<div class="ml"><div class="mlb"><div class="sechead"><a href="#/l/${esc(r.listingId)}"><b>${esc(l.title)}</b></a><span class="st ${r.hidden?"bad":""}">${r.hidden?"Hidden":"Public"}</span></div>
  <small class="note">${esc(r.tenantName||"Tenant")} · ${r.homeStars}★ home · ${r.landlordStars}★ landlord · ${D(r.created)}</small>${r.comment?`<p class="amsg">“${esc(r.comment)}”</p>`:""}${r.reply?`<p class="rezreply"><b>REZ replied:</b> ${esc(r.reply)}</p>`:""}
  <div class="btns"><button class="pill pill-ghost sm" data-rrep="${r.id}">${r.reply?"Edit reply":"Reply"}</button><button class="pill pill-ghost sm" data-rhide="${r.id}" data-h="${r.hidden?0:1}">${r.hidden?"Show again":"Hide"}</button></div></div></div>`}).join("")||"<p class='note'>No ratings yet.</p>")}
 if(ATAB==="tools")body=`<p class="note">Clock offset: ${Math.round(DB.clockOffset()/DB.DAY)} days. Advance it to test fee expiry and follow-ups.</p><div class="btns"><button class="pill pill-gold sm" id="adv">Advance 31 days</button><button class="pill pill-ghost sm" id="rst">Reset clock</button><button class="pill pill-ghost sm" id="out">Leave staff mode</button></div>`;
 app.innerHTML=`<div class="fade" style="padding-top:20px"><div class="sechead"><h2>REZ admin</h2></div>
 <div class="kpis"><div class="card"><small>To verify</small><b>${queue.length}</b><em>${submitted.length} report(s) to review</em></div><div class="card"><small>Live</small><b>${all.filter(l=>l.status==="active").length}</b></div><div class="card"><small>Overdue</small><b>${overdue.length}</b></div><div class="card"><small>Payments to record</small><b>${pend.length}</b></div></div>
 <div class="tabs">${T.map(t=>`<button class="${ATAB===t[0]?"on":""}" data-t="${t[0]}">${t[1]}${t[2]!==""?` <i>${t[2]}</i>`:""}</button>`).join("")}</div>
 <div class="card box"><div class="mylist">${body}</div></div></div>`;
 app.querySelector(".tabs").onclick=e=>{const b=e.target.closest("button");if(b){ATAB=b.dataset.t;admin()}};
 app.querySelectorAll("[data-lrok]").forEach(b=>b.onclick=()=>{DB.setListingReportStatus(b.dataset.lrok,"handled");toast("Marked handled");admin()});
 app.querySelectorAll("[data-incok]").forEach(b=>b.onclick=()=>{DB.setIncidentStatus(b.dataset.incok,"confirmed");toast("Confirmed · shows on the listing");admin()});
 app.querySelectorAll("[data-incno]").forEach(b=>b.onclick=()=>{DB.setIncidentStatus(b.dataset.incno,"dismissed");toast("Dismissed");admin()});
 app.querySelectorAll("[data-raok]").forEach(b=>b.onclick=()=>{DB.setRoleAppStatus(b.dataset.raok,"approved");toast("Approved · they can pay now");admin()});
 app.querySelectorAll("[data-ranok]").forEach(b=>b.onclick=()=>{sheet(`<h3>Decline application</h3><p class="note" style="margin:0">Tell them what to fix. They see this on their account.</p><form class="f" id="rdf"><textarea name="note" rows="3" required placeholder="Reason (e.g. the ID photo is unclear, please apply again with a clear photo)"></textarea><button class="pill pill-green">Decline and notify</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
  $("#cx").onclick=closeSheet;$("#rdf").onsubmit=e=>{e.preventDefault();DB.setRoleAppStatus(b.dataset.ranok,"declined",new FormData(e.target).get("note"));closeSheet();toast("Declined · applicant notified");admin()}});
 app.querySelectorAll("[data-rec]").forEach(b=>b.onclick=()=>recordSheet(pays.find(p=>p.id===b.dataset.rec)));
 app.querySelectorAll("[data-assign]").forEach(f=>f.onsubmit=e=>{e.preventDefault();try{DB.assignTask(f.dataset.assign,new FormData(f).get("agent"),u.name);toast("Offered to agent · they get a notification");admin()}catch(x){toast(x.message)}});
 app.querySelectorAll("[data-review]").forEach(b=>b.onclick=()=>reviewSheet(DB.task(b.dataset.review)));
 app.querySelectorAll("[data-agok]").forEach(b=>b.onclick=()=>{try{const c=DB.reviewAgent(b.dataset.agok,"approve");toast(`Approved · certificate ${c.no} issued`);admin()}catch(x){toast(x.message)}});
 app.querySelectorAll("[data-agcert]").forEach(b=>b.onclick=()=>{try{const c=DB.issueCertificate(b.dataset.agcert);toast(`Certificate ${c.no} issued`);admin()}catch(x){toast(x.message)}});
 app.querySelectorAll("[data-agrej]").forEach(b=>b.onclick=()=>{const a=DB.userById(b.dataset.agrej);sheet(`<h3>Reject ${esc(a.name)}</h3><p class="note" style="margin:0">Tell the applicant what to fix. They see this and can update their application and apply again.</p><form class="f" id="rjf"><textarea name="note" rows="3" required placeholder="Reason (e.g. the diploma scan is unreadable: please upload a clear PDF)"></textarea><p class="note" id="rjerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Reject and notify</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
  $("#cx").onclick=closeSheet;$("#rjf").onsubmit=e=>{e.preventDefault();try{DB.reviewAgent(a.id,"reject",{note:new FormData(e.target).get("note")});closeSheet();toast("Rejected · applicant notified");admin()}catch(x){$("#rjerr").textContent=x.message}}});
 app.querySelectorAll("[data-agsus]").forEach(b=>b.onclick=()=>{DB.approveAgent(b.dataset.agsus,"suspended");toast("Agent suspended");admin()});
 app.querySelectorAll("[data-cpay]").forEach(b=>b.onclick=()=>{const r=prompt("Payout reference","PAY-"+Date.now().toString(36).toUpperCase());if(r){DB.markCommissionPaid(b.dataset.cpay,{ref:r,by:u.name});toast("Payout recorded");admin()}});
 app.querySelectorAll("[data-sched]").forEach(f=>f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));DB.scheduleInspection(f.dataset.sched,d);toast("Inspection scheduled");admin()});
 app.querySelectorAll("[data-insp]").forEach(b=>b.onclick=()=>inspectSheet(DB.listing(b.dataset.insp)));
 app.querySelectorAll("[data-occ]").forEach(b=>b.onclick=()=>{DB.markOccupied(b.dataset.occ,"staff");toast("Marked occupied · stays verified");admin()});
 app.querySelectorAll("[data-flag]").forEach(b=>b.onclick=()=>{const r=prompt("Reason for re-verification?","Tenant report: photos don't match");if(r){DB.flagReverify(b.dataset.flag,r);toast("Flagged: next reactivation needs inspection");admin()}});
 app.querySelectorAll("[data-note]").forEach(b=>b.onclick=()=>{const r=prompt("Follow-up note");if(r){DB.updateListing(b.dataset.note,x=>({notes:[...(x.notes||[]),{at:DB.now(),text:"Follow-up: "+r,by:u.name}]}));toast("Logged");admin()}});
 app.querySelectorAll("[data-hist]").forEach(b=>b.onclick=()=>{const l=DB.listing(b.dataset.hist);sheet(`<h3>History: ${esc(l.title)}</h3><div class="list">${(l.notes||[]).map(n=>`<div class="it"><small>${D(n.at)} · ${esc(n.by)}</small><span>${esc(n.text)}</span></div>`).join("")||"<p class='note'>No history.</p>"}</div><button class="pill pill-ghost" id="cx">Close</button>`);$("#cx").onclick=closeSheet});
 const pq=$("#pq");if(pq)pq.oninput=()=>{ADMQ=pq.value;clearTimeout(pq._t);pq._t=setTimeout(()=>{admin();const x=$("#pq");if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length)}},350)};
 const nu=$("#newu");if(nu)nu.onsubmit=e=>{e.preventDefault();try{const p=DB.createUser(Object.fromEntries(new FormData(nu)));toast(`Account made for ${p.name}`);admin()}catch(x){toast(x.message)}};
 app.querySelectorAll("[data-lock]").forEach(b=>b.onclick=()=>{const p=DB.userById(b.dataset.lock);sheet(`<h3>Lock ${esc(p.name)}'s account</h3><p class="note" style="margin:0">They can't sign in until you unlock it. Their listings stay as they are.</p><form class="f" id="lkf"><textarea name="r" rows="3" required placeholder="Which term did they break?"></textarea><button class="pill pill-green">Lock account</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);$("#cx").onclick=closeSheet;$("#lkf").onsubmit=e=>{e.preventDefault();try{DB.lockUser(p.id,new FormData(e.target).get("r"));closeSheet();toast("Locked");admin()}catch(x){toast(x.message)}}});
 app.querySelectorAll("[data-unlock]").forEach(b=>b.onclick=()=>{DB.unlockUser(b.dataset.unlock);toast("Unlocked");admin()});
 app.querySelectorAll("[data-kyc]").forEach(b=>b.onclick=()=>kycSheet(DB.userById(b.dataset.kyc)));
 app.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{const l=DB.listing(b.dataset.rm);sheet(`<h3>Remove ${esc(l.title)}</h3><p class="note" style="margin:0">It comes off the site and the landlord sees your reason. You can restore it later.</p><form class="f" id="rmf"><textarea name="r" rows="3" required placeholder="What doesn't meet REZ standards?"></textarea><button class="pill pill-green">Remove listing</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);$("#cx").onclick=closeSheet;$("#rmf").onsubmit=e=>{e.preventDefault();try{DB.removeListing(l.id,new FormData(e.target).get("r"));closeSheet();toast("Removed · landlord told");admin()}catch(x){toast(x.message)}}});
 app.querySelectorAll("[data-unrm]").forEach(b=>b.onclick=()=>{DB.restoreListing(b.dataset.unrm);toast("Restored");admin()});
 const pc=$("#ptcfg");if(pc)pc.onsubmit=e=>{e.preventDefault();DB.setPointsCfg(Object.fromEntries(new FormData(pc)));toast("Points rules saved");admin()};
 const nt=$("#newt");if(nt)nt.onsubmit=e=>{e.preventDefault();try{DB.setTarget(Object.fromEntries(new FormData(nt)));toast("Target set · agents told");admin()}catch(x){toast(x.message)}};
 app.querySelectorAll("[data-trm]").forEach(b=>b.onclick=()=>{DB.removeTarget(b.dataset.trm);toast("Target removed");admin()});
 app.querySelectorAll("[data-tok],[data-tno]").forEach(b=>b.onclick=()=>{const[t,a]=(b.dataset.tok||b.dataset.tno).split("|");DB.confirmTarget(t,a,!!b.dataset.tok);toast(b.dataset.tok?"Confirmed · points added":"Sent back");admin()});
 app.querySelectorAll("[data-rrep]").forEach(b=>b.onclick=()=>{const r=DB.reviewsAll().find(x=>x.id===b.dataset.rrep);sheet(`<h3>Reply as REZ</h3><p class="note" style="margin:0">Shows under the rating on the listing.</p><form class="f" id="rrf"><textarea name="t" rows="3" required maxlength="400">${esc(r.reply||"")}</textarea><button class="pill pill-green">Save reply</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);$("#cx").onclick=closeSheet;$("#rrf").onsubmit=e=>{e.preventDefault();DB.replyReview(r.id,new FormData(e.target).get("t"));closeSheet();toast("Reply saved");admin()}});
 app.querySelectorAll("[data-rhide]").forEach(b=>b.onclick=()=>{DB.hideReview(b.dataset.rhide,b.dataset.h==="1");toast(b.dataset.h==="1"?"Hidden":"Shown again");admin()});
 const ad=$("#adv");if(ad){ad.onclick=()=>{DB.advanceClock(31);toast("Clock +31 days");admin()};$("#rst").onclick=()=>{DB.resetClock();admin()};$("#out").onclick=()=>{DB.signOut();location.hash="#/account"}}
}
function recordSheet(p){const u=DB.user();
 sheet(`<h3>Record payment ${p.ref}</h3><p class="note">${esc(p.purpose)} · ${K(p.amount)} due · ${esc(p.method)}. Enter the details from the mobile money / bank / Binance record. All three are required for Boaz to verify.</p>
 <form class="f" id="rf"><input name="transaction_id" required placeholder="Transaction ID (e.g. MP241017.1234.A12345)"><input name="amount" type="number" required step="0.01" placeholder="Amount received (K)" value=""><input name="paid_at" type="datetime-local" required><p class="note" id="rerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Save payment record</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 $("#cx").onclick=closeSheet;
 $("#rf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{DB.recordPayment(p.id,{...d,recorded_by:u.name});closeSheet();toast("Payment recorded · awaiting Boaz verification");admin()}catch(x){$("#rerr").textContent=x.message}};
}
function inspectSheet(l){const u=DB.user();let photos=[];
 sheet(`<h3>Inspection: ${esc(l.title)}</h3><p class="note">Confirm the photos and claims (rent, deposit, yard, amenities) match what you saw on site.</p>
 <form class="f" id="if"><div class="seg" id="res"><button type="button" class="on" data-r="verified">✓ Verified</button><button type="button" data-r="rejected">✕ Rejected</button></div>
 <input name="inspector" required placeholder="Inspector" value="${esc(l.inspection?.inspector||u.name)}"><input name="date" type="date" required value="${esc(l.inspection?.scheduledFor||"")}">
 <textarea name="notes" rows="3" required placeholder="Inspection notes (what matched, what didn't)"></textarea><span class="lbl">Inspection photos</span><input type="file" id="iph" accept="image/*" multiple><div class="thumbs" id="ith"></div>
 <button class="pill pill-green">Save result</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 let result="verified";$("#res").onclick=e=>{const b=e.target.closest("button");if(!b)return;$("#res").querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");result=b.dataset.r};
 $("#iph").onchange=async e=>{for(const f of [...e.target.files].slice(0,4))photos.push(await compress(f));$("#ith").innerHTML=photos.map(p=>`<img src="${p}">`).join("")};
 $("#cx").onclick=closeSheet;
 $("#if").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));DB.completeInspection(l.id,{...d,result,photos});closeSheet();toast(result==="verified"?"Verified ✓":"Rejected");admin()};
}

// ---------- Notifications inbox ----------
function inbox(){const u=DB.user();if(!u)return authView("in");const ns=DB.notifications();
 app.innerHTML=`<div class="fade" style="padding-top:20px"><div class="sechead"><h2>Notifications</h2>${ns.some(n=>!n.read)?`<button class="pill pill-ghost sm" id="mar">Mark all read</button>`:""}</div>
 <p class="note" style="margin:6px 0 14px">In-app now. Email, SMS and WhatsApp follow once delivery is on.</p>
 <div class="nlist">${ns.map(n=>{const d=n.data||{};const act=n.key==="application_accepted_viewing"?`<a class="pill pill-green sm" target="_blank" rel="noopener" href="${REZ_TPL.waLink(d.landlord_phone,`Hi ${d.landlord_name}, thank you for accepting my application for ${d.listing_title}. ${d.viewing_date} works for me to view it.`)}">Confirm viewing on WhatsApp</a><a class="pill pill-ghost sm" target="_blank" rel="noopener" href="${esc(d.directions_url)}">Directions</a>`
  :n.key==="application_accepted_pay"?`<button class="pill pill-green sm" data-pay="${n.id}">Confirm &amp; pay to secure it</button><a class="pill pill-ghost sm" target="_blank" rel="noopener" href="${REZ_TPL.waLink(d.landlord_phone,`Hi ${d.landlord_name}, I'd like to secure ${d.listing_title}. How do I pay the move-in cost of ${d.move_in_total}?`)}">WhatsApp landlord</a>`
  :n.key==="agent_task_assigned"||n.key==="inspector_approved"?`<a class="pill pill-green sm" href="#/agent">Open my tasks</a>`:n.key==="inspector_application_rejected"?`<a class="pill pill-green sm" href="#/agent">Update my application</a>`:n.link?`<a class="pill pill-ghost sm" href="${esc(n.link)}">Open</a>`:"";
  return`<div class="card notif${n.read?"":" unread"}" data-n="${n.id}"><div class="sechead"><b>${esc(n.title)}</b><small class="note" style="margin:0">${D(n.created)}</small></div><p>${esc(n.body)}</p>${n.key==="application_accepted_pay"?`<p class="note" style="margin:0 0 8px">First come, first served. Payments are not live yet: the button shows what's coming.</p>`:""}<div class="btns">${act}<button class="pill pill-ghost sm" data-ch="${n.id}">Email / SMS / WhatsApp versions</button></div></div>`}).join("")||"<div class='card box'><p class='note' style='margin:0'>No notifications yet. When a landlord accepts your application you'll see it here.</p></div>"}</div></div>`;
 const mar=$("#mar");if(mar)mar.onclick=()=>{DB.markAllRead();inbox();route2()};
 app.querySelectorAll(".notif").forEach(c=>c.addEventListener("click",()=>{DB.markRead(c.dataset.n);c.classList.remove("unread");route2()}));
 app.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>{const n=ns.find(x=>x.id===b.dataset.ch);const a=DB.applications().find(x=>x.id===n.appId)||{name:u.name,phone:u.phone};msgPreviewSheet(n,{...a,tenantView:true})});
 app.querySelectorAll("[data-pay]").forEach(b=>b.onclick=()=>{const n=ns.find(x=>x.id===b.dataset.pay),d=n.data;
  sheet(`<div class="soon"><h3>Secure ${esc(d.listing_title)}</h3><p class="note">Move-in cost ${esc(d.move_in_total)} (${esc(d.upfront)} month(s) rent + deposit).</p><p class="note">We'll send payment details after you submit. For now, confirm with the landlord directly. REZ never asks you to pay a stranger: only pay once you have seen the property and the landlord's details match.</p></div>
  <div class="paygrid">${CFG.PAY_METHODS.map(m=>`<button class="paybtn" disabled style="--pc:${m.color};opacity:.55"><i>${m.icon}</i>${esc(m.name)}</button>`).join("")}</div>
  <a class="pill pill-green" target="_blank" rel="noopener" href="${REZ_TPL.waLink(d.landlord_phone,`Hi ${d.landlord_name}, I'd like to secure ${d.listing_title}.`)}">Confirm with the landlord on WhatsApp</a><button class="pill pill-ghost" id="cx">Close</button>`);$("#cx").onclick=closeSheet})}
const route2=()=>{const u=DB.user(),n=u?DB.unread():0,bn=$("#bellN"),bl=$("#bell");if(bl)bl.style.display=u?"":"none";if(bn){bn.textContent=n||"";bn.style.display=n?"":"none"}};

// ---------- Field agents (existing estate agents inspecting for REZ) ----------
const AVAIL=["Weekday mornings","Weekday afternoons","Evenings","Saturdays","Sundays"];
// ----- v5: REZ inspector application helpers -----
const LIC=[["none","None"],["estate_agent","Estate agent"],["valuer","Valuer"],["other","Other"]],LICL=Object.fromEntries(LIC);
const DOCKINDS=[["qualification","Qualification"],["licence","Licence"],["cv","CV"],["reference","Reference letter"],["id_document","ID document"],["other","Other"]],DOCKL=Object.fromEntries(DOCKINDS);
const fsize=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";
// Only the file name is saved on this device for now. At launch the file goes to the private bucket at this path.
const docMeta=(f,kind,folder)=>({id:"d"+Math.random().toString(36).slice(2,9),name:f.name,type:f.type||"application/octet-stream",size:f.size,kind,uploadedAt:DB.now(),path:`${folder}/${f.name.replace(/[^\w.\-]+/g,"_")}`});
const docList=(docs,rm)=>docs&&docs.length?`<div class="doclist">${docs.map(d=>`<div class="doc" data-doc="${d.id}"><span><b>${esc(d.name)}</b><small>${esc(DOCKL[d.kind]||d.kind||"Document")} · ${fsize(d.size||0)}${rm?"":` · ${D(d.uploadedAt)}`}</small></span>${rm?`<button type="button" class="x" data-rmdoc="${d.id}" aria-label="Remove ${esc(d.name)}">✕</button>`:""}</div>`).join("")}</div>`:"";
const CERTSTL={valid:"Valid",expired:"Expired",revoked:"Revoked",suspended:"Suspended",none:"None"};
let AGTAB="feed",AGUSER=null;
const tkind=t=>t.kind==="renewal"?"Annual re-verification":"New verification";
function agentView(){const u=DB.user();
 const root=$("#rolepanel");
 if(!u){location.hash="#/account";return}
 if(isStaff(u)){location.hash="#/admin";return}
 if(!root){location.hash="#/account?role=agent";return}
 if(!accountRoleHeld(u,"agent"))return;
 if(AGUSER!==u.id){AGUSER=u.id;if(AGTAB!=="profile")AGTAB="feed"}
 if(!u.agent||AGTAB==="profile")return agentProfile(u);
 const me=u.agent,ok=DB.canInspect(u),cert=DB.certFor(u.id),cst=DB.certStatus(cert),ts=DB.tasks(),L=id=>DB.listing(id);
 const feed=ts.filter(t=>t.status==="open"||(t.status==="offered"&&t.agentId===u.id)).map(t=>({t,l:L(t.listingId),d:DB.km(me,L(t.listingId))})).filter(x=>x.l).sort((a,b)=>(b.t.status==="offered")-(a.t.status==="offered")||a.d-b.d);
 const mine=ts.filter(t=>t.agentId===u.id&&!["open","offered"].includes(t.status)).map(t=>({t,l:L(t.listingId),d:DB.km(me,L(t.listingId))})).filter(x=>x.l).sort((a,b)=>(b.t.acceptedAt||0)-(a.t.acceptedAt||0));
 const cm=DB.commissions(u.id),pend=cm.filter(c=>c.status==="pending").reduce((a,c)=>a+c.amount,0),paid=cm.filter(c=>c.status==="paid").reduce((a,c)=>a+c.amount,0);
 const tcard=({t,l,d},extra)=>`<div class="ml task" data-t="${t.id}"><img src="${esc(l.photos?.[0]||"img/p1.jpg")}"><div class="mlb"><div class="sechead"><b>${esc(l.title)}</b><span class="dist">${d<9999?d.toFixed(1)+" km":"?"}</span></div>
  <small class="note">${esc(l.address)}, ${esc(l.city)} · ${tkind(t)} · posted ${D(t.created)}${(me.areas||[]).includes(l.city)?' · <b style="color:var(--g)">in your area</b>':""}</small>
  <div class="mstats"><span>${(x=>`Points <b>${x.points}</b> <small class="note">${x.band} property${x.travelPoints?` + ${x.travelPoints} for travel`:", walking distance"}</small>`)(DB.agentPay(me,l))}</span>${t.visitDate?`<span>Visit <b>${esc(D(t.visitDate))}</b></span>`:""}<span>Status <b>${esc({open:"Open",offered:"Offered to you",accepted:"Accepted · visit and report",submitted:"Report submitted · awaiting REZ review",approved:"Approved",handled_by_staff:"Handled by REZ staff"}[t.status]||t.status)}</b></span></div>
  ${t.staffNote&&t.status==="accepted"?`<p class="note" style="margin:6px 0;color:#b45309">REZ sent this back: ${esc(t.staffNote)}</p>`:""}<div class="btns">${extra}<a class="pill pill-ghost sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}">Directions</a></div></div></div>`;
 let body="";
 const gate=ok?"":`<div class="gate" id="gate"><b>Only approved REZ inspectors can take tasks.</b> ${me.status==="rejected"?`REZ couldn't approve your application yet${me.reviewNote?`: <i>${esc(me.reviewNote)}</i>`:""}. <a href="#" id="resub" style="color:var(--g);font-weight:700">Update and resubmit</a>`:me.status==="suspended"?"Your inspector account is suspended. Contact REZ on WhatsApp.":me.status==="approved"?`Your certificate is ${esc(cst)}. Ask REZ to issue a new one.`:"Your application is waiting for REZ review. You can see nearby tasks, and accepting unlocks once REZ approves you and issues your certificate."}</div>`;
 if(AGTAB==="feed")body=gate+`<p class="note">Properties waiting for inspection, nearest first (from ${me.locSource==="device"?"your current location":esc(me.baseCity)+" centre"}). Accept one, visit, and submit your report.</p>`+(feed.map(x=>tcard(x,ok?`<button class="pill pill-green sm" data-acc="${x.t.id}">Accept task</button>${x.t.status==="offered"?`<button class="pill pill-ghost sm" data-decl="${x.t.id}">Decline</button>`:""}`:`<span class="note">Accepting unlocks once REZ approves your application.</span>`)).join("")||"<p class='note'>No open inspections right now. New ones appear here as landlords pay for verification.</p>");
 if(AGTAB==="mine")body=mine.map(x=>tcard(x,x.t.status==="accepted"?`<button class="pill pill-green sm" data-rep="${x.t.id}">Submit inspection report</button>`:"")).join("")||"<p class='note'>No tasks yet. Accept one from Tasks near me.</p>";
 if(AGTAB==="earn"){const P=DB.pointsCfg(),tot=DB.pointsTotal(u.id),pts=DB.points(u.id);body=`<div class="kpis"><div class="card"><small>Your points</small><b>${tot}</b><em>worth about ${K(tot*P.kwachaPerPoint)}</em></div><div class="card"><small>One point</small><b>${K(P.kwachaPerPoint)}</b><em>set by REZ</em></div></div>
  <p class="note" style="margin:0 0 10px">You earn points for each inspection REZ approves (small property ${P.inspection.small}, medium ${P.inspection.medium}, large ${P.inspection.large}, plus ${P.perKm} for every km beyond ${P.freeKm} km from where you live, up to ${P.maxTravel}), ${P.referral} for each referred listing that passes inspection, and for targets REZ confirms. REZ pays out your points with your pay.</p>
  <div class="list">${pts.map(x=>`<div class="it"><div><b>${esc(x.reason)}</b><br><small class="note">${D(x.at)}</small></div><span class="st">+${x.pts}</span></div>`).join("")||"<p class='note'>No points yet. Approved inspections, referrals and targets add points here.</p>"}</div>`}
 if(AGTAB==="targets"){const ts=DB.targets(u.id);body=`<p class="note">Targets REZ sets for you. Mark one done when you've met it and REZ confirms it.</p>`+(ts.map(t=>{const pr=Math.min(t.goal,DB.targetProgress(t,u.id)),st=(t.done||{})[u.id],pct=Math.round(100*pr/t.goal);
  return`<div class="ml"><div class="mlb"><div class="sechead"><b>${esc(t.title)}</b><span class="st ${st&&st.status==="confirmed"?"":"warn"}">${st?st.status==="confirmed"?"Done":"Waiting for REZ":"Open"}</span></div><small class="note">${esc(TGKIND[t.kind]||"Task")}${t.due?` · due ${D(t.due)}`:""}${t.points?` · ${t.points} points`:""}</small>
  ${t.kind!=="custom"?`<div class="bar"><i style="width:${pct}%"></i></div><small class="note">${pr} of ${t.goal}</small>`:""}
  ${!st&&(t.kind==="custom"||pr>=t.goal)?`<div class="btns"><button class="pill pill-green sm" data-tdone="${t.id}">Mark as done</button></div>`:""}</div></div>`}).join("")||"<p class='note'>No targets yet. REZ will set them here.</p>")}
 if(AGTAB==="refs"){const rs=DB.referrals(u.id);body=`<p class="note">Give a new code to each landlord you bring to REZ, or let them scan its QR code. When their listing passes inspection, you get ${DB.pointsCfg().referral} points. Each code works for one listing.</p>
  <form class="f inl" id="nref"><input name="note" placeholder="Who is it for? (optional)"><button class="pill pill-green sm">New referral code</button></form>
  <div class="list">${rs.map(r=>`<div class="it"><div><b class="refcode">${esc(r.code)}</b>${r.note?` · ${esc(r.note)}`:""}<br><small class="note">${r.credited?`Points added ${D(r.credited)}`:r.listingId?`Used on ${esc((DB.listing(r.listingId)||{}).title||"a listing")} · points come after inspection`:`Not used yet · made ${D(r.created)}`}</small></div>${r.listingId?"":`<button class="pill pill-ghost sm" data-qr="${esc(r.code)}">Show QR</button>`}</div>`).join("")||"<p class='note'>No codes yet.</p>"}</div>`}
 root.innerHTML=`<div class="role-panel">
 <div class="card box profile"><div class="av">${esc(initials(u.name))}</div><div style="flex:1"><h3 style="margin:0">${esc(u.name)}</h3><p class="note" style="margin:2px 0">${esc(u.phone||"no phone")} · ${esc((me.areas||[]).join(", ")||me.baseCity)}${me.areaText?` · ${esc(me.areaText)}`:""}</p><p style="margin:4px 0 0">${ok?'<span class="st">✓ REZ Certified Inspector</span>':me.status==="suspended"?'<span class="st bad">Suspended</span>':me.status==="rejected"?'<span class="st bad">Changes needed</span>':me.status==="approved"?`<span class="st bad">Certificate ${esc(cst)}</span>`:'<span class="st warn">Waiting for REZ approval</span>'} <small class="note">Agreement ${esc(me.agreementVersion||"")} ticked ${D(me.agreementAt)}</small></p>
 ${cert&&cst!=="none"?`<p class="note" style="margin:4px 0 0">Inspector ID <b>${esc(cert.no)}</b> · ${esc(CERTSTL[cst])} until ${D(cert.expires)}</p>`:""}</div>
 <div class="btns"><a class="pill pill-green sm" href="#/agent-card">My REZ ID card</a>${cert?`<a class="acct-public" id="mycert" href="#/cert/${cert.id}">My certificate</a>`:""}<button class="pill pill-ghost sm" id="loc">Use my location</button><button class="pill pill-ghost sm" id="edit">${me.status==="rejected"?"Update application":"Edit profile"}</button></div></div>
 <div class="tabs">${[["feed","Tasks near me",feed.length],["mine","My tasks",mine.filter(x=>x.t.status==="accepted").length],["targets","Targets",DB.targets(u.id).filter(t=>!(t.done||{})[u.id]).length],["refs","Referral codes",""],["earn","Points",""]].map(t=>`<button class="${AGTAB===t[0]?"on":""}" data-t="${t[0]}">${t[1]}${t[2]?` <i>${t[2]}</i>`:""}</button>`).join("")}</div>
 <div class="card box"><div class="mylist">${body}</div></div></div>`;
 root.querySelector(".tabs").onclick=e=>{const b=e.target.closest("button");if(b){AGTAB=b.dataset.t;agentView()}};
 $("#edit").onclick=()=>{AGTAB="profile";agentView()};const rs=$("#resub");if(rs)rs.onclick=e=>{e.preventDefault();AGTAB="profile";agentView()};
 $("#loc").onclick=()=>{if(!navigator.geolocation)return toast("Location not available on this device");navigator.geolocation.getCurrentPosition(p=>{DB.setAgentLocation(+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5));toast("Sorted by distance from you");agentView()},()=>toast("Location permission denied: using your base town"),{timeout:8000})};
 app.querySelectorAll("[data-acc]").forEach(b=>b.onclick=()=>{const t=DB.task(b.dataset.acc),l=L(t.listingId);
  sheet(`<h3>Accept inspection</h3><p class="note" style="margin:0"><b>${esc(l.title)}</b><br>${esc(l.address)}, ${esc(l.city)}</p><form class="f" id="acf"><span class="lbl">When will you visit?</span><input type="date" name="d" required min="${new Date(DB.now()).toISOString().slice(0,10)}"><p class="note" style="margin:0">REZ tells the landlord your visit date. You earn ${DB.agentPay(DB.user().agent,l).points} points once REZ approves your report (${esc(DB.agentPay(DB.user().agent,l).band)} property, ${DB.agentPay(DB.user().agent,l).km.toFixed(1)} km from you).</p><p class="note" id="acerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Accept task</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
  $("#cx").onclick=closeSheet;$("#acf").onsubmit=e=>{e.preventDefault();try{DB.acceptTask(t.id,new FormData(e.target).get("d"));closeSheet();toast("Task accepted");AGTAB="mine";agentView()}catch(x){$("#acerr").textContent=x.message}}});
 app.querySelectorAll("[data-decl]").forEach(b=>b.onclick=()=>{DB.declineTask(b.dataset.decl);toast("Declined");agentView()});
 app.querySelectorAll("[data-rep]").forEach(b=>b.onclick=()=>reportSheet(DB.task(b.dataset.rep)));
 app.querySelectorAll("[data-tdone]").forEach(b=>b.onclick=()=>{DB.markTargetDone(b.dataset.tdone);toast("Sent to REZ to confirm");agentView()});
 const nr=$("#nref");if(nr)nr.onsubmit=e=>{e.preventDefault();try{const r=DB.newReferral(new FormData(nr).get("note"));agentView();qrSheet(r.code)}catch(x){toast(x.message)}};
 app.querySelectorAll("[data-qr]").forEach(b=>b.onclick=()=>qrSheet(b.dataset.qr));
}

/** Public page explaining how REZ agents work — no commission amounts. */
function agentInfoPage(){const P=DB.pointsCfg(),I=P.inspection,KP=CFG.KWACHA_PER_POINT||P.kwachaPerPoint||10,u=DB.user();
 const cta=u&&(u.roles||[]).includes("agent")?`<a class="pill pill-green" href="#/account?role=agent">Open agent tools</a>`:`<a class="pill pill-green" href="#/account${u?"?apply=agent":""}">${u?"Apply to be an agent":"Create an account to apply"}</a>`;
 app.innerHTML=`<div class="fade agentpage">
 <section class="aghero"><div><h1>Earn by inspecting homes near you</h1>
  <p class="lead">REZ agents visit listed properties, check them against the listing and send photos and a short report. Every approved inspection earns you points, paid out in kwacha.</p>
  <div class="btns">${cta}<button type="button" class="pill pill-ghost" id="tojoin">How to join</button></div></div>
  <dl class="agfacts"><div><dt>Kit fee</dt><dd>${K(CFG.AGENT_KIT_FEE)}<small>once, after approval</small></dd></div><div><dt>Per inspection</dt><dd>${I.small}–${I.large} pts<small>plus travel</small></dd></div><div><dt>1 point</dt><dd>${K(KP)}<small>paid in kwacha</small></dd></div></dl></section>
 <section class="agsec"><h2>What you get</h2>
  <ul class="agkit"><li><b>REZ agent ID and card</b><span>Your own ID number and a card you carry on every visit.</span></li>
  <li><b>Reflector vest, t-shirt and cap</b><span>So landlords and tenants can see you're from REZ.</span></li>
  <li><b>Inspector handbook</b><span>What to check, which photos to take and how to write the report.</span></li>
  <li><b>Tasks near you</b><span>Properties waiting for inspection show nearest first, with the points before you accept.</span></li></ul></section>
 <section class="agsec"><h2>How you're paid</h2>
  <p class="note" style="margin:0 0 12px;max-width:62ch">Points depend on the size of the property and how far it is from your base. The first ${P.freeKm} km are free of travel points; after that you earn ${P.perKm} point per km, up to ${P.maxTravel}.</p>
  <table class="agtable"><thead><tr><th scope="col">Property</th><th scope="col">Examples</th><th scope="col">Points</th><th scope="col">About</th></tr></thead><tbody>
  <tr><th scope="row">Small</th><td>Room, flat, shop</td><td>${I.small}</td><td>${K(I.small*KP)}</td></tr>
  <tr><th scope="row">Medium</th><td>House, apartment, boarding house</td><td>${I.medium}</td><td>${K(I.medium*KP)}</td></tr>
  <tr><th scope="row">Large</th><td>Farm, big plot</td><td>${I.large}</td><td>${K(I.large*KP)}</td></tr></tbody></table>
  <p class="note" style="margin:10px 0 0">A referral code that brings in a new landlord adds ${P.referral} points once their property passes inspection.</p></section>
 <section class="agsec"><h2>How an inspection works</h2>
  <ol class="agsteps"><li><b>A landlord pays for verification</b><span>The property joins the list of tasks.</span></li>
  <li><b>You accept a task near you</b><span>Nearest first, with the points shown.</span></li>
  <li><b>You visit in your REZ vest and ID</b><span>Check the rooms, water, power, locks and roof against the listing.</span></li>
  <li><b>You upload photos and your report</b><span>From your phone, on the spot.</span></li>
  <li><b>REZ approves it</b><span>The listing gets its Verified badge and your points are added.</span></li></ol></section>
 <section class="agsec" id="agjoin"><h2>How to join</h2>
  <ol class="agsteps"><li><b>Create an account and confirm your email</b><span>Everyone starts as a tenant.</span></li>
  <li><b>Add your details</b><span>Name, two phone numbers, referees and your NRC or passport.</span></li>
  <li><b>Tap Become an agent on your account</b><span>REZ checks your ID and approves or declines.</span></li>
  <li><b>Pay the ${K(CFG.AGENT_KIT_FEE)} kit fee</b><span>Your ID card, vest and gear are then made, and you can take tasks.</span></li></ol>
  <div class="btns" style="margin-top:14px">${cta}</div></section></div>`;
 $("#tojoin").onclick=()=>$("#agjoin").scrollIntoView({behavior:"smooth",block:"start"});
}
const CHECKS=[["photosMatch","Photos match the property"],["claimsTrue","Rent, deposit, upfront and yard claims are true"],["addressCorrect","Address and map pin are correct"],["amenitiesPresent","Listed amenities are present"],["habitable","Safe and habitable (water, power, locks, roof)"]];
function agentProfile(u){const root=$("#rolepanel");if(!root){location.hash="#/account?role=agent";return}
 const a=u.agent||{},first=!a.agreementAt,rej=a.status==="rejected";let city=a.baseCity||"Lusaka",areas=[...(a.areas||[])],av=[...(a.availability||[])],lic=a.licenceType||"none",docs=[...(a.docs||[])];
 root.innerHTML=`<div class="role-panel"><div class="card box"><div class="sechead"><h2 style="font-size:24px">${first?"Apply to be a REZ inspector":rej?"Update your inspector application":"Edit inspector profile"}</h2></div>
 <p class="note">Real estate agents don't lose out on REZ: you inspect and verify properties for us, on your own time, and earn a commission for each approved report. REZ reviews every application before you can take tasks.</p>
 ${rej?`<div class="gate"><b>REZ couldn't approve your application yet.</b> ${a.reviewNote?`Reason: <i>${esc(a.reviewNote)}</i>`:""} Fix it below and resubmit.</div>`:""}
 <form class="f" id="agf"><input name="name" required placeholder="Full name" value="${esc(u.name)}"><input name="phone" required placeholder="Phone / WhatsApp (e.g. 097...)" value="${esc(u.phone||"")}">
 <input name="email" type="email" required placeholder="Email" value="${esc(a.email||u.email||"")}">
 <input name="nrc" placeholder="NRC / ID number" value="${esc(a.nrc||"")}"><small class="note" style="margin:-4px 0 0">We verify your ID in person. Documents stay private and are not stored in this app.</small>
 <span class="lbl">Town (base, for distance)</span><div class="fl" id="agc">${CITIES.map(c=>`<button type="button" class="chip t${c===city?" on":""}" data-c="${c}">${c}</button>`).join("")}</div>
 <span class="lbl">Areas you cover</span><div class="fl" id="aga">${CITIES.map(c=>`<button type="button" class="chip t${areas.includes(c)?" on":""}" data-c="${c}">${c}</button>`).join("")}</div>
 <input name="areaText" placeholder="Neighbourhoods (optional), e.g. Northrise, Kansenshi, Itawa" value="${esc(a.areaText||"")}">
 <span class="lbl">Availability</span><div class="fl" id="agv">${AVAIL.map(x=>`<button type="button" class="chip t${av.includes(x)?" on":""}" data-c="${x}">${x}</button>`).join("")}</div>
 <span class="lbl">Property experience</span><label class="mini-l">Years in property work (0 is fine)<input name="experienceYears" type="number" min="0" max="70" required value="${esc(a.experienceYears??"")}"></label>
 <textarea name="experience" rows="2" placeholder="What have you done? e.g. letting rooms in Kitwe since 2021, caretaker for 3 landlords (optional)">${esc(a.experience||"")}</textarea>
 <span class="lbl">Estate agent or valuer licence (optional)</span>${segH("lic",LIC,lic)}<input name="licenceNo" id="licno" placeholder="Licence / registration number (optional)" value="${esc(a.licenceNo||"")}" style="${lic==="none"?"display:none":""}">
 <small class="note" style="margin:-4px 0 0">You don't need a licence to inspect for REZ. If you have one, we record it and confirm it in person. The REZ certificate is not a licence.</small>
 <span class="lbl">Qualification documents (at least 1)</span><div class="row"><select id="qkind" aria-label="Document type">${DOCKINDS.map(([k,t])=>`<option value="${k}">${t}</option>`).join("")}</select><input type="file" id="qdocs" multiple accept=".pdf,.doc,.docx,image/*"></div>
 <div id="qlist">${docList(docs,true)}</div><small class="note" style="margin:-4px 0 0">Certificates, CV, licence or a reference letter. Only the file name is saved on this device for now — the file isn't uploaded yet.</small>
 <label class="ck agree"><input type="checkbox" name="agreement" ${a.agreementAt?"checked disabled":""}><span>I have read and agree to the <a href="#" id="agrd" style="color:var(--g);font-weight:700">REZ Field Agent Agreement</a> (${esc(CFG.AGENT_AGREEMENT_VERSION)}). The real agreement comes after a lawyer reviews it.</span></label>
 <p class="note" id="agerr" style="color:#c33;margin:0"></p><button class="pill pill-green">${first?"Submit application":rej?"Resubmit application":"Save profile"}</button>${first?"":`<button type="button" class="pill pill-ghost" id="cx">Back to tasks</button>`}</form></div></div>`;
 const multi=(id,arr)=>$(id).onclick=e=>{const b=e.target.closest(".chip");if(!b)return;const v=b.dataset.c,i=arr.indexOf(v);i<0?arr.push(v):arr.splice(i,1);b.classList.toggle("on")};
 $("#agc").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;$("#agc").querySelectorAll(".chip").forEach(x=>x.classList.remove("on"));b.classList.add("on");city=b.dataset.c;if(!areas.includes(city)){areas.push(city);$(`#aga [data-c="${city}"]`).classList.add("on")}};
 multi("#aga",areas);multi("#agv",av);segBind("lic",v=>{lic=v;$("#licno").style.display=v==="none"?"none":""});
 const paintDocs=()=>{$("#qlist").innerHTML=docList(docs,true);$("#qlist").querySelectorAll("[data-rmdoc]").forEach(b=>b.onclick=()=>{docs=docs.filter(d=>d.id!==b.dataset.rmdoc);paintDocs()})};paintDocs();
 $("#qdocs").onchange=e=>{for(const f of [...e.target.files].slice(0,8)){if(f.size>10485760){$("#agerr").textContent=`${f.name} is over 10 MB.`;continue}docs.push(docMeta(f,$("#qkind").value,`rez-inspector-docs/${u.id}`))}e.target.value="";if(docs.length&&/document/.test($("#agerr").textContent))$("#agerr").textContent="";paintDocs()};
 $("#agrd").onclick=e=>{e.preventDefault();sheet(`<h3>REZ Field Agent Agreement</h3><p class="note" style="margin-top:0">Version ${esc(CFG.AGENT_AGREEMENT_VERSION)}. Covers independent-contractor status, commission per approved inspection, honest reporting (no fake or copied photos), conflicts of interest (don't inspect your own listings), data protection for landlord and tenant details, what the REZ inspector certificate does and doesn't allow, and whether Estate Agents Act or Valuation Surveyors Act registration applies. We confirm the signed copy with you when you're approved.</p><button class="pill pill-ghost" id="cx2">Close</button>`);$("#cx2").onclick=closeSheet};
 const cx=$("#cx");if(cx)cx.onclick=()=>{AGTAB="feed";agentView()};
 $("#agf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!areas.length)return $("#agerr").textContent="Pick at least one area you cover.";
  try{DB.saveAgentProfile({...d,agreement:!!d.agreement,baseCity:city,areas,availability:av,licenceType:lic,licenceNo:lic==="none"?"":d.licenceNo,docs});toast(first?"Application sent. REZ will review it.":rej?"Resubmitted. REZ will review it again.":"Profile saved");AGTAB="feed";agentView();route2()}catch(x){$("#agerr").textContent=x.message}};
}
function reportSheet(t){const l=DB.listing(t.listingId),u=DB.user();let rec="pass",photos=[],pmeta=[],docs=[];const folder=`evidence/REZ/inspections/${t.id}`;
 sheet(`<h3>Inspection report</h3><p class="note" style="margin:0"><b>${esc(l.title)}</b> · ${esc(l.address)}, ${esc(l.city)}<br>Listing says: rent ${K(l.rent)}, deposit ${K(l.deposit)}, ${l.upfront} month(s) upfront, yard ${esc(l.yard||"—")}, amenities ${esc((l.amenities||[]).join(", ")||"none")}</p>
 <form class="f" id="rpf"><span class="lbl">Checklist</span>${CHECKS.map(([k,t])=>`<label class="ck"><input type="checkbox" name="${k}">${t}</label>`).join("")}
 <span class="lbl">Your recommendation</span><div class="seg" id="rrec"><button type="button" class="on" data-r="pass">✓ Verify it</button><button type="button" data-r="fail">✕ Doesn't match</button></div>
 <span class="lbl">Date visited</span><input type="date" name="visitedAt" required value="${esc(t.visitDate||"")}"><textarea name="notes" rows="3" required placeholder="Notes: what matched, what didn't, who you met"></textarea>
 <span class="lbl">Evidence photos from your visit (at least 1)</span><input type="file" id="rph" accept="image/*" multiple><div class="thumbs" id="rth"></div>
 <span class="lbl">Evidence documents (optional)</span><input type="file" id="rdocs" accept=".pdf,.doc,.docx,image/*" multiple><div id="rdl"></div><small class="note" style="margin:-4px 0 0">e.g. the lease, a caretaker letter or a utility bill the landlord showed you. Only the file name is saved on this device for now.</small>
 <p class="note" style="margin:0">Submitting as ${esc(u.name)} · inspector ID <b>${esc(DB.certFor(u.id)?.no||"none")}</b></p>
 <p class="note" id="rperr" style="color:#c33;margin:0"></p><button class="pill pill-green">Submit report</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 $("#rrec").onclick=e=>{const b=e.target.closest("button");if(!b)return;$("#rrec").querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");rec=b.dataset.r};
 $("#rph").onchange=async e=>{for(const f of [...e.target.files].slice(0,4)){photos.push(await compress(f));pmeta.push(docMeta(f,"photo",folder))}$("#rth").innerHTML=photos.map(p=>`<img src="${p}">`).join("")};
 const pd=()=>{$("#rdl").innerHTML=docList(docs,true);$("#rdl").querySelectorAll("[data-rmdoc]").forEach(b=>b.onclick=()=>{docs=docs.filter(d=>d.id!==b.dataset.rmdoc);pd()})};
 $("#rdocs").onchange=e=>{for(const f of [...e.target.files].slice(0,6))docs.push(docMeta(f,"other",folder));e.target.value="";pd()};
 $("#cx").onclick=closeSheet;
 $("#rpf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!photos.length)return $("#rperr").textContent="Add at least one photo from your visit.";
  const checks=Object.fromEntries(CHECKS.map(([k])=>[k,!!d[k]]));if(rec==="pass"&&!Object.values(checks).every(Boolean))return $("#rperr").textContent="To recommend verifying, every checklist item must be ticked. Otherwise choose “Doesn't match”.";
  try{DB.submitReport(t.id,{checks,recommendation:rec,visitedAt:d.visitedAt,notes:d.notes,photos,photoFiles:pmeta,docs});closeSheet();toast("Report submitted to REZ");agentView()}catch(x){$("#rperr").textContent=x.message}}}
function reviewSheet(t){const l=DB.listing(t.listingId),a=DB.userById(t.agentId),r=t.report,u=DB.user();
 sheet(`<h3>Review report: ${esc(l.title)}</h3><p class="note" style="margin:0">By ${esc(a.name)} (field agent) · visited ${esc(D(r.visitedAt))} · recommends <b>${r.recommendation==="pass"?"✓ Verify":"✕ Reject"}</b></p>
 <div class="list">${CHECKS.map(([k,tx])=>`<div class="it"><span>${tx}</span><b style="color:${r.checks[k]?"var(--g)":"#c33"}">${r.checks[k]?"✓ Yes":"✕ No"}</b></div>`).join("")}</div>
 <p class="amsg">${esc(r.notes)}</p><div class="thumbs">${(r.photos||[]).map(p=>`<img src="${p}">`).join("")}</div>${r.docs&&r.docs.length?`<span class="lbl">Evidence documents</span>${docList(r.docs)}`:""}
 <p class="note" style="margin:0">Inspector certificate: <b>${esc(r.certNo||"none (v4 report)")}</b>${r.certNo?` · ${esc(CERTSTL[DB.certStatus(DB.certificate(r.certNo))])}`:""}</p>
 <form class="f" id="rvf"><input name="note" placeholder="Note (required if sending back)"><p class="note" style="margin:0">Approving ${r.recommendation==="pass"?"sets the property to <b>Verified</b> for 12 months":"marks the property <b>Rejected</b>"} and adds ${K(t.commission)} to ${esc(a.name)}'s pending earnings.</p><p class="note" id="rverr" style="color:#c33;margin:0"></p>
 <button class="pill pill-green" data-d="approve">Approve report</button><button class="pill pill-ghost" data-d="return">Send back to agent</button><button type="button" class="pill pill-ghost" id="cx">Cancel</button></form>`);
 let dec="approve";$("#rvf").querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>dec=b.dataset.d);$("#cx").onclick=closeSheet;
 $("#rvf").onsubmit=e=>{e.preventDefault();const note=new FormData(e.target).get("note");if(dec==="return"&&!note)return $("#rverr").textContent="Say what the agent should fix.";
  try{DB.reviewReport(t.id,dec,{by:u.name,note});closeSheet();toast(dec==="approve"?(r.recommendation==="pass"?"Approved · property Verified":"Approved · property rejected"):"Sent back to agent");admin()}catch(x){$("#rverr").textContent=x.message}}}

// ---------- v5: REZ Certified Inspector certificate (HTML print view) ----------
const LOGO_SVG=`<svg class="cert-logo" viewBox="0 0 120 80" width="120" height="80" role="img" aria-label="REZ"><path d="M8 36 L60 6 L112 36" fill="none" stroke="#F2B705" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="84" y="10" width="9" height="16" rx="2" fill="#F2B705"/><text x="60" y="74" text-anchor="middle" font-family="Inter,Arial,Helvetica,sans-serif" font-weight="900" font-size="38" letter-spacing="1" fill="#0B8A4A">REZ</text></svg>`;
const CERT_CSS=`.cert{background:#fff;border-radius:18px;box-shadow:0 10px 40px rgba(14,26,20,.12);padding:14px;max-width:900px;margin:0 auto 24px;font-family:Inter,Arial,Helvetica,sans-serif;color:#0E1A14;position:relative;overflow:hidden}
.cert-in{border:3px solid #0B8A4A;outline:2px solid #F2B705;outline-offset:-10px;border-radius:12px;padding:34px 36px 22px;text-align:center;position:relative}
.cert-top{display:flex;align-items:center;justify-content:center;gap:14px}.cert-logo{width:96px;height:64px}.cert-org{text-align:left;font-weight:800;font-size:15px;line-height:1.2}.cert-org small{display:block;font-weight:500;color:#6B7A72;font-size:12px}
.cert-kicker{margin:18px 0 0;letter-spacing:.32em;text-transform:uppercase;font-size:12px;font-weight:800;color:#b38600}
.cert-title{margin:4px 0 0;font-size:40px;line-height:1.1;font-weight:900;color:#0B8A4A;letter-spacing:-1px}
.cert-lead{margin:18px 0 2px;color:#6B7A72;font-size:14px}.cert-name{margin:0;font-size:32px;font-weight:800;border-bottom:2px solid #F2B705;display:inline-block;padding:0 18px 4px}
.cert-body{max-width:620px;margin:14px auto 0;font-size:15px;line-height:1.55}
.cert-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:20px 0 0;text-align:left}.cert-grid div{background:#F6F8F7;border-radius:10px;padding:10px 12px}.cert-grid small{display:block;font-size:11px;color:#6B7A72;text-transform:uppercase;letter-spacing:.06em}.cert-grid b{font-size:15px}
.cert-grid .s-valid{color:#0B8A4A}.cert-grid .s-bad{color:#b42318}
.cert-sign{display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px;text-align:left}.sigline{display:block;width:220px;border-bottom:1.5px solid #0E1A14;height:30px}.cert-sign small{color:#6B7A72;font-size:12px}
.seal{width:74px;height:74px;border-radius:50%;background:#0B8A4A;color:#fff;border:4px solid #F2B705;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:26px;font-weight:900;line-height:1}.seal small{font-size:11px;letter-spacing:.1em;color:#F2B705;font-weight:800}
.cert-note{margin:18px 0 0;font-size:11.5px;color:#4a5a52;line-height:1.45}.cert-draft{margin:6px 0 0;font-size:10.5px;color:#8a6400}
.cert-void{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:84px;font-weight:900;color:rgba(180,35,24,.18);transform:rotate(-18deg);pointer-events:none;letter-spacing:.08em}
@media(max-width:640px){.cert-in{padding:24px 14px 16px}.cert-title{font-size:28px}.cert-name{font-size:24px}.cert-grid{grid-template-columns:1fr 1fr}.cert-logo{width:72px;height:48px}.cert-void{font-size:52px}}
@media print{@page{size:A4 landscape;margin:10mm}.cert{box-shadow:none;margin:0;max-width:none}}`;
function certHTML(c,st){const ok=st==="valid",url=location.origin+location.pathname+"#/cert/"+c.id;
 return`<div class="cert" id="cert"><div class="cert-in">${ok?"":`<div class="cert-void">${esc(CERTSTL[st]||st).toUpperCase()}</div>`}
 <div class="cert-top">${LOGO_SVG}<div class="cert-org">Real Estate Zambia (REZ)<small>REZ Homes · a Vidmar Holdings company</small></div></div>
 <p class="cert-kicker">Certificate</p><h1 class="cert-title">REZ Certified Inspector</h1>
 <p class="cert-lead">This certifies that</p><p class="cert-name">${esc(c.holder)}</p>
 <p class="cert-body">has been approved by Real Estate Zambia (REZ) to carry out <b>REZ listing inspections</b>: visiting properties advertised on REZ Homes and checking that the photos, rent, deposit and other details match the listing.</p>
 <div class="cert-grid"><div><small>Inspector ID</small><b class="cert-no">${esc(c.no)}</b></div><div><small>Issued</small><b class="cert-iss">${D(c.issued)}</b></div><div><small>Expires</small><b class="cert-exp">${D(c.expires)}</b></div><div><small>Status</small><b class="${ok?"s-valid":"s-bad"}">${esc(CERTSTL[st]||st)}</b></div></div>
 <div class="cert-sign"><div><span class="sigline"></span><small>For REZ · issued by ${esc(c.issuedBy||"REZ staff")}</small></div><div class="seal">✓<small>REZ</small></div></div>
 <p class="cert-note">Not a professional licence. Valid only for REZ listing inspections on the REZ Homes platform. It does not authorise property valuation or estate agency work.</p>
 <p class="cert-draft">Wording ${esc(c.wording||"")} · Check this certificate: ${esc(url)}</p></div></div>`}
function certView(id){const c=DB.certificate(id);
 if(!c){app.innerHTML="<div class='card box' style='margin-top:20px'><h3>Certificate not found</h3><p class='note'>Check the inspector ID, or ask REZ staff if your certificate has been issued.</p></div>";return}
 const st=DB.certStatus(c);if(!$("#certcss")){const t=document.createElement("style");t.id="certcss";t.textContent=CERT_CSS;document.head.appendChild(t)}
 app.innerHTML=`<div class="fade certpage"><div class="btns noprint" style="margin:18px 0 12px"><button class="pill pill-green" id="prt">Print / Save as PDF</button><button class="pill pill-ghost" id="dlc">Download (HTML)</button><a class="pill pill-ghost" href="${isStaff(DB.user())?"#/admin":"#/agent"}">Back</a></div>${certHTML(c,st)}<p class="note noprint">Official wording is confirmed with each inspector when their certificate is issued.</p></div>`;
 $("#prt").onclick=()=>print();
 $("#dlc").onclick=()=>{const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>REZ Certified Inspector · ${esc(c.holder)} · ${esc(c.no)}</title><style>body{margin:0;padding:20px;background:#F6F8F7}${CERT_CSS}</style></head><body>${certHTML(c,st)}</body></html>`;
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));a.download=`REZ-Certified-Inspector-${c.no}.html`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}}


/** Hides the WhatsApp float while scrolling down so it does not cover listings or CTAs. */
function setupWhatsAppFloatBehaviour(){
  const button=document.getElementById("wafloat");
  if(!button||button.dataset.scrollBound)return;
  button.dataset.scrollBound="1";
  let lastY=window.scrollY, ticking=false;
  const update=()=>{
    const y=window.scrollY;
    const goingDown=y>lastY+8;
    const goingUp=y<lastY-8;
    if(y<24)button.classList.remove("scroll-hide");
    else if(goingDown)button.classList.add("scroll-hide");
    else if(goingUp)button.classList.remove("scroll-hide");
    lastY=y; ticking=false;
  };
  addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
}
setupWhatsAppFloatBehaviour();

// ---------- Router ----------
function route(keep){const back=keep==="back";if(back)keep=undefined;if(keep!==true)closeSheet();
 // v8.2: pages fade in only when you open a new page. Changes inside a page (a star, a filter, a tab, Save) update in place.
 if(keep!==true&&!back){document.body.classList.add("navanim");clearTimeout(route._t);route._t=setTimeout(()=>document.body.classList.remove("navanim"),700)}const {path,r,id}=hashParts();
 if(r==="landlord"){location.hash="#/account?role=landlord";return}
 if(r==="agent"){location.hash="#/account?role=agent";return}
 if(r==="search"){location.replace("#/");return}
 if(r==="agents"){location.hash="#/agent-info";return}
 clearMaps();const want=back?NAV.pos[navNo()]||0:0;if(keep!==true)scrollTo(0,0);({"":home,details:detailsView,demo:demoView,"agent-card":agentCardView,r:()=>referralView(decodeURIComponent(id)),profile:profileEdit,u:()=>publicProfileView(id),listings:listingsView,pricing:pricingView,contact:contactView,map:mapView,saved:savedView,account,admin,inbox,"agent-info":agentInfoPage,cert:()=>certView(id),l:()=>detail(id)}[r]||home)();
 document.querySelectorAll(".bnav a,.dnav a").forEach(a=>{const key=(a.getAttribute("href")||"").replace(/^#\/?/,"").split("?")[0].split("/")[0];a.classList.toggle("on",key===r)});
 const u=DB.user(),pb=$("#pbtn");const ho=$("#hdrOut");if(ho){ho.hidden=!u;ho.onclick=()=>{DB.signOut();toast("Logged out");location.hash="#/";route()}}
 if(pb){pb.innerHTML=u?(u.photo?`<img src="${esc(u.photo)}" alt="">`:esc((u.name||"?")[0].toUpperCase())):`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg>`;pb.href=!u?"#/account":isStaff(u)?"#/admin":"#/account"+(u.lastRole?`?role=${u.lastRole}`:"");pb.title=u?"My profile":"Sign in"}
 route2();
 if(back&&want)requestAnimationFrame(()=>scrollTo(0,want));
}
// ---------- v8: your details, password, boarding house register, QR codes, agent ID card, referral links, demo page ----------
/** Sign-up details REZ needs from everyone (more for landlords and agents). ID scans stay on this device; only file names are saved. */
function detailsView(){const u=DB.user();if(!u)return authView("in");if(!DB.isVerified(u))return verifyView();
 {const q0=hashParts().params,r0=q0.get("for")||((u.roles||[]).includes("landlord")?"landlord":(u.roles||[]).includes("agent")?"agent":"tenant"),nx=q0.get("next");history.replaceState(history.state,"","#/account");account();return detailsWizard(r0,null,()=>{if(nx)location.hash="#/"+nx;else rerender()})}
 const q=hashParts().params,forRole=q.get("for")||((u.roles||[]).includes("landlord")?"landlord":(u.roles||[]).includes("agent")?"agent":"tenant"),next=q.get("next")||"";
 const k=u.kyc||{},ph=k.phones||[],rf=k.referees||[],two=forRole==="landlord"||forRole==="agent";let photo=null,idType=k.idType||"nrc";
 app.innerHTML=`<div class="fade widepage" style="padding-top:16px"><h1 class="pagetitle">Your details</h1>
 <p class="note" style="margin:0 0 14px">REZ checks these before you rent a home${two?`, list as a landlord or work as an agent`:""}. Only REZ staff see your ID, phone numbers and referees.</p>
 <div class="split"><form class="f card box kycform" id="kyc">
  <h3>About you</h3>
  <div class="kycphoto">${avatar(u,88)}<label class="fl2"><span>Your photo (a clear photo of your face)</span><input type="file" id="kph" accept="image/*"></label></div>
  <label class="fl2"><span>Full names (as on your ID)</span><input name="fullName" required value="${esc(k.fullName||u.name||"")}" autocomplete="name"></label>
  <label class="fl2"><span>Email</span><input value="${esc(u.email)}" disabled><small class="note" style="margin:0">${u.emailVerified===false?"Not confirmed yet":"Confirmed"}</small></label>
  <h3>Where you live</h3>
  <label class="fl2"><span>Primary address</span><input name="address1" required value="${esc(k.address1||"")}" placeholder="House number, street, area, town"></label>
  <label class="fl2"><span>Secondary address (e.g. home village, parents' or work address)</span><input name="address2" required value="${esc(k.address2||"")}"></label>
  <h3>Phone numbers</h3>
  <div class="row3"><label class="fl2"><span>Personal number 1</span><input name="p1" type="tel" required value="${esc(ph[0]||u.phone||"")}" placeholder="097..."></label>
  <label class="fl2"><span>Personal number 2 ${two?"":"<i>optional</i>"}</span><input name="p2" type="tel" ${two?"required":""} value="${esc(ph[1]||"")}"></label>
  <label class="fl2"><span>WhatsApp number</span><input name="whatsapp" type="tel" required value="${esc(k.whatsapp||"")}"></label></div>
  <h3>Referees</h3><p class="note" style="margin:0">People who know you and can vouch for you. One is enough; two is better.</p>
  <div class="row3"><label class="fl2"><span>Referee 1 name</span><input name="r1n" required value="${esc((rf[0]||{}).name||"")}"></label><label class="fl2"><span>Referee 1 phone</span><input name="r1p" type="tel" required value="${esc((rf[0]||{}).phone||"")}"></label></div>
  <div class="row3"><label class="fl2"><span>Referee 2 name <i>optional</i></span><input name="r2n" value="${esc((rf[1]||{}).name||"")}"></label><label class="fl2"><span>Referee 2 phone <i>optional</i></span><input name="r2p" type="tel" value="${esc((rf[1]||{}).phone||"")}"></label></div>
  <h3>ID document</h3>
  <div class="seg" id="kidt"><button type="button" class="${idType==="nrc"?"on":""}" data-v="nrc">NRC</button><button type="button" class="${idType==="passport"?"on":""}" data-v="passport">Passport</button></div>
  <label class="fl2"><span id="kidl">${idType==="passport"?"Passport":"NRC"} number</span><input name="idNumber" required value="${esc(k.idNumber||"")}"></label>
  <div class="row3"><label class="fl2"><span>Photo of the front</span><input type="file" id="kidf" accept="image/*,.pdf"><small class="note" style="margin:0">${k.idFront?"Added: "+esc(k.idFront):"Not added yet"}</small></label>
  <label class="fl2"><span>Photo of the back</span><input type="file" id="kidb" accept="image/*,.pdf"><small class="note" style="margin:0">${k.idBack?"Added: "+esc(k.idBack):"Not added yet"}</small></label></div>
  <p class="note" style="margin:0">For now the ID photos stay on your phone or computer. REZ checks the ID in person.</p>
  <p class="note" id="kerr" style="color:#c33;margin:0"></p>
  <button class="pill pill-green">Save my details</button>
 </form>
 <aside class="side"><div class="card box"><h3>Why REZ asks</h3><p class="note" style="margin:0">Landlords rent to people they can reach and trust. Your ID, referees and an emergency way to reach you protect them and you. Only REZ staff see these details.</p></div>
 <div class="card box"><h3>Still to add</h3>${(m=>m.length?`<ul class="checklist">${m.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p class="note" style="margin:0">Nothing. Your details are complete.</p>`)(DB.kycMissing(u,forRole))}</div></aside></div></div>`;
 $("#kidt").onclick=e=>{const b=e.target.closest("button");if(!b)return;idType=b.dataset.v;$("#kidt").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("#kidl").textContent=(idType==="passport"?"Passport":"NRC")+" number"};
 $("#kph").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{photo=await compressAvatar(f);app.querySelector(".kycphoto .avatar,.kycphoto .av")?.replaceWith(Object.assign(document.createElement("img"),{src:photo,className:"avatar",width:88,height:88}))}catch(x){toast("That photo couldn't be read")}};
 $("#kyc").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),ff=$("#kidf").files[0],fb=$("#kidb").files[0];
  try{DB.saveKyc({fullName:d.fullName,address1:d.address1,address2:d.address2,phones:[d.p1,d.p2],whatsapp:d.whatsapp,referees:[{name:d.r1n,phone:d.r1p},{name:d.r2n,phone:d.r2p}],idType,idNumber:d.idNumber,idFront:ff?ff.name:"",idBack:fb?fb.name:"",photo})}
  catch(x){return $("#kerr").textContent=x.message}
  const miss=DB.kycMissing(DB.user(),forRole);if(miss.length)return $("#kerr").textContent="Saved. Still missing: "+miss.join(", ")+".";
  toast("Details saved");location.hash="#/"+(next||"account")};
}
/** Staff view of someone's details. */
function kycSheet(p){const k=p.kyc||{};const row=(a,b)=>`<div class="it"><small>${a}</small><span>${b||"<i class='note'>not given</i>"}</span></div>`;
 modal(`<h3 style="margin:0">${esc(p.name)}</h3><div class="list">${row("Full names",esc(k.fullName))}${row("Primary address",esc(k.address1))}${row("Secondary address",esc(k.address2))}${row("Personal numbers",esc((k.phones||[]).join(", ")))}${row("WhatsApp",esc(k.whatsapp))}
 ${row("Referees",esc((k.referees||[]).map(r=>r.name+" "+r.phone).join(", ")))}${row((k.idType==="passport"?"Passport":"NRC"),esc(k.idNumber))}${row("ID photos",esc([k.idFront,k.idBack].filter(Boolean).join(" + ")))}${row("Photo",p.photo?"Added":"")}${row("Email",esc(p.email)+(p.emailVerified===false?" (not confirmed)":" (confirmed)"))}</div>`)}
function passwordSheet(){const u=DB.user();modal(`<h3 style="margin:0">Change password</h3><form class="f" id="pwf">${u.password&&!u.demo?`<label class="fl2"><span>Current password</span><input name="o" type="password" required autocomplete="current-password"></label>`:""}
 <label class="fl2"><span>New password</span><input name="n" type="password" required minlength="8" autocomplete="new-password"><small class="note" style="margin:0">At least 8 characters</small></label><label class="fl2"><span>New password again</span><input name="n2" type="password" required minlength="8" autocomplete="new-password"></label>
 <p class="note" id="pwerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Save password</button></form>`);
 $("#pwf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(d.n!==d.n2)return $("#pwerr").textContent="The two new passwords don't match";try{const p=DB.changePassword(d.o||"",d.n);if(p&&p.then){p.then(()=>{closeSheet();toast("Password changed")}).catch(x=>{$("#pwerr").textContent=x.message});return}closeSheet();toast("Password changed")}catch(x){$("#pwerr").textContent=x.message}}}
/** Boarding house register: who lives there, their NRC and WhatsApp, and at least two emergency contacts. Landlord and REZ only. */
function occupantsSheet(l){const os=DB.occupants(l.id);const ec=n=>`<div class="row3 ecrow"><label class="fl2"><span>Emergency contact ${n} name</span><input name="en${n}" ${n<3?"required":""}></label><label class="fl2"><span>Relation (guardian, parent...)</span><input name="er${n}"></label><label class="fl2"><span>Phone</span><input name="ep${n}" type="tel" ${n<3?"required":""}></label></div>`;
 modal(`<h3 style="margin:0">Occupants · ${esc(l.title)}</h3><p class="note" style="margin:0">Only you and REZ see this register.</p>
 <div class="list">${os.map(o=>`<div class="it"><div><b>${esc(o.name)}</b>${o.room?` · room ${esc(o.room)}`:""}<br><small class="note">NRC ${esc(o.nrc)} · WhatsApp ${esc(o.whatsapp)}<br>Emergency: ${o.emergency.map(e=>`${esc(e.name)}${e.relation?` (${esc(e.relation)})`:""} ${esc(e.phone)}`).join(" · ")}</small></div><button class="pill pill-ghost sm" data-orm="${o.id}">Remove</button></div>`).join("")||"<p class='note'>No one on the register yet.</p>"}</div>
 <h3 style="margin:10px 0 0">Add an occupant</h3><form class="f" id="ocf"><div class="row3"><label class="fl2"><span>Full name</span><input name="name" required></label><label class="fl2"><span>NRC number</span><input name="nrc" required></label><label class="fl2"><span>WhatsApp number</span><input name="whatsapp" type="tel" required></label><label class="fl2"><span>Room <i>optional</i></span><input name="room"></label></div>
 <p class="note" style="margin:0">At least 2 emergency contacts, guardians if possible. Every number must be different.</p>${ec(1)}${ec(2)}<div id="ec3"></div><button type="button" class="pill pill-ghost sm" id="addec">+ Another emergency contact</button>
 <p class="note" id="ocerr" style="color:#c33;margin:0"></p><button class="pill pill-green">Add to register</button></form>`);
 $("#addec").onclick=e=>{$("#ec3").innerHTML=ec(3);e.target.remove()};
 document.querySelectorAll("[data-orm]").forEach(b=>b.onclick=()=>{DB.removeOccupant(b.dataset.orm);occupantsSheet(l)});
 $("#ocf").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  try{DB.addOccupant(l.id,{name:d.name,nrc:d.nrc,whatsapp:d.whatsapp,room:d.room,emergency:[1,2,3].map(n=>({name:d["en"+n],relation:d["er"+n],phone:d["ep"+n]}))});toast("Added");occupantsSheet(l)}catch(x){$("#ocerr").textContent=x.message}};
 const done=()=>rerender();const c=$("#mclose");if(c){const o=c.onclick;c.onclick=()=>{o&&o();done()}}}
/** QR code as an SVG (qrcode-generator, MIT). Falls back to nothing if the library didn't load. */
const qrSVG=(text,cell=5)=>{try{const q=qrcode(0,"M");q.addData(text);q.make();return q.createSvgTag({cellSize:cell,margin:2,scalable:true})}catch(e){return""}};
const siteBase=()=>location.origin+location.pathname;
function qrSheet(code){const url=siteBase()+"#/r/"+encodeURIComponent(code),svg=qrSVG(url,6);
 modal(`<h3 style="margin:0">Referral code</h3><p class="refbig">${esc(code)}</p>${svg?`<div class="qrbox">${svg}</div>`:""}<p class="note" style="margin:0">The landlord scans this with their phone camera, or types the code when they add their listing. One code per listing.</p>`)}
/** Printable REZ agent ID card with a QR code that opens the certificate check. */
function agentCardView(){const u=DB.user();if(!u)return authView("in");if(!(u.roles||[]).includes("agent")||!u.agent){app.innerHTML=`<div class="card box" style="margin-top:20px"><h3>For REZ agents</h3><p class="note">Your ID card appears here once REZ approves you as an agent.</p><a class="pill pill-green" href="#/agent-info">How agents work</a></div>`;return}
 const c=DB.certFor(u.id),st=DB.certStatus(c),url=c?siteBase()+"#/cert/"+c.id:"",ok=st==="valid";
 app.innerHTML=`<div class="fade" style="padding-top:16px">
 <div class="idcard${ok?"":" idbad"}"><div class="idtop"><img src="logo.svg" alt="REZ" height="30"><span>REZ FIELD AGENT</span></div>
 <div class="idbody">${u.photo?`<img class="idph" src="${esc(u.photo)}" alt="">`:`<div class="idph av">${esc(initials(u.name))}</div>`}
 <div class="idtxt"><b>${esc((u.kyc||{}).fullName||u.name)}</b><small>Agent ID</small><span>${esc(u.agentId||"—")}</span><small>Inspector certificate</small><span>${c?esc(c.no):"Not issued yet"}</span><small>Areas</small><span>${esc((u.agent.areas||[u.agent.baseCity]).join(", "))}</span><small>${ok?"Valid until":"Status"}</small><span>${ok?D(c.expires):esc(CERTSTL[st]||st)}</span></div></div>
 ${url?`<div class="idqr">${qrSVG(url,3)}<small>Scan to check this agent</small></div>`:""}</div>
 <div class="btns" style="justify-content:center;margin-top:14px"><button class="pill pill-green" id="prt">Print or save as PDF</button></div>
 <p class="note" style="text-align:center">Show this card on every visit. Anyone can scan the code to check you're a REZ agent.</p></div>`;
 $("#prt").onclick=()=>window.print()}
/** A landlord opened an agent's referral link or scanned its QR code. */
function referralView(code){const r=DB.referral(code),a=r&&DB.userById(r.agentId);
 if(!r||r.listingId){app.innerHTML=`<div class="card box" style="margin-top:20px"><h3>${r?"This referral code was already used":"Referral code not found"}</h3><p class="note">Ask your REZ agent for a new code. You can still list your property without one.</p><a class="pill pill-green" href="#/account?role=landlord">List a property</a></div>`;return}
 sessionSet("rez_pendingRef",r.code);
 app.innerHTML=`<div class="card box fade" style="margin-top:20px;max-width:560px"><h2 style="margin:6px 0">${a?esc(a.name)+" invited you":"You were invited"} to list your property on REZ</h2>
 <p class="note">Your code <b>${esc(r.code)}</b> is filled in for you when you add your listing.</p><a class="pill pill-green" href="#/account?role=landlord">List my property</a></div>`}
/** Preview only: one tap opens each demo account. Off on the live site (REZ_CONFIG.DEMO_LOGINS). */
function demoView(){if(!CFG.DEMO_LOGINS){app.innerHTML=`<div class="card box" style="margin-top:20px"><h3>Demo accounts are switched off on this site</h3></div>`;return}
 const RL={admin:"Admin",tenant:"Tenant",landlord:"Landlord",agent:"Agent"},me=DB.user(),SH=window.REZ_SHARED;
 const WHAT={admin:"Checks listings, payments, agents and reports.",tenant:"Searches homes, applies and rates where they lived.",landlord:"Lists homes, picks tenants and agrees deposits.",agent:"Takes inspection tasks and earns points."};
 if(!SH){app.innerHTML=`<div class="fade widepage" style="padding-top:16px"><h1 class="pagetitle">Demo accounts</h1><p class="note">One account for each role, for testing the preview. Tap one to sign in as that person. Anything you change is saved.</p>
 <div class="demogrid">${DB.demoUsers().map(d=>`<div class="card box"><b>${RL[d.role]}: ${esc(d.name)}</b><small class="note">${esc(d.email)}</small><button class="pill pill-green sm" data-demo="${d.role}">${me&&me.id===d.id?"Signed in":"Sign in as "+RL[d.role].toLowerCase()}</button></div>`).join("")}</div></div>`;
  app.querySelectorAll("[data-demo]").forEach(b=>b.onclick=()=>{try{const u=DB.demoSignIn(b.dataset.demo);toast("Signed in as "+u.name);location.hash=b.dataset.demo==="admin"?"#/admin":"#/account?role="+b.dataset.demo}catch(x){toast(x.message)}});return}
 const pick=hashParts().params.get("role");
 app.innerHTML=`<div class="fade demopick"><h1 class="pagetitle">Pick a demo profile</h1>
 <p class="note">Every demo account shares one online database, so a change made as the landlord shows up for the tenant too.${me?` You're signed in as ${esc(me.name)}.`:""}</p>
 <div class="demoroles" role="radiogroup" aria-label="Demo profile">${DB.demoUsers().map(d=>`<button type="button" role="radio" class="demorole" data-role="${d.role}" aria-checked="${pick===d.role}">
  <b>${RL[d.role]}</b><span>${esc(d.name)}</span><small>${esc(WHAT[d.role]||"")}</small></button>`).join("")}</div>
 <form class="f card box demoform" id="demoform" ${pick?"":"hidden"} autocomplete="on">
  <h2 id="demoh">Sign in</h2>
  <label class="fl2"><span>Email</span><input name="email" type="email" required autocomplete="username" inputmode="email" spellcheck="false"></label>
  ${pwField("password","Password","current-password")}
  <p class="note fdesc" id="demonote" style="margin:0"></p>
  <p class="note" id="err" style="color:#c33;margin:0" role="alert"></p>
  <button class="pill pill-green" id="demogo">Sign in</button></form></div>`;
 const f=$("#demoform"),em=f.querySelector("[name=email]");
 const choose=role=>{app.querySelectorAll(".demorole").forEach(b=>b.setAttribute("aria-checked",String(b.dataset.role===role)));f.hidden=false;f.dataset.role=role;
  const d=DB.demoUsers().find(x=>x.role===role);$("#demoh").textContent="Sign in as the "+RL[role].toLowerCase();em.value=d.email;
  $("#demonote").textContent="Email for this profile: "+d.email+". The first time anyone signs in to a profile, the password typed becomes its password. Use at least 8 characters.";
  $("#demogo").textContent="Sign in as "+RL[role].toLowerCase();$("#err").textContent="";f.querySelector("[name=password]").value="";f.querySelector("[name=password]").focus({preventScroll:true})};
 app.querySelectorAll(".demorole").forEach(b=>b.onclick=()=>choose(b.dataset.role));if(pick&&RL[pick])choose(pick);
 bindPwEyes(app);
 f.onsubmit=e=>{e.preventDefault();const btn=$("#demogo"),label=btn.textContent,role=f.dataset.role;btn.disabled=true;btn.textContent="Signing in…";$("#err").textContent="";
  Promise.resolve().then(()=>DB.signIn(em.value,f.querySelector("[name=password]").value)).then(u=>{toast("Signed in as "+u.name);location.hash=role==="admin"?"#/admin":"#/account?role="+role})
   .catch(x=>{$("#err").textContent=x.message;btn.disabled=false;btn.textContent=label})}}

// v8.1: back and forward behave like any website. Every page is its own history entry; going back returns to the
// same place on the page (and the same filters on Home). A new page opens at the top.
const NAV={pos:{},seq:0,first:0};
try{history.scrollRestoration="manual"}catch(e){}
// Each history entry gets a number. Arriving on an entry that already has one means back or forward.
const navNo=()=>history.state&&history.state.rezNav;
function stampNav(){NAV.seq=Math.max(NAV.seq,...Object.keys(NAV.pos).map(Number),0)+1;try{history.replaceState({...(history.state||{}),rezNav:NAV.seq},"")}catch(e){}return NAV.seq}
addEventListener("scroll",()=>{const n=navNo();if(n)NAV.pos[n]=scrollY},{passive:true});
/** v8.6: the header search icon and "Search homes" both bring up the search box on Home. */
function openSearch(){const box=$("#homesearch");if(!box){sessionSet("rez_openSearch","1");location.hash="#/";return}
 box.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});box.classList.remove("flash");void box.offsetWidth;box.classList.add("flash");
 setTimeout(()=>{const f=$("#sProv");if(f)f.focus({preventScroll:true})},450)}
document.addEventListener("click",e=>{const b=e.target.closest("#hdrSearch");if(!b)return;e.preventDefault();openSearch()});
function goBack(){if((navNo()||0)>NAV.first)history.back();else location.hash="#/"}
document.addEventListener("click",e=>{const b=e.target.closest("[data-back]");if(!b)return;e.preventDefault();goBack()});
NAV.first=navNo()||stampNav();
addEventListener("hashchange",()=>{const n=navNo();if(n&&n in NAV.pos)return route("back");if(!n)stampNav();route()});route();
// v9 (preview): a page opened from a confirmation or reset email.
(()=>{const S=window.REZ_SHARED;if(!S)return;const lk=S.takeLink();
 if(lk.error)setTimeout(()=>toast("That link didn't work: "+lk.error+". Ask for a new one."),300);
 else if(lk.type==="recovery"&&DB.user())setTimeout(()=>{passwordSheet();toast("Choose a new password")},300);
 else if(lk.type&&DB.user())setTimeout(()=>toast("Email confirmed. Welcome to REZ!"),300)})();
