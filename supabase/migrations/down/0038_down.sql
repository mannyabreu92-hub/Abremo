-- Undo 0038 (the email design): the weekly email and instant alerts go back to their 0025 / 0037 HTML.
-- Subjects, links and unsubscribe links are the same either way.
create or replace function public.digest_email(p_data jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; h text := ''; t text := ''; x jsonb; n int;
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token;
  li text := '<li style="margin:0 0 10px">';
begin
  n := jsonb_array_length(p_data->'works');
  if n > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">New from artists you follow</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'NEW FROM ARTISTS YOU FOLLOW\n';
    for x in select value from jsonb_array_elements(p_data->'works') loop
      h := h || li || '<a href="' || site || '/art/' || html_esc(x->>'id') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a> by ' || html_esc(x->>'artist') || '</li>';
      t := t || '- ' || (x->>'title') || ' by ' || (x->>'artist') || ': ' || site || '/art/' || (x->>'id') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  if jsonb_array_length(p_data->'auctions') > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">Auctions ending this week (test mode)</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'\nAUCTIONS ENDING THIS WEEK (TEST MODE)\n';
    for x in select value from jsonb_array_elements(p_data->'auctions') loop
      h := h || li || '<a href="' || site || '/#auction/' || html_esc(x->>'id') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a> ends ' ||
        to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC' ||
        case when (x->>'leading')::boolean then '. You’re the highest bidder.' when (x->>'bid')::boolean then '. You’ve been outbid.' else '. A work you treasured.' end || '</li>';
      t := t || '- ' || (x->>'title') || ' ends ' || to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC: ' || site || '/#auction/' || (x->>'id') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  if jsonb_array_length(p_data->'saved') > 0 then
    h := h || '<h2 style="font:400 20px Georgia,serif;margin:24px 0 10px">Works you treasured</h2><ul style="padding-left:18px;margin:0">';
    t := t || E'\nWORKS YOU TREASURED\n';
    for x in select value from jsonb_array_elements(p_data->'saved') loop
      h := h || li || '<a href="' || site || '/#' || html_esc(x->>'link') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a></li>';
      t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
    end loop;
    h := h || '</ul>';
  end if;
  return jsonb_build_object(
    'subject', case when n > 0 then 'Your week on Abremi: ' || n || ' new work' || case when n = 1 then '' else 's' end else 'Your week on Abremi' end,
    'html', '<!doctype html><html><body style="margin:0;background:#f6f3ee"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font:15px/1.55 Helvetica,Arial,sans-serif;color:#1b1b1b">'
      || '<p style="letter-spacing:.18em;font-size:12px;color:#8a6420;margin:0">ABREMI</p>'
      || '<h1 style="font:400 26px Georgia,serif;margin:6px 0 0">Your week in art</h1>' || h
      || '<p style="margin:28px 0 0"><a href="' || site || '/" style="display:inline-block;padding:11px 20px;border-radius:999px;background:#1b1b1b;color:#fff;text-decoration:none">Open Abremi</a></p>'
      || '<p style="margin:28px 0 0;font-size:12px;color:#777">You get this because you turned on the weekly email in Abremi. '
      || '<a href="' || unsub || '" style="color:#777">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#777">Alert settings</a></p>'
      || '</div></body></html>',
    'text', E'Your week in art on Abremi\n\n' || t || E'\nOpen Abremi: ' || site || E'/\n\nYou get this because you turned on the weekly email. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.digest_email(jsonb, uuid) from public, anon, authenticated;

create or replace function public.instant_email(p_items jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; h text := ''; t text := ''; x jsonb; n int := jsonb_array_length(p_items);
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token || '&k=instant';
begin
  for x in select value from jsonb_array_elements(p_items) loop
    h := h || '<li style="margin:0 0 10px"><a href="' || site || '/#' || html_esc(x->>'link') || '" style="color:#8a6420">' || html_esc(x->>'title') || '</a></li>';
    t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
  end loop;
  return jsonb_build_object(
    'subject', case when n = 1 then p_items->0->>'title' else n || ' new alerts on Abremi' end,
    'html', '<!doctype html><html><body style="margin:0;background:#f6f3ee"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font:15px/1.55 Helvetica,Arial,sans-serif;color:#1b1b1b">'
      || '<p style="letter-spacing:.18em;font-size:12px;color:#8a6420;margin:0">ABREMI</p>'
      || '<h1 style="font:400 24px Georgia,serif;margin:6px 0 14px">Just now</h1><ul style="padding-left:18px;margin:0">' || h || '</ul>'
      || '<p style="margin:28px 0 0;font-size:12px;color:#777">You get these because you turned on instant email alerts in Abremi. '
      || '<a href="' || unsub || '" style="color:#777">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#777">Alert settings</a></p>'
      || '</div></body></html>',
    'text', E'Just now on Abremi\n\n' || t || E'\nYou get these because you turned on instant email alerts. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.instant_email(jsonb, uuid) from public, anon, authenticated;

drop function if exists public.email_frame(text, text, text, text, text, text, text);
drop function if exists public.email_section(text, text);
drop function if exists public.email_item(text, text, text);
