(()=> {
 const locales=[["fa","فارسی"],["en","English"],["ja","日本語"],["ko","한국어"],["ar","العربية"],["hi","हिन्दी"],["es","Español"],["fr","Français"],["ru","Русский"],["sv","Svenska"],["zh","中文"],["de","Deutsch"],["he","עברית"]];
 const nav={
  fa:["خانه","تورهای سفر","مقصدها","تجربه‌ها","راهنمای سفر","تماس","رزرو سفر"],
  en:["Home","Tours","Destinations","Experiences","Travel guide","Contact","Book a trip"],
  ja:["ホーム","ツアー","目的地","体験","旅行ガイド","お問い合わせ","旅行を予約"],
  ko:["홈","투어","여행지","체험","여행 가이드","문의","여행 예약"],
  ar:["الرئيسية","الجولات","الوجهات","التجارب","دليل السفر","اتصل بنا","احجز رحلة"],
  hi:["होम","टूर","गंतव्य","अनुभव","यात्रा गाइड","संपर्क","यात्रा बुक करें"],
  es:["Inicio","Tours","Destinos","Experiencias","Guía de viaje","Contacto","Reservar viaje"],
  fr:["Accueil","Circuits","Destinations","Expériences","Guide de voyage","Contact","Réserver"],
  ru:["Главная","Туры","Направления","Впечатления","Путеводитель","Контакты","Забронировать"],
  sv:["Hem","Resor","Resmål","Upplevelser","Reseguide","Kontakt","Boka resa"],
  zh:["首页","旅行团","目的地","体验","旅行指南","联系","预订旅行"],
  de:["Startseite","Touren","Reiseziele","Erlebnisse","Reiseführer","Kontakt","Reise buchen"],
  he:["בית","סיורים","יעדים","חוויות","מדריך טיולים","צור קשר","הזמן טיול"]
 };
 const cfg=window.ROAM_ROOT_CONFIG||{},db=window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey):null;
 const get=()=>localStorage.getItem("roam-root-language")||"en";
 const keyFor=a=>{const h=(a.getAttribute("href")||"").toLowerCase();if(h.includes("admin"))return null;if(h.includes("destinations"))return 2;if(h.includes("experiences"))return 3;if(h.includes("journal"))return 4;if(h.includes("about")||h.includes("#contact"))return 5;if(h.includes("tours"))return 1;return 0};
 async function apply(code){
  const lang=locales.some(x=>x[0]===code)?code:"en";document.documentElement.lang=lang;document.documentElement.dir=["fa","ar","he"].includes(lang)?"rtl":"ltr";
  const labels=nav[lang]||nav.en;
  document.querySelectorAll(".navlinks a").forEach(a=>{const i=keyFor(a);if(i!==null&&a.textContent.trim()){a.dataset.i18n=["nav.home","nav.tours","nav.destinations","nav.experiences","nav.guide","nav.contact"][i];a.textContent=labels[i]}});
  const cta=document.querySelector(".nav-cta");if(cta){cta.dataset.i18n="nav.book";cta.textContent=labels[6]+" ↗"}
  let map={};if(db){const {data}=await db.from("site_translations").select("translation_key,translated_value").eq("language_code",lang).limit(1000);(data||[]).forEach(x=>map[x.translation_key]=x.translated_value)}
  document.querySelectorAll("[data-i18n]").forEach(el=>{const v=map[el.dataset.i18n];if(v)el.textContent=v});
  const sel=document.querySelector("#site-language-select");if(sel)sel.value=lang;
 }
 function mount(){
  const navEl=document.querySelector(".nav");if(!navEl||document.querySelector("#site-language-select"))return;
  const wrap=document.createElement("label");wrap.className="site-language-control";wrap.setAttribute("aria-label","Website language");
  const select=document.createElement("select");select.id="site-language-select";select.setAttribute("aria-label","Website language");
  locales.forEach(([v,n])=>{const o=document.createElement("option");o.value=v;o.textContent=n;select.append(o)});
  select.addEventListener("change",()=>{localStorage.setItem("roam-root-language",select.value);apply(select.value)});
  wrap.append(select);navEl.append(wrap);
  const st=document.createElement("style");st.textContent='.site-language-control select{border:1px solid #dce1dc;border-radius:8px;padding:8px 9px;background:#fff;color:inherit;font:inherit;max-width:120px}.site-language-control{display:inline-flex;align-items:center;margin-inline-start:8px}@media(max-width:760px){.site-language-control{margin:8px 0}}';document.head.append(st);
 }
 mount();if(localStorage.getItem("roam-root-language"))apply(get());else if(db)db.from("site_settings").select("default_language").eq("id",1).maybeSingle().then(({data})=>apply(data?.default_language||"en"));else apply("en");
})();
