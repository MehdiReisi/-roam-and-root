-- Roam & Root database schema snapshot
-- Generated from the live Supabase project on 2026-12-12.
-- No service-role keys, passwords, user rows or private credentials are included.
-- Apply only to a new/empty Supabase project after reviewing the target project.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'staff' check (role in ('owner','admin','staff')),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tours (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  short_description text not null default '',
  full_description text not null default '',
  start_date date not null,
  end_date date not null,
  duration_days integer not null check (duration_days between 1 and 365),
  capacity integer not null check (capacity between 1 and 1000),
  booked_seats integer not null default 0 check (booked_seats >= 0),
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'USD',
  category text not null default 'general',
  image_urls text[] not null default '{}',
  payment_method text not null default 'contact',
  status text not null default 'draft' check (status in ('draft','published','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tours_dates_valid check (end_date >= start_date),
  constraint tours_capacity_valid check (booked_seats <= capacity)
);
create index if not exists tours_public_dates_idx on public.tours(status,start_date,end_date);
create index if not exists tours_category_idx on public.tours(category);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references public.tours(id) on delete restrict,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  seats integer not null check (seats between 1 and 1000),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  currency text not null,
  message text not null default '',
  attachment_path text,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','refunded')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  payment_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_tour_idx on public.bookings(tour_id,created_at desc);
create index if not exists bookings_status_idx on public.bookings(status,payment_status);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id=1),
  site_name text not null default 'Roam & Root',
  contact_email text not null default '',
  contact_phone text not null default '',
  whatsapp text not null default '',
  instagram text not null default '',
  facebook text not null default '',
  written_address text not null default '',
  map_embed_url text not null default '',
  default_currency text not null default 'USD',
  default_payment_method text not null default 'contact',
  updated_at timestamptz not null default now()
);
insert into public.site_settings(id) values(1) on conflict(id) do nothing;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  destination text not null default '',
  message text not null default '',
  status text not null default 'new' check(status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
create index if not exists leads_created_idx on public.leads(created_at desc);

create or replace function private.is_active_admin()
returns boolean language sql stable security definer
set search_path=public,pg_temp
as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin') and p.status='active');
$$;
create or replace function private.is_active_owner()
returns boolean language sql stable security definer
set search_path=public,pg_temp
as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='owner' and p.status='active');
$$;
create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer
set search_path=public,pg_temp
as $$
begin
 insert into public.profiles(id,display_name,role,status)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(coalesce(new.email,''),'@',1)),'staff','active')
 on conflict(id) do nothing;
 return new;
end;
$$;
revoke all on function private.is_active_admin() from public,anon,authenticated;
revoke all on function private.is_active_owner() from public,anon,authenticated;
revoke all on function private.handle_new_auth_user() from public,anon,authenticated;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.is_active_owner() to authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure private.handle_new_auth_user();

create or replace function public.create_public_booking(
 p_tour_id uuid,p_customer_name text,p_customer_email text,p_customer_phone text,p_seats integer,p_message text default ''
) returns jsonb language plpgsql security definer
set search_path=public,pg_temp
as $$
declare v_tour public.tours%rowtype;v_booking_id uuid;v_total numeric(14,2);
begin
 if p_seats is null or p_seats<1 or p_seats>1000 then raise exception 'Invalid seat count';end if;
 if length(trim(coalesce(p_customer_name,'')))<2 or length(trim(coalesce(p_customer_name,'')))>120 then raise exception 'Please provide a valid name';end if;
 if length(trim(coalesce(p_customer_email,'')))<5 or length(trim(p_customer_email))>254 or position('@' in p_customer_email)<2 then raise exception 'Please provide a valid email';end if;
 if length(coalesce(p_customer_phone,''))>40 or length(coalesce(p_message,''))>5000 then raise exception 'Input is too long';end if;
 select * into v_tour from public.tours where id=p_tour_id and status='published' for update;
 if not found then raise exception 'Tour is not available';end if;
 if v_tour.end_date<current_date then raise exception 'Tour has already ended';end if;
 if v_tour.booked_seats+p_seats>v_tour.capacity then raise exception 'Not enough seats remaining';end if;
 v_total:=v_tour.price*p_seats;
 insert into public.bookings(tour_id,customer_name,customer_email,customer_phone,seats,total_amount,currency,message)
 values(v_tour.id,trim(p_customer_name),lower(trim(p_customer_email)),coalesce(trim(p_customer_phone),''),p_seats,v_total,v_tour.currency,coalesce(p_message,''))
 returning id into v_booking_id;
 update public.tours set booked_seats=booked_seats+p_seats,updated_at=now() where id=v_tour.id;
 return jsonb_build_object('booking_id',v_booking_id,'total_amount',v_total,'currency',v_tour.currency,'seats',p_seats,'remaining_seats',v_tour.capacity-v_tour.booked_seats-p_seats,'payment_status','unpaid');
end;
$$;
revoke all on function public.create_public_booking(uuid,text,text,text,integer,text) from public,authenticated;
grant execute on function public.create_public_booking(uuid,text,text,text,integer,text) to anon;

create or replace function public.set_booking_status(
 p_booking_id uuid,p_status text,p_payment_status text default null,p_payment_reference text default null
) returns jsonb language plpgsql security invoker
set search_path=public,private,pg_temp
as $$
declare v_booking public.bookings%rowtype;
begin
 if not private.is_active_admin() then raise exception 'Not authorized';end if;
 if p_status not in ('pending','confirmed','cancelled','refunded') then raise exception 'Invalid booking status';end if;
 if p_payment_status is not null and p_payment_status not in ('unpaid','pending','paid','failed','refunded') then raise exception 'Invalid payment status';end if;
 select * into v_booking from public.bookings where id=p_booking_id for update;
 if not found then raise exception 'Booking not found';end if;
 if v_booking.status not in ('cancelled','refunded') and p_status in ('cancelled','refunded') then
  update public.tours set booked_seats=greatest(0,booked_seats-v_booking.seats),updated_at=now() where id=v_booking.tour_id;
 elsif v_booking.status in ('cancelled','refunded') and p_status in ('pending','confirmed') then
  update public.tours set booked_seats=booked_seats+v_booking.seats,updated_at=now() where id=v_booking.tour_id and booked_seats+v_booking.seats<=capacity;
  if not found then raise exception 'Not enough seats to reactivate this booking';end if;
 end if;
 update public.bookings set status=p_status,payment_status=coalesce(p_payment_status,payment_status),payment_reference=coalesce(p_payment_reference,payment_reference),updated_at=now() where id=p_booking_id;
 return jsonb_build_object('success',true,'booking_id',p_booking_id,'status',p_status);
end;
$$;
revoke all on function public.set_booking_status(uuid,text,text,text) from public,anon;
grant execute on function public.set_booking_status(uuid,text,text,text) to authenticated;

alter table public.profiles enable row level security;
alter table public.tours enable row level security;
alter table public.bookings enable row level security;
alter table public.site_settings enable row level security;
alter table public.leads enable row level security;

drop policy if exists profiles_read_self_or_owner on public.profiles;
create policy profiles_read_self_or_owner on public.profiles for select to authenticated
using(id=(select auth.uid()) or private.is_active_owner());
drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert on public.profiles for insert to authenticated with check(private.is_active_owner());
drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles for update to authenticated using(private.is_active_owner()) with check(private.is_active_owner());
drop policy if exists profiles_owner_delete on public.profiles;
create policy profiles_owner_delete on public.profiles for delete to authenticated using(private.is_active_owner());

drop policy if exists tours_public_read on public.tours;
create policy tours_public_read on public.tours for select to anon using(status='published');
drop policy if exists tours_admin_read on public.tours;
create policy tours_admin_read on public.tours for select to authenticated using(private.is_active_admin());
drop policy if exists tours_admin_insert on public.tours;
create policy tours_admin_insert on public.tours for insert to authenticated with check(private.is_active_admin());
drop policy if exists tours_admin_update on public.tours;
create policy tours_admin_update on public.tours for update to authenticated using(private.is_active_admin()) with check(private.is_active_admin());
drop policy if exists tours_admin_delete on public.tours;
create policy tours_admin_delete on public.tours for delete to authenticated using(private.is_active_admin());

drop policy if exists bookings_admin_read on public.bookings;
create policy bookings_admin_read on public.bookings for select to authenticated using(private.is_active_admin());
drop policy if exists bookings_admin_update on public.bookings;
create policy bookings_admin_update on public.bookings for update to authenticated using(private.is_active_admin()) with check(private.is_active_admin());

drop policy if exists settings_public_read on public.site_settings;
create policy settings_public_read on public.site_settings for select to anon,authenticated using(true);
drop policy if exists settings_admin_insert on public.site_settings;
create policy settings_admin_insert on public.site_settings for insert to authenticated with check(private.is_active_admin());
drop policy if exists settings_admin_update on public.site_settings;
create policy settings_admin_update on public.site_settings for update to authenticated using(private.is_active_admin()) with check(private.is_active_admin());
drop policy if exists settings_admin_delete on public.site_settings;
create policy settings_admin_delete on public.site_settings for delete to authenticated using(private.is_active_admin());

drop policy if exists leads_public_insert on public.leads;
create policy leads_public_insert on public.leads for insert to anon,authenticated
with check(length(trim(customer_name)) between 2 and 120 and length(trim(customer_email)) between 5 and 254 and position('@' in customer_email)>1 and length(message)<=5000);
drop policy if exists leads_admin_read on public.leads;
create policy leads_admin_read on public.leads for select to authenticated using(private.is_active_admin());
drop policy if exists leads_admin_update on public.leads;
create policy leads_admin_update on public.leads for update to authenticated using(private.is_active_admin()) with check(private.is_active_admin());

revoke all on public.bookings from anon,authenticated;
grant select,update on public.bookings to authenticated;
grant select on public.tours,public.site_settings to anon,authenticated;
grant insert,update,delete on public.tours,public.site_settings to authenticated;
grant select,insert,update,delete on public.profiles to authenticated;
grant insert on public.leads to anon,authenticated;
grant select,update on public.leads to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('tour-images','tour-images',true,5242880,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists tour_images_public_read on storage.objects;
create policy tour_images_public_read on storage.objects for select to anon,authenticated using(bucket_id='tour-images');
drop policy if exists tour_images_admin_insert on storage.objects;
create policy tour_images_admin_insert on storage.objects for insert to authenticated with check(bucket_id='tour-images' and private.is_active_admin());
drop policy if exists tour_images_admin_update on storage.objects;
create policy tour_images_admin_update on storage.objects for update to authenticated using(bucket_id='tour-images' and private.is_active_admin()) with check(bucket_id='tour-images' and private.is_active_admin());
drop policy if exists tour_images_admin_delete on storage.objects;
create policy tour_images_admin_delete on storage.objects for delete to authenticated using(bucket_id='tour-images' and private.is_active_admin());
