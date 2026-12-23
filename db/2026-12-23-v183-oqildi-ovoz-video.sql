-- v1.83: shaxsiy chatda "O'qildi <vaqt>", ovozli xabar, post/Lahzaga video
alter table messages add column if not exists read_at timestamptz;
alter table messages add column if not exists audio jsonb;  -- {u: url, d: soniya, w: to'lqin}
alter table posts add column if not exists video jsonb;     -- {u: url, p: poster, d: soniya, w, h}
