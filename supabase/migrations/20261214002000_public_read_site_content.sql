-- Public can read published CMS pages and public translation strings.
drop policy if exists site_pages_public_read on public.site_pages;
create policy site_pages_public_read on public.site_pages for select to anon,authenticated using (is_published=true);
drop policy if exists site_translations_public_read on public.site_translations;
create policy site_translations_public_read on public.site_translations for select to anon,authenticated using (true);
grant select on public.site_pages, public.site_translations to anon, authenticated;
