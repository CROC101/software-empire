# BYTEBZR

หน้าร้านไอดีเกมตัวอย่าง ภาษาไทยและอังกฤษ ค้นหา กรอง เปิดรายละเอียด บันทึกรายการโปรด ใส่ตะกร้า และจำลองคำสั่งซื้อ

A crocwork template. Live preview: the Templates page of the crocwork Design Registry.

BYTEBZR is a made-up shop. All 76 listings, prices and orders are fictional, nothing is sold or
delivered, and everything a visitor does stays in their own browser. Where the pictures and fonts
come from, and what to replace before real use: ASSETS.md.

## Run it

```sh
pnpm install
pnpm dev
pnpm typecheck
pnpm test
```

`pnpm build` writes a static site to `out/`. Set `TEMPLATE_BASE=/some/path` before the build to
serve it under a sub-path (that is how the preview runs under `/tpl/bytebazaar`).

Listings are in `src/data/catalog.ts`, text in `src/data/text.ts`, shop rules in `src/lib/shop.ts`.
