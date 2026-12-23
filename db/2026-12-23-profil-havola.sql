-- v1.81.0: profil havolalari va 🎭 anonim xabarlar (push'dan OLDIN ishlatiladi)
alter table users add column if not exists links text, add column if not exists anon_off boolean not null default false;
create table if not exists anon_msgs (
  id bigint generated always as identity primary key,
  to_id bigint not null references users(id) on delete cascade,
  from_id bigint not null references users(id) on delete cascade, -- faqat moderatsiya uchun, oluvchiga berilmaydi
  body text not null check (char_length(body) between 1 and 400),
  answer text check (char_length(answer) <= 600),
  created_at timestamptz not null default now(), answered_at timestamptz,
  is_read boolean not null default false, gone boolean not null default false, sender_gone boolean not null default false, reported boolean not null default false
);
create index if not exists anon_to on anon_msgs (to_id, id desc);
create index if not exists anon_from on anon_msgs (from_id, id desc);
create table if not exists anon_mutes (owner_id bigint not null references users(id) on delete cascade, muted_id bigint not null references users(id) on delete cascade, primary key (owner_id, muted_id));
create index if not exists anon_mutes_m on anon_mutes (muted_id);
alter table anon_msgs enable row level security;
alter table anon_mutes enable row level security;
