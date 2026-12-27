-- Chạy trong SQL Editor trên dự án mới. Thay UUID ở cuối tệp.
begin;
create schema if not exists arena_private;
revoke all on schema arena_private from public,anon,authenticated;
create table if not exists arena_private.owner(singleton boolean primary key default true check(singleton),uid uuid not null references auth.users(id));
create table if not exists arena_private.site(singleton boolean primary key default true check(singleton),rev bigint not null default 0,doc jsonb);
insert into arena_private.site default values on conflict do nothing;
create table if not exists arena_private.entries(id text primary key,season text not null,body jsonb not null,status text not null default 'pending' check(status in ('pending','approved','rejected')),created timestamptz default now(),client text);
alter table arena_private.entries enable row level security;
alter table arena_private.owner enable row level security;
alter table arena_private.site enable row level security;
revoke all on all tables in schema arena_private from public,anon,authenticated;

create or replace function public.arena_read(known bigint default -1) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('rev',rev,'site',case when rev<>known then doc end) from arena_private.site
$$;
create or replace function public.arena_admin() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from arena_private.owner where uid=auth.uid()) then raise exception 'Tài khoản không có quyền quản trị.';end if;
 return (select coalesce(jsonb_agg(body||jsonb_build_object('id',id,'status',status) order by created desc),'[]') from arena_private.entries);
end $$;
create or replace function public.arena_save(expected bigint, payload jsonb, code text default '', decision text default '') returns bigint
language plpgsql security definer set search_path='' as $$
declare n bigint;
begin
 if not exists(select from arena_private.owner where uid=auth.uid()) then raise exception 'Không có quyền quản trị.';end if;
 if jsonb_typeof(payload->'seasons') is distinct from 'array' or payload::text ~ '"(uid|contactPrivate|captain)"\s*:' then raise exception 'Dữ liệu công khai không hợp lệ.';end if;
 update arena_private.site set doc=payload,rev=rev+1 where rev=expected returning rev into n;
 if not found then raise exception 'Dữ liệu đã thay đổi. Hãy tải lại trang.';end if;
 if code<>'' then
 update arena_private.entries set status=decision where id=code and status<>'rejected' and decision in ('approved','rejected');
 if not found then raise exception 'Đơn đã thay đổi.';end if;
 end if;
 return n;
end $$;
create or replace function public.arena_join(form jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare current_site jsonb; s jsonb; p jsonb; ids text[]:='{}'; sid text:=form->>'season';
 code text:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
 ip text:=coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'cf-connecting-ip',nullif(current_setting('request.headers',true),'')::jsonb->>'x-real-ip',split_part(nullif(current_setting('request.headers',true),'')::jsonb->>'x-forwarded-for',',',1),'unknown');
begin
 if length(form::text)>115000 or not (form ?& array['name','tag','logo','captain','contact','players','season','consent']) or form->>'consent' is distinct from 'true' or coalesce(form->>'website','')<>'' then raise exception 'Đơn không hợp lệ.';end if;
 select doc into current_site from arena_private.site for update;
 select value into s from jsonb_array_elements(current_site->'seasons') where value->>'id'=sid;
 if (s->>'open') is distinct from 'true' or jsonb_array_length(s->'games')>0 or jsonb_array_length(s->'teams')>=(s->>'size')::integer then raise exception 'Đăng ký đã đóng hoặc đã đủ đội.';end if;
 if (select count(*) from arena_private.entries where client=md5(ip) and created>now()-interval '10 minutes')>=8 or (select count(*) from arena_private.entries where season=sid and status='pending')>=3*(s->>'size')::int then raise exception 'Đã nhận nhiều đơn. Vui lòng thử lại sau.';end if;
 if jsonb_typeof(form->'players') is distinct from 'array' or jsonb_array_length(form->'players') not between 5 and 7 or
 not coalesce(length(trim(form->>'name')) between 2 and 40 and length(trim(form->>'tag')) between 2 and 8 and length(trim(form->>'captain')) between 2 and 65 and length(trim(form->>'contact')) between 6 and 150 and (form->>'logo'='' or form->>'logo' ~ '^data:image/webp;base64,[a-zA-Z0-9+/]+=*$'),false)
 or exists(select from unnest(array['name','tag','captain','contact','logo']) k where jsonb_typeof(form->k) is distinct from 'string') then raise exception 'Kiểm tra thông tin đội và liên hệ.';end if;
 for p in select value from jsonb_array_elements(form->'players') loop
 if not coalesce((p->>'uid') ~ '^[0-9]{4,24}$' and length(trim(p->>'name')) between 1 and 40 and length(p->>'role')<=32,false) or exists(select from unnest(array['uid','name','role']) k where jsonb_typeof(p->k) is distinct from 'string') or p->>'uid'=any(ids) then raise exception 'Tên hoặc UID không hợp lệ, có thể bị trùng.';end if;
 ids:=array_append(ids,p->>'uid');
 end loop;
 if exists(select from arena_private.entries e where e.season=sid and status<>'rejected' and lower(regexp_replace(trim(body->>'name'),'\s+',' ','g'))=lower(regexp_replace(trim(form->>'name'),'\s+',' ','g'))) then raise exception 'Tên đội đã đăng ký trong mùa này.';end if;
 if exists(select from arena_private.entries e,jsonb_array_elements(body->'players') t where e.season=sid and status<>'rejected' and t->>'uid'=any(ids)) then raise exception 'UID đã đăng ký trong mùa này.';end if;
 insert into arena_private.entries(id,season,body,client) values(code,sid,form||jsonb_build_object('publicId',gen_random_uuid()),md5(ip));
 return code;
end $$;
revoke all on function public.arena_read(bigint),public.arena_join(jsonb),public.arena_save(bigint,jsonb,text,text),public.arena_admin() from public,anon,authenticated;
grant execute on function public.arena_read(bigint),public.arena_join(jsonb) to anon,authenticated;
grant execute on function public.arena_save(bigint,jsonb,text,text),public.arena_admin() to authenticated;
-- Dán User UID của tài khoản do bạn tạo trong Authentication > Users
insert into arena_private.owner(uid) values ('THAY_UUID_ADMIN') on conflict(singleton) do update set uid=excluded.uid;
commit;