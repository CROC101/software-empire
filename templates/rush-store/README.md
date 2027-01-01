# RUSH

ร้านเสื้อผ้าสตรีตแวร์ เลือกชิ้น จัดชุด ดูคลิป ใส่ตะกร้า ถึงหน้าสั่งซื้อ

A crocwork template with its own brand. Live preview: the Templates page of the crocwork Design Registry.

RUSH is a made-up shop. Payment, orders and live shopping are simulated, and everything a visitor
does stays in their own browser. Where the pictures, clips and fonts come from: ASSETS.md.

## Run it

```sh
pnpm install
pnpm dev
pnpm test
```

`pnpm build` writes a static site to `out/`. Set `TEMPLATE_BASE=/some/path` before the build to
serve it under a sub-path (that is how the preview runs under `/tpl/rush-store`).
