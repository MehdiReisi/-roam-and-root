(()=> {
 const $=(s,r=document)=>r.querySelector(s),cfg=window.ROAM_ROOT_CONFIG||{};
 const client=window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey):null;
 let mode="none",user=null,profile=null,tours=[],bookings=[],leads=[],images=[],settings=null,users=[];
 const money=(n,c)=>{try{return new Intl.NumberFormat("en-US",{style:"currency",currency:c||"USD"}).format(Number(n)||0)}catch{return (Number(n)||0)+" "+(c||"")}};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const id=()=>crypto.randomUUID();
 const setStatus=(sel,msg)=>{const el=$(sel);if(el)el.textContent=msg||""};
 const dateEnd=t=>new Date(t.end_date+"T23:59:59")<new Date();
 function showAuth(){mode="none";$("#auth-screen").hidden=false;$("#admin-shell").hidden=true}
 function showPanel(){ $("#auth-screen").hidden=true;$("#admin-shell").hidden=false;$("#mode-tag").textContent=mode==="preview"?"CLIENT PREVIEW":"LIVE ADMIN";$("#users-tab").hidden=!(mode==="live"&&profile?.role==="owner");$("#security-note").textContent=mode==="preview"?"Preview mode: all changes are stored only in this browser and never touch live customer data.":"Live database connected. Payments are not yet connected; bookings remain unpaid until a real payment provider and webhook are configured. Customer document uploads are not enabled."; }
 function previewData(){
  mode="preview";user=null;profile={role:"preview"};
  const today=new Date(),start=new Date(today);start.setDate(start.getDate()+25);const end=new Date(start);end.setDate(end.getDate()+8);
  const iso=d=>d.toISOString().slice(0,10);
  tours=[{id:"demo-1",title:"Alpine Escape: Switzerland",short_description:"A week of mountain views and peaceful lakes.",full_description:"A sample preview itinerary. Edit or delete this tour to explore the dashboard.",start_date:iso(start),end_date:iso(end),duration_days:8,capacity:24,booked_seats:9,price:1290,currency:"USD",category:"Adventure",image_urls:[],payment_method:"Contact to arrange",status:"published"}];
  bookings=[{id:"demo-booking-1",tour_id:"demo-1",customer_name:"Taylor Morgan",customer_email:"taylor@example.com",customer_phone:"",seats:2,total_amount:2580,currency:"USD",message:"Window seat if available.",status:"pending",payment_status:"unpaid",created_at:new Date().toISOString()}];
  settings={id:1,site_name:"Roam & Root",contact_email:"",contact_phone:"",whatsapp:"",instagram:"",facebook:"",written_address:"",map_embed_url:"",default_currency:"USD",default_payment_method:"Contact to arrange"};
  showPanel();render();
 }
 async function loadLive(){
  const {data:pr,error:pe}=await client.from("profiles").select("display_name,role,status").eq("id",user.id).maybeSingle();
  if(pe||!pr||!["owner","admin"].includes(pr.role)||pr.status!=="active"){await client.auth.signOut();throw new Error("This account does not have active admin permission.");}
  profile=pr;mode="live";$("#signed-in-as").textContent=(pr.display_name||user.email)+" · "+pr.role;
  const [tr,br,sr,lr]=await Promise.all([
   client.from("tours").select("*").order("start_date",{ascending:true}),
   client.from("bookings").select("*").order("created_at",{ascending:false}),
   client.from("site_settings").select("*").eq("id",1).maybeSingle(),
   client.from("leads").select("*").order("created_at",{ascending:false})
  ]);
  if(tr.error)throw tr.error;if(br.error)throw br.error;if(sr.error)throw sr.error;if(lr.error)throw lr.error;
  tours=tr.data||[];bookings=br.data||[];settings=sr.data||{id:1};leads=lr.data||[];showPanel();render();
 }
 function stats(){
  const values=[["Tours",tours.length],["Reservations",bookings.length],["Travellers",bookings.filter(b=>!["cancelled","refunded"].includes(b.status)).reduce((n,b)=>n+Number(b.seats||0),0)],["Past tours",tours.filter(dateEnd).length]];
  $("#admin-stats").innerHTML=values.map(x=>'<div class="stat-card"><strong>'+x[1]+'</strong><span>'+x[0]+'</span></div>').join("");
 }
 function renderTours(){
  $("#admin-tour-list").innerHTML=tours.length?tours.map(t=>'<article class="admin-tour"><div><b>'+esc(t.title)+'</b><small>'+esc(t.start_date)+' → '+esc(t.end_date)+' · '+t.booked_seats+'/'+t.capacity+' booked · '+esc(t.status)+'</small></div><div class="admin-actions"><button data-edit="'+t.id+'">Edit</button><button class="danger-btn" data-delete="'+t.id+'">Delete</button></div></article>').join(""):'<p class="empty-note">No tours yet. Create your first tour.</p>';
 }
 function renderBookings(){
  $("#booking-list").innerHTML=bookings.length?bookings.map(b=>{const t=tours.find(x=>x.id===b.tour_id);return '<article class="admin-tour"><div><b>'+esc(b.customer_name)+' · '+esc(t?.title||"Tour")+'</b><small>'+esc(b.customer_email)+' · '+b.seats+' traveller(s) · '+money(b.total_amount,b.currency)+' · '+new Date(b.created_at).toLocaleString()+'</small><small>'+esc(b.message||"No message")+' · '+esc(b.status)+' / '+esc(b.payment_status)+'</small></div><div class="user-actions"><button data-booking="'+b.id+'" data-status="confirmed">Confirm</button><button data-booking="'+b.id+'" data-status="cancelled">Cancel</button></div></article>'}).join(""):'<p class="empty-note">No reservations received yet.</p>';
 }
 function renderLeads(){
  $("#lead-list").innerHTML=leads.length?leads.map(l=>'<article class="admin-tour"><div><b>'+esc(l.customer_name)+'</b><small>'+esc(l.customer_email)+' · '+esc(l.destination||"No destination")+' · '+new Date(l.created_at).toLocaleString()+'</small><small>'+esc(l.message||"No message")+' · '+esc(l.status)+'</small></div><div class="user-actions"><button data-lead="'+l.id+'" data-lead-status="contacted">Mark contacted</button><button data-lead="'+l.id+'" data-lead-status="closed">Close</button></div></article>').join(""):"<p>No enquiries yet.</p>";
 }
 function render(){
  stats();renderTours();renderBookings();renderLeads();
  const sf=$("#settings-form");if(sf&&settings)Object.entries(settings).forEach(([k,v])=>{if(sf.elements[k])sf.elements[k].value=v??""});
 }
 function resetForm(){
  const f=$("#tour-form");f.reset();f.elements.id.value="";images=[];$("#image-preview").innerHTML="";$("#tour-form-title").textContent="Create a new tour";
 }
 async function uploadImages(files){
  const urls=[];
  for(const file of files){
   if(!file.type.startsWith("image/")||file.size>5242880)throw new Error("Images must be JPG, PNG, WebP or AVIF and no larger than 5 MB.");
   const path=Date.now()+"-"+id()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
   if(mode==="live"){
    const {error}=await client.storage.from("tour-images").upload(path,file,{upsert:false,contentType:file.type});
    if(error)throw error;
    const {data}=client.storage.from("tour-images").getPublicUrl(path);urls.push(data.publicUrl);
   }else{
    const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)});
    urls.push(data);
   }
  }
  return urls;
 }
 $("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!client){setStatus("#login-status","Connection setup is unavailable. Please try again later.");return}
  const f=e.currentTarget;setStatus("#login-status","Signing in securely…");
  const {data,error}=await client.auth.signInWithPassword({email:f.elements.email.value,password:f.elements.password.value});
  if(error){setStatus("#login-status",error.message);return}
  user=data.user;
  try{await loadLive();setStatus("#login-status","")}catch(err){setStatus("#login-status",err.message);showAuth()}
 });
 $("#preview-button").addEventListener("click",previewData);
 $("#logout-button").addEventListener("click",async()=>{if(mode==="live"&&client)await client.auth.signOut();showAuth()});
 $("#tour-form").addEventListener("change",async e=>{
  if(e.target.name!=="images")return;
  try{const newImages=await uploadImages([...e.target.files]);images=[...images,...newImages];$("#image-preview").innerHTML=images.map(src=>'<img class="tour-image-thumb" src="'+src+'" alt="Tour image">').join("")}catch(err){setStatus("#tour-status",err.message)}
 });
 $("#tour-form").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f).entries());
  if(new Date(d.end)<new Date(d.start)){setStatus("#tour-status","End date must be on or after start date.");return}
  const old=tours.find(t=>t.id===d.id),record={title:d.title,short_description:d.intro,full_description:d.description,start_date:d.start,end_date:d.end,duration_days:Math.max(1,Math.min(365,+d.duration)),capacity:Math.max(1,Math.min(1000,+d.capacity)),price:Math.max(0,+d.price),currency:d.currency,category:d.category,image_urls:images.length?images:(old?.image_urls||[]),payment_method:d.payment,status:d.status};
  try{
   if(mode==="live"){
    const result=old?await client.from("tours").update(record).eq("id",old.id).select().single():await client.from("tours").insert(record).select().single();
    if(result.error)throw result.error;
   }else{
    if(old)tours=tours.map(t=>t.id===old.id?{...t,...record}:t);else tours.push({id:id(),booked_seats:0,...record});
   }
   if(mode==="live"){const {data,error}=await client.from("tours").select("*").order("start_date");if(error)throw error;tours=data||[]}
   render();resetForm();setStatus("#tour-status","Tour saved successfully.");
  }catch(err){setStatus("#tour-status",err.message||"Could not save tour.")}
 });
 $("#reset-tour").addEventListener("click",resetForm);
 $("#admin-tour-list").addEventListener("click",async e=>{
  const edit=e.target.dataset.edit,del=e.target.dataset.delete;if(!edit&&!del)return;
  if(del){
   if(!confirm("Delete this tour? Existing reservation history is retained."))return;
   try{if(mode==="live"){const {error}=await client.from("tours").delete().eq("id",del);if(error)throw error;}tours=tours.filter(t=>t.id!==del);render()}catch(err){setStatus("#tour-status",err.message)}
   return;
  }
  const t=tours.find(x=>x.id===edit),f=$("#tour-form");if(!t)return;
  const vals={id:t.id,title:t.title,intro:t.short_description,description:t.full_description,start:t.start_date,end:t.end_date,duration:t.duration_days,capacity:t.capacity,price:t.price,currency:t.currency,category:t.category,payment:t.payment_method,status:t.status};
  Object.entries(vals).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v??""});
  images=t.image_urls||[];$("#image-preview").innerHTML=images.map(src=>'<img class="tour-image-thumb" src="'+src+'" alt="Tour image">').join("");$("#tour-form-title").textContent="Edit tour";scrollTo({top:0,behavior:"smooth"});
 });
 $("#booking-list").addEventListener("click",async e=>{
  const bid=e.target.dataset.booking,status=e.target.dataset.status;if(!bid||!status)return;
  try{
   if(mode==="live"){const {error}=await client.rpc("set_booking_status",{p_booking_id:bid,p_status:status});if(error)throw error;const {data,error:re}=await client.from("bookings").select("*").order("created_at",{ascending:false});if(re)throw re;bookings=data||[];const {data:tr}=await client.from("tours").select("*");tours=tr||[];}
   else{const b=bookings.find(x=>x.id===bid);if(b){b.status=status;if(status==="cancelled"){const t=tours.find(x=>x.id===b.tour_id);if(t)t.booked_seats=Math.max(0,t.booked_seats-b.seats)}}}
   render();
  }catch(err){setStatus("#users-status",err.message)}
 });
 $("#settings-form").addEventListener("submit",async e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  try{if(mode==="live"){const {error}=await client.from("site_settings").upsert({id:1,...data});if(error)throw error;}settings={id:1,...data};setStatus("#settings-status","Website settings saved.");}
  catch(err){setStatus("#settings-status",err.message)}
 });
 document.querySelectorAll("[data-tab]").forEach(btn=>btn.addEventListener("click",async()=>{
  document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===btn));
  ["tours","bookings","leads","settings","users"].forEach(x=>$("#panel-"+x).hidden=x!==btn.dataset.tab);
  if(btn.dataset.tab==="users")await loadUsers();
 }));
 async function loadUsers(){
  if(mode!=="live"||profile?.role!=="owner")return;
  setStatus("#users-status","Loading account access…");
  const {data,error}=await client.functions.invoke("owner-user-management",{body:{action:"list"}});
  if(error){setStatus("#users-status",error.message);return}
  users=data?.users||[];
  $("#user-list").innerHTML=users.map(u=>'<article class="user-row"><div><b>'+esc(u.email||u.display_name||"User")+'</b><small>'+esc(u.role)+' · '+esc(u.status)+' · Last login: '+(u.last_sign_in_at?new Date(u.last_sign_in_at).toLocaleString():"Never")+'</small></div><div class="user-actions"><button data-user-action="revoke" data-user="'+u.id+'">Log out</button>'+(u.status==="suspended"?'<button data-user-action="activate" data-user="'+u.id+'">Reactivate</button>':'<button class="danger-btn" data-user-action="suspend" data-user="'+u.id+'">Suspend</button>')+'</div></article>').join("")||"<p>No accounts found.</p>";
  setStatus("#users-status",users.length+" account(s).");
 }
 $("#lead-list").addEventListener("click",async e=>{
  const lid=e.target.dataset.lead,status=e.target.dataset.leadStatus;if(!lid||!status||mode!=="live")return;
  const {error}=await client.from("leads").update({status}).eq("id",lid);if(error){setStatus("#leads-status",error.message);return}
  const {data}=await client.from("leads").select("*").order("created_at",{ascending:false});leads=data||[];renderLeads();setStatus("#leads-status","Enquiry updated.");
 });
 $("#user-list").addEventListener("click",async e=>{
  const action=e.target.dataset.userAction,uid=e.target.dataset.user;if(!action||!uid)return;
  if(!confirm(action==="revoke"?"Log this user out of all active sessions?":action==="suspend"?"Suspend this user and block future sign-ins?":"Reactivate this user?"))return;
  setStatus("#users-status","Updating access…");
  const {data,error}=await client.functions.invoke("owner-user-management",{body:{action,user_id:uid}});
  if(error){setStatus("#users-status",error.message);return}
  setStatus("#users-status","Access updated.");await loadUsers();
 });
 if(client){
  client.auth.getSession().then(async({data})=>{if(data.session){user=data.session.user;try{await loadLive()}catch{showAuth()}}});
  client.auth.onAuthStateChange((_event,session)=>{if(!session){if(mode==="live")showAuth()}});
 }
 showAuth();
})();