(()=> {
 const $=s=>document.querySelector(s), cfg=window.ROAM_ROOT_CONFIG||{};
 const db=window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey):null;
 const modules={
  contacts:{label:"CRM · Customers",table:"crm_contacts",desc:"Customers, leads, suppliers and partners",fields:[
   ["full_name","Full name","text",true],["email","Email","email"],["phone","Phone","text"],["company","Company","text"],["contact_type","Contact type","select",true,["customer","lead","supplier","partner"]],["source","Lead source","text"],["status","Status","select",true,["active","inactive","archived"]],["notes","Notes","textarea"],["tags","Tags (comma separated)","text"]]},
  projects:{label:"Projects",table:"business_projects",desc:"Client projects, internal work, milestones and budgets",fields:[
   ["name","Project name","text",true],["client_id","Client ID (optional UUID)","text"],["project_type","Project type","text"],["description","Description","textarea"],["status","Status","select",true,["planned","active","on_hold","completed","cancelled"]],["priority","Priority","select",true,["low","normal","high","urgent"]],["start_date","Start date","date"],["due_date","Due date","date"],["budget","Budget","number"],["currency","Currency","text"]]},
  tasks:{label:"Tasks & workflow",table:"business_tasks",desc:"Assign work, deadlines, priorities and progress",fields:[
   ["title","Task title","text",true],["project_id","Project ID (optional UUID)","text"],["description","Description","textarea"],["assigned_to","Assigned staff profile UUID","text"],["status","Status","select",true,["todo","in_progress","blocked","done"]],["priority","Priority","select",true,["low","normal","high","urgent"]],["due_date","Due date","date"]]},
  invoices:{label:"Invoices & receivables",table:"business_invoices",desc:"Create and track invoices, payment status and references",fields:[
   ["invoice_number","Invoice number","text",true],["contact_id","Customer/contact UUID","text"],["project_id","Project UUID","text"],["issue_date","Issue date","date"],["due_date","Due date","date"],["subtotal","Subtotal","number"],["tax","Tax","number"],["total","Total amount","number"],["currency","Currency","text"],["status","Status","select",true,["draft","sent","partially_paid","paid","overdue","cancelled"]],["payment_method","Payment method","text"],["payment_reference","Payment reference","text"],["notes","Notes","textarea"]]},
  expenses:{label:"Expenses & costs",table:"business_expenses",desc:"Record operating expenses and supplier costs",fields:[
   ["title","Expense title","text",true],["category","Category","text"],["vendor_id","Vendor/contact UUID","text"],["amount","Amount","number",true],["currency","Currency","text"],["expense_date","Expense date","date"],["payment_method","Payment method","text"],["reference","Reference","text"],["notes","Notes","textarea"]]},
  assets:{label:"Files & digital assets",table:"business_assets",desc:"Register brand files, media, documents and asset links",fields:[
   ["name","Asset name","text",true],["asset_type","Type","select",true,["image","document","video","brand_asset","other"]],["storage_path","Storage path","text"],["public_url","File URL","url"],["mime_type","MIME type","text"],["size_bytes","File size (bytes)","number"],["tags","Tags (comma separated)","text"],["notes","Notes","textarea"]]},
  vendors:{label:"Suppliers & partners",table:"business_vendors",desc:"Manage suppliers, guides, hotels, transport and partners",fields:[
   ["name","Supplier / partner name","text",true],["service_type","Service type","text"],["email","Email","email"],["phone","Phone","text"],["website","Website","url"],["address","Address","textarea"],["notes","Notes","textarea"],["status","Status","select",true,["active","inactive"]]]},
  pages:{label:"Website pages & CMS",table:"site_pages",desc:"Manage editable page content and SEO metadata",fields:[
   ["slug","Page slug","text",true],["title","Page title","text",true],["page_type","Page type","text"],["content","Content (JSON)","textarea"],["seo_title","SEO title","text"],["seo_description","SEO description","textarea"],["is_published","Published","select",true,["true","false"]],["sort_order","Sort order","number"]]},
  translations:{label:"13-language content",table:"site_translations",desc:"Translation key/value records for all site languages",fields:[
   ["language_code","Language code","select",true,["fa","en","ja","ko","ar","hi","es","fr","ru","sv","zh","de","he"]],["translation_key","Translation key","text",true],["translated_value","Translated text","textarea",true]]},
  activity:{label:"Audit trail",table:"business_activity_log",desc:"Read-only record of business changes",readonly:true,fields:[]}
 };
 const labels={fa:"فارسی",en:"English",ja:"日本語",ko:"한국어",ar:"العربية",hi:"हिन्दी",es:"Español",fr:"Français",ru:"Русский",sv:"Svenska",zh:"中文",de:"Deutsch",he:"עברית"};
 let current="contacts",cache={},editing=null,preview=false;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const uuid=()=>crypto.randomUUID();
 function ensureUI(){
  if($("#business-center"))return;
  const nav=$(".admin-tabs");
  ["contacts","projects","tasks","invoices","invoiceItems","expenses","assets","vendors","pages","translations","activity"].forEach(k=>{const b=document.createElement("button");b.type="button";b.dataset.businessTab=k;b.textContent=modules[k].label;nav.append(b)});
  const sec=document.createElement("section");sec.id="business-center";sec.className="admin-panel";sec.hidden=true;
  sec.innerHTML='<div class="business-head"><div><span class="eyebrow green">BUSINESS OPERATIONS</span><h2 id="bc-title">Business workspace</h2><p id="bc-desc"></p></div><button class="btn btn-light" id="bc-refresh" type="button">Refresh data</button></div><div class="business-metrics" id="bc-metrics"></div><div class="business-grid"><form id="bc-form" class="admin-form"><h3 id="bc-form-title">New record</h3><div id="bc-fields"></div><div class="form-actions"><button class="btn btn-green" id="bc-save" type="submit">Save record</button><button class="btn btn-light" id="bc-reset" type="button">Clear</button></div><small class="form-status" id="bc-status" role="status"></small></form><div class="business-records"><div class="business-record-head"><h3 id="bc-list-title">Records</h3><input id="bc-search" type="search" placeholder="Search records"></div><div id="bc-list" class="admin-list"></div></div></div>';
  $("#admin-shell").insertBefore(sec,$("#security-note"));
  const style=document.createElement("style");style.textContent='.business-head,.business-record-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.business-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin:18px 0}.business-metric{padding:15px;border:1px solid #e6e9e4;border-radius:12px;background:#fff}.business-metric strong{display:block;font-size:22px}.business-metric span,.business-record small{color:#69736b;font-size:12px}.business-grid{display:grid;grid-template-columns:minmax(260px,.85fr) minmax(300px,1.15fr);gap:22px;align-items:start}.business-grid>.admin-form,.business-records{background:#fff;border:1px solid #e6e9e4;border-radius:14px;padding:18px;min-width:0}.business-record-head input{max-width:190px}.business-record{padding:14px 0;border-bottom:1px solid #e8e8e2;display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.business-record b{display:block;overflow-wrap:anywhere}.business-record small{display:block;overflow-wrap:anywhere;margin-top:4px}.business-record-actions{display:flex;gap:6px;flex-wrap:wrap}.business-record-actions button{border:1px solid #dce1dc;background:#fff;border-radius:8px;padding:7px 9px}.bc-field{margin:0 0 12px}.bc-field label{display:block;font-size:13px;font-weight:600;margin-bottom:5px}.bc-field input,.bc-field select,.bc-field textarea{width:100%;padding:11px;border:1px solid #dce1dc;border-radius:8px;font:inherit;box-sizing:border-box}.bc-field textarea{min-height:80px}.business-records h3{margin:0}.business-head p{color:#69736b}.business-grid [hidden]{display:none!important}@media(max-width:760px){.business-grid{grid-template-columns:1fr}.admin-tabs{overflow-x:auto;flex-wrap:nowrap}.admin-tabs button{white-space:nowrap}}';document.head.append(style);
 }
 function setStatus(msg){$("#bc-status").textContent=msg||""}
 function getLocal(k){return cache[k]||(cache[k]=[])}
 async function load(k=current){
  const m=modules[k];if(!m)return;
  current=k;editing=null;$("#bc-title").textContent=m.label;$("#bc-desc").textContent=m.desc;$("#bc-form-title").textContent=m.readonly?"Audit records":"Create "+m.label.toLowerCase()+" record";$("#bc-save").hidden=!!m.readonly;$("#bc-fields").innerHTML="";
  m.fields.forEach(([name,label,type,required,opts])=>{
   const wrap=document.createElement("div");wrap.className="bc-field";const id="bc-"+name;
   let el;
   if(type==="textarea")el=document.createElement("textarea");
   else if(type==="select"){el=document.createElement("select");(opts||[]).forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=name==="language_code"?(labels[v]||v)+" ("+v+")":v;el.append(o)})}
   else{el=document.createElement("input");el.type=type==="number"?"number":type==="date"?"date":type==="email"?"email":type==="url"?"url":"text"}
   el.name=name;el.id=id;if(required)el.required=true;if(type==="number")el.step="0.01";const lab=document.createElement("label");lab.htmlFor=id;lab.textContent=label+(required?" *":"");wrap.append(lab,el);$("#bc-fields").append(wrap);
  });
  $("#bc-form").hidden=!!m.readonly;$("#bc-search").value="";setStatus("Loading…");
  if(preview){render(getLocal(k));setStatus("Preview only — records are local to this demo session.");return}
  if(!db){setStatus("Database connection unavailable.");return}
  const orderField=["pages","translations"].includes(k)?"updated_at":"created_at";\n  const {data,error}=await db.from(m.table).select("*").order(orderField,{ascending:false}).limit(150);
  if(error){setStatus(error.message);return}
  cache[k]=data||[];render(cache[k]);setStatus(cache[k].length+" record(s) loaded.");
 }
 function render(rows){
  const m=modules[current],term=($("#bc-search")?.value||"").toLowerCase();
  const filtered=(rows||[]).filter(r=>JSON.stringify(r).toLowerCase().includes(term));
  $("#bc-list-title").textContent=filtered.length+" records";
  $("#bc-list").innerHTML=filtered.map(r=>{
   const title=r.full_name||r.name||r.title||r.invoice_number||r.translation_key||r.action||r.slug||"Record";
   const meta=Object.entries(r).filter(([k,v])=>!["id","created_at","updated_at","content"].includes(k)&&v!==null&&v!==""&&typeof v!=="object").slice(0,4).map(([k,v])=>esc(k.replaceAll("_"," "))+": "+esc(String(v).slice(0,100))).join(" · ");
   return '<article class="business-record"><div><b>'+esc(title)+'</b><small>'+meta+'</small></div><div class="business-record-actions">'+(!m.readonly?'<button type="button" data-bc-edit="'+esc(r.id)+'">Edit</button><button type="button" class="danger-btn" data-bc-delete="'+esc(r.id)+'">Delete</button>':'')+'</div></article>'
  }).join("")||'<p class="auth-note">No records found.</p>';
  const sums=[["Records",rows.length],["Open items",rows.filter(r=>["active","planned","todo","sent","overdue","new"].includes(r.status)).length],["Completed / paid",rows.filter(r=>["done","completed","paid","closed"].includes(r.status)).length]];
  $("#bc-metrics").innerHTML=sums.map(([a,b])=>'<div class="business-metric"><strong>'+b+'</strong><span>'+a+'</span></div>').join("");
 }
 function formData(){
  const m=modules[current],out={};
  for(const [name,,type] of m.fields){let v=$("#bc-form").elements[name]?.value??"";if(type==="number")v=v===""?0:Number(v);if(name==="tags")v=v.split(",").map(x=>x.trim()).filter(Boolean);if(name==="content"&&v){try{v=JSON.parse(v)}catch{throw new Error("Content must be valid JSON.")}}if(name==="is_published")v=v==="true";if(v!==""||["budget","subtotal","tax","total","amount","size_bytes","sort_order"].includes(name))out[name]=v}
  return out;
 }
 $("#admin-shell")?.addEventListener("click",e=>{
  const tab=e.target.closest("[data-business-tab]");if(tab){document.querySelectorAll("[data-tab], [data-business-tab]").forEach(b=>b.classList.remove("active"));tab.classList.add("active");["tours","bookings","leads","settings","users"].forEach(k=>{const p=$("#panel-"+k);if(p)p.hidden=true});$("#business-center").hidden=false;load(tab.dataset.businessTab)}
 });
 $("#bc-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const m=modules[current];if(m.readonly)return;
  try{
   const payload=formData();setStatus("Saving…");
   if(preview){const rows=getLocal(current);if(editing){const i=rows.findIndex(r=>r.id===editing);rows[i]={...rows[i],...payload}}else rows.unshift({id:uuid(),created_at:new Date().toISOString(),...payload});}
   else{const q=editing?db.from(m.table).update(payload).eq("id",editing):db.from(m.table).insert(payload);const {error}=await q;if(error)throw error;}
   $("#bc-form").reset();editing=null;await load(current);setStatus("Saved successfully.");
  }catch(err){setStatus(err.message||"Could not save record.")}
 });
 $("#bc-list")?.addEventListener("click",async e=>{
  const edit=e.target.dataset.bcEdit,del=e.target.dataset.bcDelete;if(!edit&&!del)return;
  const m=modules[current],rows=preview?getLocal(current):cache[current]||[];
  if(edit){const r=rows.find(x=>x.id===edit);if(!r)return;editing=edit;$("#bc-form-title").textContent="Edit record";for(const [name,,type] of m.fields){const el=$("#bc-form").elements[name];if(!el)continue;let v=r[name];if(name==="tags"&&Array.isArray(v))v=v.join(", ");if(name==="content"&&typeof v==="object")v=JSON.stringify(v,null,2);if(name==="is_published")v=String(!!v);el.value=v??""}setStatus("Editing selected record.");$("#bc-form").scrollIntoView({behavior:"smooth",block:"start"});return}
  if(!confirm("Permanently delete this record?"))return;
  try{if(preview){cache[current]=rows.filter(x=>x.id!==del)}else{const {error}=await db.from(m.table).delete().eq("id",del);if(error)throw error;await db.from("business_activity_log").insert({action:"delete",entity_type:m.table,entity_id:del,summary:"Deleted "+m.label+" record"});}await load(current);setStatus("Record deleted.")}catch(err){setStatus(err.message)}
 });
 $("#bc-search")?.addEventListener("input",()=>render(preview?getLocal(current):cache[current]||[]));
 $("#bc-refresh")?.addEventListener("click",()=>load(current));
 $("#bc-reset")?.addEventListener("click",()=>{editing=null;$("#bc-form").reset();$("#bc-form-title").textContent="Create "+modules[current].label.toLowerCase()+" record";setStatus("")});
 document.addEventListener("click",e=>{const tab=e.target.closest("[data-tab]");if(!tab)return;document.querySelectorAll("[data-business-tab]").forEach(b=>b.classList.remove("active"));$("#business-center").hidden=true});
 const originalPreview=document.getElementById("preview-button");
 originalPreview?.addEventListener("click",()=>{preview=true;cache.contacts=[{id:"demo-contact",full_name:"Jordan Taylor",email:"jordan@example.com",contact_type:"customer",status:"active",company:"Sample traveller"}];cache.projects=[{id:"demo-project",name:"Japan spring journey",status:"active",priority:"high",budget:3200,currency:"USD"}];cache.tasks=[{id:"demo-task",title:"Confirm hotel partners",status:"in_progress",priority:"normal"}];cache.invoices=[{id:"demo-invoice",invoice_number:"RR-2026-001",total:1250,currency:"USD",status:"sent"}];cache.invoiceItems=[{id:"demo-line",invoice_id:"demo-invoice",description:"Guided tour package",quantity:1,unit_price:1250,line_total:1250}];cache.expenses=[{id:"demo-expense",title:"Sample transport cost",amount:120,currency:"USD",category:"transport"}];cache.assets=[];cache.vendors=[];cache.pages=[];cache.translations=[];cache.activity=[];});
 ensureUI();
 if($("#preview-button"))$("#preview-button").addEventListener("click",()=>{setTimeout(()=>{document.querySelector('[data-business-tab="contacts"]')?.click()},0)});
})();
