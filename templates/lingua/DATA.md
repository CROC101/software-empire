# ที่มาของสารบัญภาษา

ไฟล์ `public/data/catalog.json` มี 7,924 รายการ แต่ละแถวเก็บรหัสสามตัวอักษร ชื่อภาษาอังกฤษ และขอบเขตของรหัส เรียงตามชื่อภาษาอังกฤษ

- `individual` จำนวน 7,861 รายการ ใช้กับภาษาเดี่ยว
- `macrolanguage` จำนวน 63 รายการ ใช้เป็นรหัสรวม เช่น `zho` ครอบคลุมหลายภาษาซึ่งมีรหัสของตนเองด้วย เช่น ภาษาจีนกลาง `cmn`

จำนวนรายการจึงนับรวมรหัสที่มีขอบเขตซ้อนกัน รวมถึงภาษามือ ภาษาที่ใช้ในอดีต และภาษาประดิษฐ์ การมีชื่อในสารบัญไม่ได้บอกสถานะการใช้งานในปัจจุบัน การรองรับเสียง หรือความพร้อมของบทเรียน

## แหล่งข้อมูล

1. ใช้ [Language Subtag Registry ของ IANA](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry) รุ่นวันที่ 29 ธันวาคม 2026 เฉพาะรายการประเภทภาษา เลือกชื่อแรก ตัดรายการที่เลิกใช้ รหัสส่วนตัว รหัสชุดภาษา และรหัสพิเศษออก ข้อมูลทะเบียนอยู่ภายใต้ [ข้อกำหนดการใช้ข้อมูลของ IANA และ IETF](https://www.iana.org/help/licensing-terms) ซึ่งอธิบายการอุทิศสิทธิในทะเบียนตาม [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
2. สำหรับรหัสสองตัวอักษร เทียบเป็นรหัสสามตัวอักษรจาก [ตาราง ISO 639-2 ของหอสมุดรัฐสภาสหรัฐฯ](https://www.loc.gov/standards/iso639-2/ISO-639-2_utf-8.txt) หากมีหลายรหัสให้ใช้รหัสศัพท์บัญญัติ (T) ส่วน `sh` ใช้ `hbs` ตาม [แนวทางการใช้รหัส ISO 639-3 ของ PCC](https://www.loc.gov/aba/pcc/scs/documents/ISO-639-3-guidelines.pdf)

## อัปเดตสารบัญ

ดาวน์โหลดไฟล์ข้อความทั้งสองจากลิงก์แหล่งข้อมูล แล้วรันจากโฟลเดอร์โปรเจกต์โดยระบุพาธของไฟล์

```sh
node tools/build-catalog.mjs language-subtag-registry ISO-639-2_utf-8.txt
```

สคริปต์ตรวจความสมบูรณ์เบื้องต้นและรหัสซ้ำก่อนเขียนไฟล์ใหม่ จำนวนอาจเปลี่ยนตามรุ่นของทะเบียน ตรวจรหัสที่บทเรียนอ้างถึงและแก้วันที่กับจำนวนในเอกสารเมื่ออัปเดต

## แผนที่โลก

ไฟล์ `public/images/world.svg` แปลงพิกัดภูมิศาสตร์เป็นแผนที่แบบอิควิเรกแทงกูลาร์ (equirectangular) บนพื้นที่ 1,000 × 500 หน่วย โดยใช้สูตร `x = 1000 × (ลองจิจูด + 180) / 360` และ `y = 500 × (90 − ละติจูด) / 180` มีการลดทอนรายละเอียดแนวชายฝั่งและเส้นเขตแดนสำหรับการแสดงผลขนาดเล็ก เกาะขนาดเล็กบางแห่งอาจไม่ปรากฏ แผนที่ใช้ประกอบการเรียนภาษาเท่านั้น

- รูปร่างประเทศจาก [world.geo.json](https://github.com/johan/world.geo.json/blob/master/countries.geo.json) เผยแพร่ภายใต้ [The Unlicense](https://github.com/johan/world.geo.json/blob/master/UNLICENSE) ผู้รวบรวมระบุข้อจำกัดด้านการสืบย้อนที่มาของข้อมูลใน [README](https://github.com/johan/world.geo.json#readme)
- รูปร่างแคนาดาจาก [Click That 'Hood](https://github.com/codeforgermany/click_that_hood/blob/master/public/data/canada.geojson) © 2013–2021 Code for America ภายใต้ [MIT License](https://github.com/codeforgermany/click_that_hood/blob/master/LICENSE) โดยเก็บประกาศลิขสิทธิ์และเงื่อนไขไว้ในไฟล์ SVG
