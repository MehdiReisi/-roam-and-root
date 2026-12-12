(()=> {
 const $=s=>document.querySelector(s),cfg=window.ROAM_ROOT_CONFIG||{};
 const db=window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey):null;
 let tours=[],selected=null,settings=null;
 const money=(n,c)=>{try{return new Intl.NumberFormat("en-US",{style:"currency",currency:c||"USD"}).format(Number(n)||0)}catch{return (Number(n)||0)+" "+(c||"")}};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const today=()=>new Date().toISOString().slice(0,10);
 function card(t){
  const left=Math.max(0,Number(t.capacity)-Number(t.booked_seats||0)),img=t.image_urls?.[0]||"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80";
  return '<article class="tour-card"><img src="'+esc(img)+'" alt="'+esc(t.title)+'" loading="lazy"><div class="tour-card-body"><span class="eyebrow green">'+esc(t.category)+' · '+esc(t.duration_days)+' DAYS</span><h3>'+esc(t.title)+'</h3><p>'+esc(t.short_description)+'</p><div class="tour-meta"><span>◷ '+esc(t.start_date)+' – '+esc(t.end_date)+'</span><b>'+money(t.price,t.currency)+' / person</b></div><div class="capacity-line"><span>'+Number(t.booked_seats||0)+' booked</span><strong>'+left+' places left</strong></div><div class="capacity-track"><i style="width:'+Math.min(100,(Number(t.booked_seats||0)/Math.max(1,t.capacity))*100)+'%"></i></div><button class="btn btn-green reserve-btn" data-reserve="'+t.id+'" '+(left===0?'disabled':'')+'>'+(left===0?'Fully booked':'Reserve now →')+'</button></div></article>';
 }
 function render(){
  const upcoming=tours.filter(t=>t.end_date>=today()).sort((a,b)=>a.start_date.localeCompare(b.start_date));
  const past=tours.filter(t=>t.end_date<today()).sort((a,b)=>b.end_date.localeCompare(a.end_date));
  $("#public-tour-list").innerHTML=upcoming.map(card).join("");
  $("#no-tours").hidden=upcoming.length>0;
  $("#history-list").innerHTML=past.map(t=>'<article class="tour-card history-card"><img src="'+esc(t.image_urls?.[0]||"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80")+'" alt="'+esc(t.title)+'" loading="lazy"><div class="tour-card-body"><span class="eyebrow green">COMPLETED TOUR</span><h3>'+esc(t.title)+'</h3><p>'+esc(t.start_date)+' – '+esc(t.end_date)+'</p></div></article>').join("");
  $("#history-area").hidden=!past.length;
 }
 async function load(){
  if(!db){$("#no-tours").hidden=false;$("#no-tours").textContent="Tours are temporarily unavailable. Please try again later.";return}
  const [tr,sr]=await Promise.all([db.from("tours").select("*").eq("status","published").order("start_date"),db.from("site_settings").select("*").eq("id",1).maybeSingle()]);
  if(tr.error){$("#no-tours").hidden=false;$("#no-tours").textContent="Could not load tours. Please refresh the page.";return}
  tours=tr.data||[];settings=sr.data||{};render();
 }
 function open(t){
  selected=t;const left=Math.max(0,t.capacity-t.booked_seats);
  $("#booking-title").textContent=t.title;
  $("#booking-summary").textContent=t.full_description+" · "+t.start_date+" to "+t.end_date+" · "+left+" places available · "+money(t.price,t.currency)+" per person";
  const f=$("#booking-form");f.reset();f.elements.tourId.value=t.id;f.elements.quantity.max=Math.max(1,Math.min(1000,left));f.elements.quantity.value=1;
  $("#booking-total").textContent=money(t.price,t.currency);$("#booking-status").textContent="Payment method: "+(t.payment_method||"Contact to arrange")+". Your reservation will be recorded as unpaid; no payment is processed on this demo.";
  $("#booking-modal").hidden=false;document.body.style.overflow="hidden";
 }
 function close(){$("#booking-modal").hidden=true;document.body.style.overflow="";selected=null}
 $("#public-tour-list").addEventListener("click",e=>{const id=e.target.dataset.reserve;if(id){const t=tours.find(x=>x.id===id);if(t)open(t)}});
 $("#close-booking").addEventListener("click",close);
 $("#booking-modal").addEventListener("click",e=>{if(e.target.id==="booking-modal")close()});
 $("#booking-form").elements.quantity.addEventListener("input",e=>{if(selected)$("#booking-total").textContent=money(selected.price*Math.max(1,Number(e.target.value)||1),selected.currency)});
 $("#booking-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!selected||!db){$("#booking-status").textContent="Booking service unavailable. Please try again later.";return}
  const f=e.currentTarget,q=Number(f.elements.quantity.value),left=Math.max(0,selected.capacity-selected.booked_seats);
  if(!Number.isInteger(q)||q<1||q>1000||q>left){$("#booking-status").textContent="Not enough places remain. Please reduce the number of travellers.";return}
  const button=f.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Submitting…";
  const {data,error}=await db.rpc("create_public_booking",{p_tour_id:selected.id,p_customer_name:f.elements.name.value,p_customer_email:f.elements.email.value,p_customer_phone:"",p_seats:q,p_message:f.elements.message.value||""});
  if(error){$("#booking-status").textContent=error.message.includes("Not enough seats")?"Sorry, those places have just been booked. Please choose fewer travellers.":error.message;button.disabled=false;button.textContent="Confirm reservation";return}
  $("#booking-status").textContent="Reservation received. Reference: "+data.booking_id+". Total: "+money(data.total_amount,data.currency)+". Payment status: unpaid. The tour operator must confirm payment separately.";
  f.reset();f.elements.tourId.value=selected.id;await load();button.textContent="Reservation received";
 });
 load();window.addEventListener("focus",load);
})();