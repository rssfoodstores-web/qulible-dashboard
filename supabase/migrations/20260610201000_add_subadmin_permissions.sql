alter type public.user_role add value if not exists 'subadmin';

create table if not exists public.subadmin_permissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  section text not null,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, section),
  constraint subadmin_permissions_section_check check (
    section = any (array[
      'dashboard',
      'analytics',
      'inbox',
      'approvals',
      'promotions',
      'restaurants',
      'logistics',
      'stores',
      'categories',
      'users',
      'wallet',
      'notifications',
      'feedback',
      'support_settings',
      'referral_settings',
      'business_controls',
      'settings'
    ])
  )
);

alter table public.subadmin_permissions enable row level security;

drop policy if exists "Admins can read subadmin permissions" on public.subadmin_permissions;
create policy "Admins can read subadmin permissions"
on public.subadmin_permissions
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'::public.user_role
  )
);

drop policy if exists "Admins can manage subadmin permissions" on public.subadmin_permissions;
create policy "Admins can manage subadmin permissions"
on public.subadmin_permissions
for all
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'::public.user_role
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'::public.user_role
  )
);

drop policy if exists "Subadmins can remove their own permissions" on public.subadmin_permissions;
create policy "Subadmins can remove their own permissions"
on public.subadmin_permissions
for delete
to authenticated
using (user_id = auth.uid());

create index if not exists subadmin_permissions_section_idx on public.subadmin_permissions(section);
create index if not exists subadmin_permissions_granted_by_idx on public.subadmin_permissions(granted_by);
