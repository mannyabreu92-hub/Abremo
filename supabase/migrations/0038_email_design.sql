-- 0038: The emails in the gallery-night design. The weekly email (0025) and instant email alerts
-- (0037) share one frame: ink background, the painted mark and ABREMI at the top, serif titles,
-- brass small-caps labels, a bone button and hairline rules, matching the site.
--  - Same subjects, same links, same plain-text versions, same unsubscribe links. Only the HTML changes.
--  - Titles fall back to Georgia where the mail app can't load Fraunces (Gmail, Outlook).
--  - Changes no data and no permissions. Undo with supabase/migrations/down/0038_down.sql.

-- One row of a list: a linked title, and an optional line beneath (both escaped here).
create or replace function public.email_item(p_href text, p_title text, p_meta text default null) returns text
language plpgsql immutable set search_path = public as $$
begin
  return '<tr><td style="padding:16px 0;border-top:1px solid #2a241b;">'
    || '<a href="' || html_esc(p_href) || '" style="font-family:Fraunces,Georgia,''Times New Roman'',serif;font-size:19px;line-height:1.3;color:#F5F0E6;text-decoration:none;">' || html_esc(p_title) || '</a>'
    || case when coalesce(p_meta, '') <> '' then '<div style="margin-top:4px;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#948C80;">' || html_esc(p_meta) || '</div>' else '' end
    || '</td></tr>';
end $$;
revoke all on function public.email_item(text, text, text) from public, anon, authenticated;

-- A section: a brass small-caps label over a list of email_item rows.
create or replace function public.email_section(p_label text, p_rows text) returns text
language plpgsql immutable set search_path = public as $$
begin
  return '<tr><td style="padding:34px 0 10px;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#C6A15B;">' || html_esc(p_label) || '</td></tr>'
    || '<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' || p_rows
    || '<tr><td style="border-top:1px solid #2a241b;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr>';
end $$;
revoke all on function public.email_section(text, text) from public, anon, authenticated;

-- The frame every email shares. p_body and p_foot are HTML built from escaped parts.
create or replace function public.email_frame(p_preheader text, p_eyebrow text, p_title text, p_body text,
  p_button_label text, p_button_href text, p_foot text) returns text
language plpgsql immutable set search_path = public as $$
begin
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    || '<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">'
    || '<style>@font-face{font-family:Fraunces;font-weight:100 900;src:url(https://abremi.app/fonts/fraunces-latin.woff2) format(''woff2'')}'
    || 'a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}</style>'
    || '<title>' || html_esc(p_title) || '</title></head>'
    || '<body style="margin:0;padding:0;background:#060505;">'
    || '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#060505;">' || html_esc(p_preheader) || '</div>'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#060505" style="background:#060505;">'
    || '<tr><td align="center" style="padding:32px 20px 44px;">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">'
    || '<tr><td align="center" style="padding:0 0 30px;"><a href="https://abremi.app/" style="text-decoration:none;">'
    || '<img src="https://abremi.app/brand/email-header.png" width="200" height="120" alt="ABREMI" style="display:block;border:0;width:200px;height:120px;color:#F5F0E6;font-family:Georgia,serif;font-size:20px;letter-spacing:6px;"></a></td></tr>'
    || '<tr><td style="font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#C6A15B;">' || html_esc(p_eyebrow) || '</td></tr>'
    || '<tr><td style="padding:10px 0 0;font-family:Fraunces,Georgia,''Times New Roman'',serif;font-weight:300;font-size:34px;line-height:1.12;color:#F5F0E6;">' || html_esc(p_title) || '</td></tr>'
    || p_body
    || case when p_button_href is not null then
         '<tr><td style="padding:34px 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#F2EDE4" style="background:#F2EDE4;">'
         || '<a href="' || html_esc(p_button_href) || '" style="display:inline-block;padding:15px 28px;font-family:Helvetica,Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#060505;text-decoration:none;">' || html_esc(p_button_label) || '</a>'
         || '</td></tr></table></td></tr>' else '' end
    || '<tr><td style="padding:44px 0 0;"><div style="border-top:1px solid #2a241b;font-size:0;line-height:0;">&nbsp;</div></td></tr>'
    || '<tr><td style="padding:18px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#8C857A;">' || p_foot || '</td></tr>'
    || '<tr><td style="padding:14px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5f584e;">Abremi · <a href="https://abremi.app/" style="color:#5f584e;text-decoration:none;">abremi.app</a></td></tr>'
    || '</table></td></tr></table></body></html>';
end $$;
revoke all on function public.email_frame(text, text, text, text, text, text, text) from public, anon, authenticated;

-- ——— The weekly email ———
create or replace function public.digest_email(p_data jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; h text := ''; rows text; t text := ''; x jsonb; n int;
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token;
begin
  n := jsonb_array_length(p_data->'works');
  if n > 0 then
    rows := ''; t := t || E'NEW FROM ARTISTS YOU FOLLOW\n';
    for x in select value from jsonb_array_elements(p_data->'works') loop
      rows := rows || email_item(site || '/art/' || (x->>'id'), x->>'title', 'by ' || (x->>'artist'));
      t := t || '- ' || (x->>'title') || ' by ' || (x->>'artist') || ': ' || site || '/art/' || (x->>'id') || E'\n';
    end loop;
    h := h || email_section('New from artists you follow', rows);
  end if;
  if jsonb_array_length(p_data->'auctions') > 0 then
    rows := ''; t := t || E'\nAUCTIONS ENDING THIS WEEK (TEST MODE)\n';
    for x in select value from jsonb_array_elements(p_data->'auctions') loop
      rows := rows || email_item(site || '/#auction/' || (x->>'id'), x->>'title',
        'Ends ' || to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC'
        || case when (x->>'leading')::boolean then '. You’re the highest bidder.' when (x->>'bid')::boolean then '. You’ve been outbid.' else '. A work you treasured.' end);
      t := t || '- ' || (x->>'title') || ' ends ' || to_char((x->>'ends_at')::timestamptz at time zone 'UTC', 'Dy FMDD Mon, HH24:MI') || ' UTC: ' || site || '/#auction/' || (x->>'id') || E'\n';
    end loop;
    h := h || email_section('Auctions ending this week (test mode)', rows);
  end if;
  if jsonb_array_length(p_data->'saved') > 0 then
    rows := ''; t := t || E'\nWORKS YOU TREASURED\n';
    for x in select value from jsonb_array_elements(p_data->'saved') loop
      rows := rows || email_item(site || '/#' || (x->>'link'), x->>'title');
      t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
    end loop;
    h := h || email_section('Works you treasured', rows);
  end if;
  return jsonb_build_object(
    'subject', case when n > 0 then 'Your week on Abremi: ' || n || ' new work' || case when n = 1 then '' else 's' end else 'Your week on Abremi' end,
    'html', email_frame(
      case when n > 0 then n || ' new work' || case when n = 1 then '' else 's' end || ' from artists you follow.' else 'What changed this week on Abremi.' end,
      'The weekly email', 'Your week in art', h, 'Open Abremi', site || '/',
      'You get this because you turned on the weekly email in Abremi. '
      || '<a href="' || html_esc(unsub) || '" style="color:#B5AEA2;">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#B5AEA2;">Alert settings</a>'),
    'text', E'Your week in art on Abremi\n\n' || t || E'\nOpen Abremi: ' || site || E'/\n\nYou get this because you turned on the weekly email. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.digest_email(jsonb, uuid) from public, anon, authenticated;

-- ——— Instant email alerts ———
create or replace function public.instant_email(p_items jsonb, p_token uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare site text := 'https://abremi.app'; rows text := ''; t text := ''; x jsonb; n int := jsonb_array_length(p_items);
  unsub text := 'https://abremi.app/api/unsubscribe?t=' || p_token || '&k=instant';
begin
  for x in select value from jsonb_array_elements(p_items) loop
    rows := rows || email_item(site || '/#' || (x->>'link'), x->>'title');
    t := t || '- ' || (x->>'title') || ': ' || site || '/#' || (x->>'link') || E'\n';
  end loop;
  return jsonb_build_object(
    'subject', case when n = 1 then p_items->0->>'title' else n || ' new alerts on Abremi' end,
    'html', email_frame(coalesce(p_items->0->>'title', ''), 'Instant alert', 'Just now',
      email_section(case when n = 1 then 'From your alerts' else n || ' alerts' end, rows), 'Open Abremi', site || '/',
      'You get these because you turned on instant email alerts in Abremi. '
      || '<a href="' || html_esc(unsub) || '" style="color:#B5AEA2;">Unsubscribe</a> · <a href="' || site || '/#profile/alerts" style="color:#B5AEA2;">Alert settings</a>'),
    'text', E'Just now on Abremi\n\n' || t || E'\nYou get these because you turned on instant email alerts. Unsubscribe: ' || unsub || E'\n',
    'unsubscribe', unsub);
end $$;
revoke all on function public.instant_email(jsonb, uuid) from public, anon, authenticated;
