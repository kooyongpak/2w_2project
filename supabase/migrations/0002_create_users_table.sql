-- Migration: create users table for authentication
-- Ensures pgcrypto available for gen_random_uuid
create extension if not exists "pgcrypto";

-- Create users table
create table if not exists public.users (
  user_id uuid primary key default gen_random_uuid(),
  email varchar(255) unique not null,
  nickname varchar(50) unique not null,
  phone_number varchar(20) unique not null,
  password_hash varchar(255) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is 'User accounts for the chat room service';
comment on column public.users.user_id is 'Unique user identifier';
comment on column public.users.email is 'User email address (unique)';
comment on column public.users.nickname is 'User nickname (unique, 2-50 characters)';
comment on column public.users.phone_number is 'User phone number (unique)';
comment on column public.users.password_hash is 'Hashed password using bcrypt';

-- Create indexes for performance
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_users_nickname on public.users(nickname);
create index if not exists idx_users_phone_number on public.users(phone_number);

-- Create updated_at trigger
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language 'plpgsql';

create trigger update_users_updated_at
before update on public.users
for each row
execute function update_updated_at_column();

-- Disable RLS (as per project guidelines)
alter table if exists public.users disable row level security;
