-- Cette fonction synchronise automatiquement auth.users avec public.users
-- a chaque nouvelle inscription, meme si l'email n'est pas confirme.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, username, avatar_url, bio)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'username', substring(new.email from '(.*)@')),
    new.raw_user_meta_data->>'avatar_url',
    'Disponible pour chatter sur SocialKid.'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger qui s'active APRES l'insertion dans auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
