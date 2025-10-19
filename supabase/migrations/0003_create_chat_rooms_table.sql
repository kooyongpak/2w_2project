-- Migration: create chat_rooms table
-- Ensures pgcrypto available for gen_random_uuid
create extension if not exists "pgcrypto";

-- Create chat_rooms table
create table if not exists public.chat_rooms (
  room_id uuid primary key default gen_random_uuid(),
  room_name varchar(100) unique not null,
  creator_id uuid not null references public.users(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.chat_rooms is 'Chat rooms for the chat service';
comment on column public.chat_rooms.room_id is 'Unique room identifier';
comment on column public.chat_rooms.room_name is 'Room name (unique, 2-100 characters)';
comment on column public.chat_rooms.creator_id is 'User ID who created this room';

-- Create indexes for performance
create index if not exists idx_chat_rooms_creator_id on public.chat_rooms(creator_id);
create index if not exists idx_chat_rooms_created_at on public.chat_rooms(created_at desc);

-- Create updated_at trigger
create trigger update_chat_rooms_updated_at
before update on public.chat_rooms
for each row
execute function update_updated_at_column();

-- Disable RLS (as per project guidelines)
alter table if exists public.chat_rooms disable row level security;
