(()=> {
 const cfg=window.ROAM_ROOT_CONFIG||{};
 if(!window.supabase?.createClient||!cfg.supabaseUrl||!cfg.supabaseKey)return;
 const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey);
 const slug=(location.pathname.split("/").pop()||"index.html").replace(/\.html?$/i,"")||"index";
 const safeUrl=value=>{try{const u=new URL(value,location.href);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}};
 const text=(tag,value,className)=>{const el=document.createElement(tag);el.textContent=String(value||"");if(className)el.className=className;return el};
 db.from("site_pages").select("title,content,seo_title,seo_description").eq("slug",slug).eq("is_published",true).maybeSingle().then(({data,error})=>{
  if(error||!data)return;
  const c=data.content&&typeof data.content==="object"?data.content:{};
  const h=document.querySelector(".hero h1,.page-banner h1");
  const p=document.querySelector(".hero-content>p,.page-banner p");
  if(h&&c.hero_title)h.textContent=c.hero_title;
  if(p&&c.hero_subtitle)p.textContent=c.hero_subtitle;
  if(data.title&&h&&!c.hero_title)h.textContent=data.title;
  if(data.seo_title)document.title=data.seo_title;
  if(data.seo_description){let m=document.querySelector('meta[name="description"]');if(!m){m=document.createElement("meta");m.name="description";document.head.append(m)}m.content=data.seo_description}
  if(Array.isArray(c.sections)){
   const main=document.querySelector("main");
   c.sections.forEach(section=>{
    const wrap=document.createElement("section");wrap.className="section";
    const inner=document.createElement("div");inner.className="container";
    if(section.eyebrow)inner.append(text("span",section.eyebrow,"eyebrow green"));
    if(section.heading)inner.append(text("h2",section.heading));
    if(section.body)inner.append(text("p",section.body));
    const src=safeUrl(section.image_url);if(src){const img=document.createElement("img");img.src=src;img.alt=String(section.image_alt||section.heading||"");img.loading="lazy";img.style.maxHeight="440px";img.style.borderRadius="12px";inner.append(img)}
    const cta=safeUrl(section.cta_url);if(cta&&section.cta_label){const a=text("a",section.cta_label,"btn btn-green");a.href=cta;inner.append(a)}
    wrap.append(inner);main?.append(wrap);
   });
  }
 }).catch(()=>{});
})();
