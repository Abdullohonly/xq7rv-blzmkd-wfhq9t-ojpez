-- Guruh adminlari va Juft lahza (push'dan OLDIN ishlatiladi)
alter table chat_members add column if not exists is_admin boolean not null default false;
alter table messages add column if not exists jl jsonb;
alter table posts add column if not exists co_id bigint; -- Juft lahza lentada: hamkor muallif
