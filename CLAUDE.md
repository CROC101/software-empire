# Software Empire — คู่มือสำหรับ Claude

Portfolio ระดับ Enterprise ของเจ้าของคนเดียว (PM + PL + AIE ในคนเดียว) จำลองโครงสร้างองค์กรแบบ CSMJU2030
แต่ไม่ใช่ MIS — เป็นชุดแอป 1 Hub + 7 ระบบย่อย บน monorepo เดียว

- สเปกเต็ม + การตัดสินใจ (ADR): [`docs/MASTER-SPEC.md`](docs/MASTER-SPEC.md)
- ตั้ง GitHub org / teams / rulesets: [`docs/GITHUB-ORG-PLAYBOOK.md`](docs/GITHUB-ORG-PLAYBOOK.md)
- ต้นแบบมาตรฐาน (อ่านอย่างเดียว): `ตัวอย่างของ PM/csmju2030-standards-main/` · `ตัวอย่างของ PM/csmju-core-hub-main/`
- โค้ดเดิมที่ dupe ได้ (อ่านอย่างเดียว, design ทำใหม่): `แหล่งรวมโปรเจคเดิมสามารถ Dupes มาได้/` (canvas · nexus · toolboxes)

## บทบาทเจ้าของ

- **PM** — ลำดับความสำคัญ, acceptance criteria (Definition of Done)
- **PL** — คุณภาพ UI/UX, `packages/ui` (Tailwind v4 + shadcn/ui), อนุมัติ trade-off สถาปัตยกรรม
- **AIE** — client-side AI (WebGPU / Transformers.js / BYOK), Web Workers, prompt pipeline, MCP

Claude ทำงานแทน AIE ได้เต็มที่ภายใน `D:\projects\software-empire` — สร้างไฟล์ ติดตั้ง package refactor ได้เลย
ถามก่อนเมื่อ: เปลี่ยน ADR ใน MASTER-SPEC, เพิ่มบริการที่มีค่าใช้จ่าย, หรือทำอะไรบน GitHub/Supabase จริง (push, สร้าง repo, migration บน prod)

## โครงสร้าง (เป้าหมาย)

```
apps/hub        Core Hub — SSO, dashboard, portfolio showroom     (Next.js)
apps/community  ระบบย่อย 1 — แชต realtime  (dupe จาก nexus)        (Vite)
apps/commerce   ระบบย่อย 2 — ตลาดฟรีแลนซ์ จ่ายตรงเข้าพร้อมเพย์ผู้ขาย  (Next.js)
apps/crocbyte   เว็บรับงานของเจ้าของคนเดียว (legacy, Firebase)     (Next.js)
apps/toolboxes  ระบบย่อย 3 — dev tools + MCP inspector (dupe)      (Vite)
apps/tarot      ระบบย่อย 4 — AI tarot 3D, WebGPU/BYOK             (Vite)
apps/design     ระบบย่อย 5 — component & prompt registry          (Next.js)
apps/canva      ระบบย่อย 6 — canvas editor (dupe จาก canvas)       (Vite)
apps/stream     ระบบย่อย 7 — หนัง/เพลง/คลิปสั้นจาก YouTube ทางการ + ดูพร้อมเพื่อน (Vite)
apps/versus     ระบบย่อย 8 — เทียบ Claude Code สองเครื่อง (ปลั๊กอิน MCP สกิล) กับไฟล์หรือกับคนที่ออนไลน์ (Vite)
apps/crocnotes  ระบบย่อย 9 — พิมพ์แล้วได้ลายมือไทย ปากกาเขียนทับ และ MCP ให้ AI เขียนให้ (Vite + Worker)
apps/hardware   ระบบย่อย 10 — ประกอบคอม 3 มิติ เช็คการใส่กัน และเทียบสเป็กโน้ตบุ๊ก พีซี ชิ้นส่วน (Vite)
packages/ui     design system กลาง
packages/config eslint / tsconfig / tailwind preset
packages/core   Supabase client, auth helpers, Zod schemas, SW
standards/      กฎ + สคริปต์ตรวจ (แบบ csmju2030-standards ย่อส่วน)
```

## คำสั่ง (pnpm 12 · Node 24 · Turborepo)

```powershell
pnpm install
pnpm verify          # lint + typecheck + test + build ทุก package (เหมือน CI job `verify`)
pnpm format:check    # CI รันด้วย · แก้ด้วย pnpm format
pnpm --filter <pkg> <script>

pnpm db:start        # Supabase ในเครื่อง (Docker) เฉพาะ db + auth + rest · pnpm db:status ดู URL/key
pnpm db:reset        # ล้างฐาน + รัน supabase/migrations ใหม่ + supabase/seed.sql (บัญชีเดโมในเครื่อง ดูหัวไฟล์ seed)
pnpm db:test         # pgTAP ใน supabase/tests — RLS ทุกตารางต้องมีเทสต์
pnpm db:types        # สร้าง packages/core/src/database.types.ts ใหม่หลังแก้ migration
pnpm --filter @empire/hub dev        # http://localhost:3000
pnpm --filter @empire/toolboxes dev  # http://localhost:3003
node apps/toolboxes/tools/apps.mjs [clone] [app...]  # สร้างแอปจาก CROC101/crocwork-apps ใหม่ลง public/apps (Node 22.12+) · `... stamp` = ต่อ ?v= ใหม่หลังแก้ sdk/css · `... brand` = เปลี่ยนชื่อ Puter เป็น crocwork + ลิงก์หน้าเอกสารให้อยู่ใต้ /apps/<app>/ (build ทำให้เอง)
node apps/toolboxes/tools/icons.mjs   # สร้างคลังไอคอน /icons ใหม่จาก theSVG (เฉพาะไอคอนที่สัญญาอนุญาตให้แจกต่อ) ลง public/icons
node apps/toolboxes/tools/craft/rebrand.mjs <clone> <app>  # ทำ fork ของแอป storytold Craft ให้เป็น crocwork (ชื่อ ไอคอน ตัวติดตั้ง คำแปล) · --self-test
node apps/toolboxes/tools/craft/web.mjs [slug]  # ลงเว็บบิลด์ของแอป Craft จาก release ของ fork (tag ใน src/lib/craft-apps.ts) ลง public/craft/<slug>/ ตรวจ SHA256 ก่อน · public/craft ไม่อยู่ใน git (deploy.yml รันให้เอง) · wasm ใหญ่ถูกบีบเป็นชิ้นละ ≤ 20 MiB เพราะ Cloudflare รับไฟล์ละไม่เกิน 25 MiB (รู้จัก index.html 3 แบบ: Trunk, EffectCraft, LightCraft + Next export ของ crocwork Video; แบบอื่น web.mjs หยุดเอง)
node apps/design/tools/fonts.mjs [--scan]  # คลังฟอนต์อังกฤษ /fonts/en: ไม่มี flag = โหลดทุกไฟล์ใน tools/fonts.lock.json (ตรวจ SHA256) ลง public/fontlib + zip ละครอบครัว (deploy.yml รันให้) · --scan = อ่าน usemodify.com ใหม่ เขียน src/lib/fonts.json + lock (ไฟล์ที่ต้นทาง 404 ถูกข้าม) · ใบอนุญาตของแต่ละฟอนต์อยู่ในการ์ดและ LICENSE.txt ใน zip
node apps/design/tools/f0nt.mjs [--self-test]  # ดัชนีฟอนต์ไทยจาก f0nt.com (REST API) ลง public/data/f0nt.json · ไม่เก็บไฟล์ฟอนต์ ลิงก์ดาวน์โหลดผ่าน ?dl_name= ของต้นฉบับ · รันใหม่เพื่ออัปเดต · /fonts = ไทย, /fonts/en = คลังอังกฤษ
pnpm --filter @empire/canva dev      # http://localhost:3006 (ต้องล็อกอิน)
pnpm --filter @empire/community dev  # http://localhost:3001 (ต้องล็อกอิน)
pnpm --filter @empire/community smoke  # social graph ผ่าน HTTP จริง (ต้อง db:start)
pnpm --filter @empire/crocbyte dev     # http://localhost:3007 เว็บรับงานเดิม (ยังใช้ Firebase)
pnpm --filter @empire/stream dev       # http://localhost:3008 YouTube ทางการ (youtube-nocookie + oEmbed ไม่ใช้ key) · ดูพร้อมเพื่อนผ่าน Realtime ส่วนตัว `stream-room:<id>`
pnpm --filter @empire/versus dev       # http://localhost:3011 schema `versus` · แถวมีอยู่ = กำลังแชร์ คนอื่นอ่านผ่าน versus.shared_pcs() เท่านั้น · public/scan-pc.mjs --test
pnpm --filter @empire/crocnotes dev    # http://localhost:3012 ไม่มีฐานข้อมูล · MCP ที่ /mcp อยู่ใน src/worker.ts (รันด้วย wrangler dev) · ลายมือเริ่มต้น = tools/hand.py
pnpm --filter @empire/hardware dev     # http://localhost:3013 ไม่มีฐานข้อมูล · รายการชิ้นส่วนอยู่ใน data/ ที่มาและวิธีสร้างใหม่ = DATA.md
```

- `db:start` เปิด storage + realtime ด้วย · DB volume เก่า + schema ใหม่ใน `[api] schemas` → PostgREST 503 ตอน start: ใช้ `supabase start --ignore-health-check ...` แล้ว `pnpm db:reset`
- toolboxes `/apps`: 50 แอป (35 ลิขสิทธิ์ crocwork + 15 AGPL-3.0 มี `licence` ใน apps.json) (Tier B · ซอร์สที่ `CROC101/crocwork-apps` แก้แล้วเลื่อน `COMMIT` ใน apps.mjs · ลิขสิทธิ์ `public/apps/LICENSE`, ประกาศ MIT ของโค้ดต้นทางต้องอยู่ใน `public/apps/THIRD_PARTY_NOTICES.txt` เสมอ · แอป AGPL เปลี่ยนเป็นลิขสิทธิ์ปิดไม่ได้: คง `LICENSE` ในโฟลเดอร์แอป + ลิงก์ซอร์ส `SOURCE_URL` ใน apps-view (ต้องตรง REPO/COMMIT, เทสต์เช็ก)) หมวด/ชื่อ/คำอธิบาย th+en ใน `src/lib/apps.json` · ภาษาใช้คุกกี้ `em-lang` (`@empire/core/lang`) · `crocwork-sdk.js` แทน SDK ของ Puter (auth ปลอม, fs/kv เก็บใน IndexedDB `crocwork-<app>`, ai/email/peer ตอบ unsupported) · `crocwork.css` ทับสี accent + ฟอนต์ · ถูก launch gate ของ toolboxes ป้องกันเหมือนหน้าอื่น
- canva / community: หน้าจอเดิมของ csmju-canvas / csmju-nexus เรียก `api.get('/designs/…')` → `src/lib/backend/api.ts` ของแอปแปลงเป็น Supabase · path ที่ยังไม่รองรับตอบ 501 · `lib/router.tsx` แทน `next/link` / `next/navigation` · unit test ใช้ `src/test/router-mock.tsx` แทน router จริง
- community ย้ายทีละรอบ (Full Nexus): 1 social graph ✅ · 2 แชต + Realtime ✅ (`socket.ts` = ตัวกระจาย event แบบ socket.io ที่ป้อนด้วย Supabase Realtime · `pnpm --filter @empire/community smoke:chat`) · 3 ฟีด + อัปโหลด ✅ (ไบต์อยู่ใน bucket ส่วนตัว `community-*` · intent → PUT signed URL → `commit_asset` อ่านขนาด/ชนิดจริงจาก storage.objects · SQL ลบแถวแล้วแอปเรียก `purge()` ลบไบต์ · `pnpm --filter @empire/community smoke:feed`) · 4 reels/stories/notes ✅ (ตัวนับขยับใน RPC เท่านั้น · การ์ดแชร์ในแชท resolve ตอนอ่านใน `embeds.ts` · ตอบสตอรี่ = DM ที่มีการ์ด STORY) · 5 แจ้งเตือน/ค้นหา/ตั้งค่า ✅ (แจ้งเตือนเกิดจาก trigger บนตารางต้นทาง → `community.notify()` ตัดสินตาม preference · audit_logs เขียนด้วย trigger · `smoke:notify`) · 6 ประชุม/เสียง (WebRTC) ✅ (เหตุการณ์ของสายส่งด้วย `realtime.send` ไป topic ส่วนตัว `user:<id>` · สัญญาณ WebRTC บน `voice:<session>` เฉพาะคนในห้อง · heartbeat 25 วิ ใครเงียบเกิน 90 วิถูกกวาดออก · `smoke:voice`) · 7 admin/report ✅ (ผู้ดูแล = `profiles.role = ADMIN` · คนแรกตั้งด้วย SQL: `update community.profiles set role = 'ADMIN' where user_id = (select id from auth.users where email = '…')` · โควตาต่อคนใน `profiles.storage_quota_bytes`)
- CMS: schema `cms` (เนื้อหาสาธารณะ อ่านได้ทุกคน เขียนได้เฉพาะ `cms.admins`) · แก้ที่ hub `/admin` · แต่ละแอปประกาศหน้า/ช่องที่แก้ได้เป็น `CmsPage` พร้อมค่าเริ่มต้นในโค้ด (hub: `apps/hub/src/lib/cms.ts` → `CMS_PAGES`) แล้วอ่านด้วย `readCms` + `resolveCms` จาก `@empire/core/cms` (DB ล่ม = แสดงค่าเริ่มต้น) · ตั้งแอดมินคนแรกด้วย SQL (ห้าม commit อีเมล): `insert into cms.admins (user_id) select id from auth.users where email = '…'` · ในเครื่อง `admin@empire.local` เป็นแอดมินจาก seed · แก้ใน `/admin/content` = ร่าง (`cms.drafts`) ก่อน · เผยแพร่ทั้งหน้า = `cms.publish_page` · ย้อนกลับ = `cms.restore_release` (ทุกครั้งเก็บ snapshot ใน `cms.releases`)
- กติกาความเป็นส่วนตัว (บล็อก · ใครเห็นอะไร) ต้องอยู่ใน RLS / ฟังก์ชัน SQL พร้อม pgTAP — ห้ามอยู่แค่ใน `api.ts`
- `pnpm verify` จำกัด `--concurrency=50%` — ถ้ารันพร้อมกันหมด worker ของ vitest start ไม่ทัน
- โลโก้เครื่องมือ (`StackLogo` ใน `@empire/ui`): เพิ่ม slug ใน `packages/ui/tools/stack-logos.mjs` แล้ว `node packages/ui/tools/stack-logos.mjs` (เอาเฉพาะไอคอน CC0/MIT จาก `apps/toolboxes/public/icons`)

- ทุกแอปต้องมี `.env.local` (ลอกจาก `.env.example`) · hub ต้องมี `APP_URL_<SLUG>` ของแอปที่เปิดแล้ว ไม่งั้นลิงก์และการพากลับหลังล็อกอินไม่ทำงาน
- แก้ `[api] schemas` ใน `supabase/config.toml` แล้วต้อง `pnpm db:stop && pnpm db:start` (`db:reset` ไม่โหลดค่านี้ใหม่ — อาการคือ 406)
- ใช้ `localhost` ไม่ใช่ `127.0.0.1` — cookie ผูกกับชื่อ host และ `supabase/config.toml` ลงทะเบียน redirect เป็น localhost · cookie ไม่สนพอร์ต แอปในเครื่องทุกพอร์ตจึงเห็น session เดียวกัน
- 1 แอป = 1 Postgres schema (`toolboxes`, …) + RLS ตาม ADR-02 · เพิ่ม schema แล้วใส่ใน `[api] schemas` และ `db:types`
- SPA: Supabase SDK โหลดแบบ lazy (`loadSupabase()`) ไม่ให้ถ่วงหน้าแรก · ล็อกอินที่ hub เสมอ (`signInUrl()`)
- Auth ฝั่ง server: ใช้ `getClaims()` (ตรวจลายเซ็น JWT) เท่านั้น ห้ามเชื่อ `getSession()` · ทุก `?next=` ผ่าน `safeNext` (hub) / `safeRedirectTarget` จาก `@empire/core/redirect`
- สร้าง Supabase client ผ่าน `@empire/core/supabase` เสมอ — cookie options ต้องเหมือนกันทุกแอปไม่งั้น SSO ข้าม subdomain พัง
- ธีม = cookie กลาง `em-theme` (`@empire/core/theme`) ทุกแอปเห็นค่าเดียวกัน · แอปใหม่ต้องมี `public/theme-boot.js` (สร้าง: `WRITE_THEME_BOOT=1 pnpm --filter @empire/core test`) และโหลดใน `<head>` · ปุ่มธีมอยู่ใน `HubSwitcher` แล้ว · บรรยากาศ (ฤดูกาล/ดาวตก) = cookie `em-ambience` + `<Ambience/>` ก็อยู่ใน `HubSwitcher` · ของที่ขยับตลอดใส่คลาส `vt-live` ไม่ให้ค้างตอนสลับธีม
- Worker: export method ผ่าน `validated(schema, fn)` + `expose` จาก `@empire/core/worker`
- package ใหม่: `eslint.config.js` = `base(import.meta.dirname)` จาก `@empire/config/eslint` (SPA ใช้ `react()` จาก `@empire/config/eslint/react`) · `tsconfig.json` extends `@empire/config/tsconfig/base.json` (หรือ `react.json`)
- TypeScript ล็อก `~6.0` — typescript-eslint ยังไม่รองรับ TS 7 · TS 6 ตั้ง `types: []` เป็นค่าเริ่มต้น ต้องใส่ `types` เองเมื่อใช้ `node` / `vite/client`

- งาน UI ทุกชิ้นต้องตรง template ดีไซน์ crocwork.studio — โหลด skill `crocwork-design` (`.claude/skills/crocwork-design/SKILL.md`) ก่อนเสมอ

## กฎที่ห้ามละเมิด

1. งานทั้งหมดอยู่ใน `D:\projects\software-empire` · ชื่อไฟล์/โฟลเดอร์ใหม่ใช้ ASCII ไม่มีช่องว่าง
2. ทุกตาราง Supabase เปิด RLS · policy ผูก `auth.uid()` · ไม่มีตารางที่ anon อ่าน/เขียนได้โดยไม่ตั้งใจ
3. ห้ามเก็บ access token ใน `localStorage` — ใช้ cookie ของ `@supabase/ssr`
4. ตรวจ input ทุกขอบเขต (form, API, `postMessage` ของ Worker) ด้วย Zod · HTML/Markdown ของผู้ใช้ผ่าน DOMPurify ก่อน render
5. งานหนัก (parse, image, audio decode, ML) ไปอยู่ใน Web Worker + Comlink · main thread ไว้ render
6. ห้ามเพิ่มบริการเสียเงินโดยไม่ถาม · ห้าม commit `.env` หรือ secret
7. สีและระยะใช้ design token จาก `packages/ui` ไม่ใช้ค่าดิบ
8. Commit แบบ Conventional Commits: `feat(<app>): ...` · branch `feature/<app>/<เรื่อง>`

## GitHub (CROC101/software-empire · public)

- `main` ป้องกันด้วย ruleset `main-protection-solo`: ต้องผ่าน PR + check `verify` · approve 0 คน (ทำคนเดียว)
- branch: `feature|fix|chore|docs/<app>/<เรื่อง>` → PR เข้า `main` · merge แล้วลบ branch อัตโนมัติ
- เปิด squash และ merge commit (merge commit ไว้สำหรับ PR ที่ซ้อนกัน) · secret scanning + push protection + Dependabot เปิดแล้ว
- teams (pm/pl/aie) ยังไม่ได้สร้าง — ต้องใช้สิทธิ์ `admin:org` (ทำในหน้าเว็บ หรือ `gh auth refresh -s admin:org`)

## MCP ที่ตั้งไว้ (`.mcp.json`)

- `github` — remote server ของ GitHub, ต้องตั้ง env `GITHUB_PAT` (fine-grained token)
- `memory` — knowledge graph ข้ามเซสชัน เก็บที่ `.claude/mcp-memory.jsonl`
- `filesystem` — จำกัดที่ `D:\projects\software-empire`
- Supabase MCP — ยังไม่ติดตั้ง จะเพิ่มเมื่อมี project จริง (ดู MASTER-SPEC §9)
