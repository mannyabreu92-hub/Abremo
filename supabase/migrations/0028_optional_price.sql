-- 0028: Artists can publish a work without a price.
--   1. The price rule says plainly that a member's work may have no price (a check on an empty
--      price already passed; this spells it out). A price that is set is still 10 to 10,000,000.
--      "Just show it" (not for sale) and "Price on request" can have no price.
--   2. publish_artwork: a work published without a price starts as "Not for sale".
--   3. update_artwork: "Available" still needs a price.
--   Checkout already refuses works without a price (0017), so nothing without one can be bought.
-- Adds only; undo with supabase/migrations/down/0028_down.sql.

alter table public.artworks drop constraint if exists artworks_upload_valid;
alter table public.artworks add constraint artworks_upload_valid check (
  owner_id is null or (
    char_length(btrim(title)) between 1 and 60
    and category in ('oil', 'illustration', 'sculpture', 'photography', 'digital', 'street', 'ai', 'nft', 'mixed')
    and style in ('Impressionism', 'Expressionism', 'Abstract', 'Minimalism', 'Pop Art', 'Realism', 'Surrealism', 'Cubism', 'Futurism', 'Vaporwave')
    and char_length(coalesce(medium, '')) <= 80
    and year between 1900 and 2100
    and (price is null or price between 10 and 10000000)
    and width between 1 and 10000 and height between 1 and 10000
    and split_part(image_path, '/', 1) = owner_id::text
    and split_part(thumb_path, '/', 1) = owner_id::text
  )
);

create or replace function public.publish_artwork(
  p_title text, p_category text, p_style text, p_medium text, p_year integer, p_price integer,
  p_image_path text, p_thumb_path text, p_width integer, p_height integer
) returns public.artworks
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  member_artist text;
  work public.artworks;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if (select role from profiles where id = uid) is distinct from 'artist' then
    raise exception 'Switch to the Artist role to publish work' using errcode = '42501';
  end if;
  if (select count(*) from artworks a where a.owner_id = uid and a.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Daily limit reached: 20 new works per day' using errcode = 'P0001';
  end if;
  if (select count(*) from storage.objects o where o.bucket_id = 'artworks' and o.name in (p_image_path, p_thumb_path)
        and (storage.foldername(o.name))[1] = uid::text) < 2 then
    raise exception 'Upload the image before publishing' using errcode = '22023';
  end if;
  member_artist := ensure_member_artist(uid);
  insert into artworks (id, artist_id, title, base_elo, owner_id, category, style, medium, year, price,
                        image_path, thumb_path, width, height, availability)
  values ('u_' || replace(gen_random_uuid()::text, '-', ''), member_artist, btrim(p_title), 1200, uid,
          p_category, p_style, nullif(btrim(coalesce(p_medium, '')), ''), p_year, p_price,
          p_image_path, p_thumb_path, p_width, p_height,
          case when p_price is null then 'not_for_sale' end)
  returning * into work;
  return work;
end $$;

create or replace function public.update_artwork(
  p_id text, p_title text, p_category text, p_style text, p_medium text, p_year integer, p_price integer,
  p_description text, p_dimensions text, p_availability text
) returns public.artworks
language plpgsql security definer set search_path = public as $$
declare
  work public.artworks;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_price is null and coalesce(nullif(p_availability, ''), 'available') = 'available' then
    raise exception 'Set a price, or choose Price on request or Not for sale' using errcode = '22023';
  end if;
  update artworks set
    title = btrim(p_title), category = p_category, style = p_style,
    medium = nullif(btrim(coalesce(p_medium, '')), ''), year = p_year, price = p_price,
    description = nullif(btrim(coalesce(p_description, '')), ''),
    dimensions = nullif(btrim(coalesce(p_dimensions, '')), ''),
    availability = coalesce(nullif(p_availability, ''), 'available'),
    updated_at = now()
  where id = p_id and owner_id = auth.uid()
  returning * into work;
  if work.id is null then
    raise exception 'Not your artwork' using errcode = '42501';
  end if;
  return work;
end $$;
