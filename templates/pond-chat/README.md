# Pond Chat

เทมเพลตหน้าแชตภาษาไทยและอังกฤษ ทำงานในเบราว์เซอร์ด้วยข้อมูลตัวอย่าง ไม่มีการลงชื่อเข้าใช้และไม่ได้เรียกโมเดล AI จริง คำตอบทั้งหมดสร้างจากกฎใน `src/lib/reply.ts`

ใช้ Node.js 24 ขึ้นไป และ pnpm

```sh
pnpm install --frozen-lockfile
pnpm dev        # http://127.0.0.1:3260
pnpm typecheck
pnpm test
pnpm build      # ไฟล์อยู่ใน out/
pnpm start      # http://127.0.0.1:3261
```

แชต โปรเจกต์ และการตั้งค่าเก็บใน `localStorage` ของเบราว์เซอร์

การวางหน้าจอได้แรงบันดาลใจจากแอปแชต AI ที่มีอยู่ ชื่อ โลโก้ สี และชื่อโมเดลเป็นของเทมเพลตนี้ ไม่เกี่ยวข้องกับเจ้าของแบรนด์ใด

ฟอนต์ Noto Sans Thai และ Plus Jakarta Sans ใช้สัญญาอนุญาต SIL OFL 1.1 ตามไฟล์ใน `public/fonts/` ไอคอนจาก lucide-react (ISC)
