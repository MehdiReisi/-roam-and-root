-- Site identity, appearance, localization and SEO settings
alter table public.site_settings
 add column if not exists site_logo_url text not null default '',
 add column if not exists site_favicon_url text not null default '',
 add column if not exists primary_color text not null default '#86b817',
 add column if not exists accent_color text not null default '#ffc107',
 add column if not exists default_language text not null default 'en',
 add column if not exists seo_title text not null default '',
 add column if not exists seo_description text not null default '',
 add column if not exists business_legal_name text not null default '',
 add column if not exists timezone text not null default 'UTC';
