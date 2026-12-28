# Vendored libraries

- `supabase.js`, `591.supabase.js`: `@supabase/supabase-js` 2.45.4, the unmodified UMD build from
  the npm package (`dist/umd/`). MIT licence: `supabase-js.LICENSE`. `591.supabase.js` is only
  used where there is no native WebSocket (never in browsers).

To update: `npm pack @supabase/supabase-js@<version>`, copy `package/dist/umd/*.js` here, and
run `npm run gen:sw`.
- `qrcode.js`: `qrcode-generator` 2.0.4 by Kazuhiko Arase, the unmodified ES module from the npm package
  (`dist/qrcode.mjs`, renamed `.js` so every server sends it as JavaScript). MIT licence (in the file’s header).
  Loaded only when someone opens an artist’s QR code.
