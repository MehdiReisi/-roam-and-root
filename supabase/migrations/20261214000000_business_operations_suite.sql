-- Roam & Root business operations suite
-- Applied to project yxkkqmpmbntftvjkinpt on 2026-12-14.
create table if not exists public.crm_contacts (
 id uuid primary key default gen_random_uuid(), full_name text not null, email text not null default '', phone text not null default '', company text not null default '',
 contact_type text not null default 'customer' check(contact_type in ('customer','lead','supplier','partner')),
 source text not null default '', status text not null default 'active' check(status in ('active','inactive','archived')), notes text not null default '', tags text[] not null default '{}',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists crm_contacts_email_idx on public.crm_contacts(lower(email));
create index if not exists crm_contacts_type_idx on public.crm_contacts(contact_type,status);
create table if not exists public.business_projects (
 id uuid primary key default gen_random_uuid(), name text not null, client_id uuid references public.crm_contacts(id) on delete set null, project_type text not null default 'internal',
 description text not null default '', status text not null default 'planned' check(status in ('planned','active','on_hold','completed','cancelled')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')), start_date date, due_date date, budget numeric(14,2) not null default 0 check(budget>=0),
 currency text not null default 'USD', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists business_projects_status_idx on public.business_projects(status,due_date);
create table if not exists public.business_tasks (
 id uuid primary key default gen_random_uuid(), project_id uuid references public.business_projects(id) on delete set null, title text not null, description text not null default '',
 assigned_to uuid references public.profiles(id) on delete set null, status text not null default 'todo' check(status in ('todo','in_progress','blocked','done')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')), due_date date, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists business_tasks_due_idx on public.business_tasks(status,due_date);
create table if not exists public.business_invoices (
 id uuid primary key default gen_random_uuid(), invoice_number text not null unique, contact_id uuid references public.crm_contacts(id) on delete set null, project_id uuid references public.business_projects(id) on delete set null,
 issue_date date not null default current_date, due_date date, subtotal numeric(14,2) not null default 0 check(subtotal>=0), tax numeric(14,2) not null default 0 check(tax>=0),
 total numeric(14,2) not null default 0 check(total>=0), currency text not null default 'USD', status text not null default 'draft' check(status in ('draft','sent','partially_paid','paid','overdue','cancelled')),
 payment_method text not null default '', payment_reference text not null default '', notes text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists business_invoices_status_idx on public.business_invoices(status,due_date);
create table if not exists public.business_invoice_items (
 id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.business_invoices(id) on delete cascade, description text not null, quantity numeric(12,2) not null default 1 check(quantity>0),
 unit_price numeric(14,2) not null default 0 check(unit_price>=0), line_total numeric(14,2) not null default 0 check(line_total>=0)
);
create table if not exists public.business_expenses (
 id uuid primary key default gen_random_uuid(), title text not null, category text not null default 'general', vendor_id uuid references public.crm_contacts(id) on delete set null,
 amount numeric(14,2) not null check(amount>=0), currency text not null default 'USD', expense_date date not null default current_date, payment_method text not null default '',
 reference text not null default '', notes text not null default '', created_at timestamptz not null default now()
);
create index if not exists business_expenses_date_idx on public.business_expenses(expense_date desc);
create table if not exists public.business_assets (
 id uuid primary key default gen_random_uuid(), name text not null, asset_type text not null default 'file', storage_path text not null default '', public_url text not null default '',
 mime_type text not null default '', size_bytes bigint not null default 0 check(size_bytes>=0), tags text[] not null default '{}', notes text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.business_vendors (
 id uuid primary key default gen_random_uuid(), name text not null, service_type text not null default '', email text not null default '', phone text not null default '', website text not null default '',
 address text not null default '', notes text not null default '', status text not null default 'active' check(status in ('active','inactive')), created_at timestamptz not null default now()
);
create table if not exists public.site_pages (
 id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, page_type text not null default 'custom', content jsonb not null default '{}'::jsonb,
 seo_title text not null default '', seo_description text not null default '', is_published boolean not null default false, sort_order integer not null default 0, updated_at timestamptz not null default now()
);
create table if not exists public.site_translations (
 id uuid primary key default gen_random_uuid(), language_code text not null, translation_key text not null, translated_value text not null default '', updated_at timestamptz not null default now(),
 unique(language_code,translation_key)
);
create table if not exists public.business_activity_log (
 id bigint generated always as identity primary key, actor_id uuid references public.profiles(id) on delete set null, action text not null, entity_type text not null, entity_id text not null default '', summary text not null default '', created_at timestamptz not null default now()
);
create index if not exists business_activity_log_created_idx on public.business_activity_log(created_at desc);
do $$
declare t text;
begin
 foreach t in array array['crm_contacts','business_projects','business_tasks','business_invoices','business_invoice_items','business_expenses','business_assets','business_vendors','site_pages','site_translations','business_activity_log'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using ((select private.is_active_admin())) with check ((select private.is_active_admin()))',t||'_admin_all',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;
grant usage, select on sequence public.business_activity_log_id_seq to authenticated;

insert into public.site_translations(language_code,translation_key,translated_value) values
('fa','nav.home','خانه'),
('fa','nav.tours','تورهای سفر'),
('fa','nav.destinations','مقصدها'),
('fa','nav.experiences','تجربه‌ها'),
('fa','nav.guide','راهنمای سفر'),
('fa','nav.contact','تماس'),
('fa','nav.book','رزرو سفر'),
('en','nav.home','Home'),
('en','nav.tours','Tours'),
('en','nav.destinations','Destinations'),
('en','nav.experiences','Experiences'),
('en','nav.guide','Travel guide'),
('en','nav.contact','Contact'),
('en','nav.book','Book a trip'),
('ja','nav.home','ホーム'),
('ja','nav.tours','ツアー'),
('ja','nav.destinations','目的地'),
('ja','nav.experiences','体験'),
('ja','nav.guide','旅行ガイド'),
('ja','nav.contact','お問い合わせ'),
('ja','nav.book','旅行を予約'),
('ko','nav.home','홈'),
('ko','nav.tours','투어'),
('ko','nav.destinations','여행지'),
('ko','nav.experiences','체험'),
('ko','nav.guide','여행 가이드'),
('ko','nav.contact','문의'),
('ko','nav.book','여행 예약'),
('ar','nav.home','الرئيسية'),
('ar','nav.tours','الجولات'),
('ar','nav.destinations','الوجهات'),
('ar','nav.experiences','التجارب'),
('ar','nav.guide','دليل السفر'),
('ar','nav.contact','اتصل بنا'),
('ar','nav.book','احجز رحلة'),
('hi','nav.home','होम'),
('hi','nav.tours','टूर'),
('hi','nav.destinations','गंतव्य'),
('hi','nav.experiences','अनुभव'),
('hi','nav.guide','यात्रा गाइड'),
('hi','nav.contact','संपर्क'),
('hi','nav.book','यात्रा बुक करें'),
('es','nav.home','Inicio'),
('es','nav.tours','Tours'),
('es','nav.destinations','Destinos'),
('es','nav.experiences','Experiencias'),
('es','nav.guide','Guía de viaje'),
('es','nav.contact','Contacto'),
('es','nav.book','Reservar viaje'),
('fr','nav.home','Accueil'),
('fr','nav.tours','Circuits'),
('fr','nav.destinations','Destinations'),
('fr','nav.experiences','Expériences'),
('fr','nav.guide','Guide de voyage'),
('fr','nav.contact','Contact'),
('fr','nav.book','Réserver'),
('ru','nav.home','Главная'),
('ru','nav.tours','Туры'),
('ru','nav.destinations','Направления'),
('ru','nav.experiences','Впечатления'),
('ru','nav.guide','Путеводитель'),
('ru','nav.contact','Контакты'),
('ru','nav.book','Забронировать'),
('sv','nav.home','Hem'),
('sv','nav.tours','Resor'),
('sv','nav.destinations','Resmål'),
('sv','nav.experiences','Upplevelser'),
('sv','nav.guide','Reseguide'),
('sv','nav.contact','Kontakt'),
('sv','nav.book','Boka resa'),
('zh','nav.home','首页'),
('zh','nav.tours','旅行团'),
('zh','nav.destinations','目的地'),
('zh','nav.experiences','体验'),
('zh','nav.guide','旅行指南'),
('zh','nav.contact','联系'),
('zh','nav.book','预订旅行'),
('de','nav.home','Startseite'),
('de','nav.tours','Touren'),
('de','nav.destinations','Reiseziele'),
('de','nav.experiences','Erlebnisse'),
('de','nav.guide','Reiseführer'),
('de','nav.contact','Kontakt'),
('de','nav.book','Reise buchen'),
('he','nav.home','בית'),
('he','nav.tours','סיורים'),
('he','nav.destinations','יעדים'),
('he','nav.experiences','חוויות'),
('he','nav.guide','מדריך טיולים'),
('he','nav.contact','צור קשר'),
('he','nav.book','הזמן טיול')
on conflict(language_code,translation_key) do update set translated_value=excluded.translated_value,updated_at=now();
