/**
 * A sample clothing shop at an address that nothing links to. The shop is plain files in
 * public/clothing-stores; only its page is a route, so that it carries the security headers of
 * next.config.ts and stays outside the layout of the hub.
 */
const page = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1f5a48">
<title>ตัดสด ร้านตัดเสื้อผ้า</title>
<meta name="description" content="ร้านเสื้อผ้าที่หมุนดูได้รอบตัว แกะดูแพทเทิร์นได้ทุกตัว">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231f5a48'/%3E%3Cpath d='M9 7l7 4 7-4 5 6-4 3v10H8V16l-4-3z' fill='%23efe0bb' stroke='%23b3261e' stroke-width='1.6' stroke-dasharray='2.4 1.6'/%3E%3C/svg%3E">
<link rel="preload" href="/clothing-stores/f/Chonburi-Regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/clothing-stores/f/Anuphan-Variable.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/clothing-stores/shop.css">
<link rel="stylesheet" href="/clothing-stores/pages.css">
<script type="module" src="/clothing-stores/shop.js"></script>
</head>
<body>
<a class="skip" href="#list">ข้ามไปดูสินค้า</a>
<svg width="0" height="0" hidden>
  <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/></symbol>
  <symbol id="i-bag" viewBox="0 0 24 24"><path d="M5 8h14l1 12H4zM8.500 10V7a3.500 3.500 0 0 1 7 0v3"/></symbol>
  <symbol id="i-home" viewBox="0 0 24 24"><path d="M12 7.500a2 2 0 1 0-2-2M12 7.500V10l9 6.500c.8.6.4 1.500-.5 1.500h-17c-.9 0-1.300-.9-.5-1.500L12 10"/></symbol>
  <symbol id="i-feed" viewBox="0 0 24 24"><path d="M7 3h10v18H7zM3.500 6v12M20.500 6v12M10.500 9l4 3-4 3z"/></symbol>
  <symbol id="i-find" viewBox="0 0 24 24"><path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21"/></symbol>
  <symbol id="i-prev" viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></symbol>
  <symbol id="i-next" viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></symbol>
</svg>

<header class="top">
  <a class="mark" href="#/">ตัดสด</a>
  <form class="find" id="find" role="search">
    <label class="sr" for="q">ค้นหาสินค้า</label>
    <input id="q" type="search" placeholder="ค้นหา ยีนส์ ขาวม้า กระโปรง" autocomplete="off" enterkeyhint="search">
    <button aria-label="ค้นหา"><svg><use href="#i-find"/></svg></button>
  </form>
  <nav class="links" aria-label="เมนูหลัก"><a href="#/">ร้าน</a><a href="#/feed">ปัดดูทีละตัว</a></nav>
  <button class="icon wide" data-act="likes" aria-label="ตัวที่ถูกใจ"><svg><use href="#i-heart"/></svg><b data-n="like"></b></button>
  <button class="icon wide" data-act="bag" aria-label="เปิดถุง"><svg><use href="#i-bag"/></svg><b data-n="bag"></b></button>
</header>
<noscript><p class="note">หน้านี้วาดเสื้อผ้า 3 มิติด้วย JavaScript กรุณาเปิดใช้งานก่อน</p></noscript>

<main id="home">
  <section class="hero" aria-labelledby="h1">
    <div class="giant" id="giant" aria-hidden="true"></div>
    <canvas id="rack" tabindex="0" role="img" aria-label="ราวแขวนเสื้อผ้า หมุนได้ด้วยการลากหรือปุ่มลูกศร กด Enter เพื่อเปิดตัวที่อยู่ด้านหน้า"></canvas>
    <div class="pitch">
      <h1 id="h1">ตัดสดทุกตัว<br>หมุนดูได้รอบ</h1>
      <p>ทุกตัวเริ่มจากแพทเทิร์นจริง ตัด เย็บ แล้วปล่อยให้ผ้าทิ้งตัวก่อนขึ้นราว</p>
    </div>
    <div class="front" id="front" aria-live="off"></div>
    <button class="turn prev" data-act="prev" aria-label="ตัวก่อนหน้า"><svg><use href="#i-prev"/></svg></button>
    <button class="turn next" data-act="next" aria-label="ตัวถัดไป"><svg><use href="#i-next"/></svg></button>
  </section>

  <section class="bench" aria-label="รอบตัดและคูปอง">
    <div class="round"><span id="round"></span><b id="clock" role="timer"></b></div>
    <div class="coupons" id="coupons"></div>
  </section>

  <section class="shelf" aria-labelledby="h-shelf"><h2 id="h-shelf">เลือกจากแบบตัด</h2><div id="shelf"></div></section>

  <section class="list" id="list" tabindex="-1" aria-labelledby="h-list">
    <div class="bar"><h2 id="h-list">ทั้งร้าน</h2><div class="chips" id="chips" role="group" aria-label="ประเภท"></div>
      <label class="sort"><span>เรียงตาม</span><select id="sort"><option value="">ร้านแนะนำ</option><option value="low">ราคาต่ำไปสูง</option><option value="high">ราคาสูงไปต่ำ</option></select></label></div>
    <div class="grid" id="grid"></div>
    <p class="none" id="none" hidden>ไม่พบตัวที่ค้นหา <button class="line" data-act="clear">ดูทั้งร้าน</button></p>
  </section>

  <section class="sew" id="sew" aria-labelledby="h-sew">
    <div class="pin">
      <canvas id="table" role="img" aria-label="ชิ้นผ้าบนแผ่นรองตัด ประกอบกันเป็นเสื้อตามการเลื่อนหน้า"></canvas>
      <div class="said"><h2 id="h-sew">เลื่อนลง<br>แล้วดูตอนเย็บ</h2><ol id="steps"><li>วางแบบ ตัดตามเส้น</li><li>ประกบหน้าหลัง</li><li>เย็บตะเข็บข้างและไหล่</li><li>สวมหุ่น ผ้าทิ้งตัว</li></ol></div>
      <div class="pick" id="sewpick" role="group" aria-label="เลือกตัวที่จะดูตอนเย็บ"></div>
    </div>
  </section>
</main>

<main id="product" hidden>
  <div class="stage"><canvas id="viewer" tabindex="0" role="img" aria-label="หมุนดูสินค้าได้ด้วยการลากหรือปุ่มลูกศร"></canvas>
    <label class="tape"><span>ดึงสายวัดเพื่อแกะดูแพทเทิร์น</span><input id="tape" type="range" min="0" max="100" value="0" aria-label="แกะเสื้อออกเป็นชิ้นแพทเทิร์น"></label></div>
  <div class="sheet" id="options"></div>
</main>

<main id="feed" hidden><div class="reel" id="reel" tabindex="0" aria-label="ปัดขึ้นเพื่อดูตัวถัดไป"></div></main>
<main id="checkout" hidden></main>
<main id="done" hidden></main>

<footer class="care" id="care"></footer>

<nav class="tabs" aria-label="แถบล่าง">
  <a href="#/"><svg><use href="#i-home"/></svg>ร้าน</a>
  <a href="#/feed"><svg><use href="#i-feed"/></svg>ปัดดู</a>
  <button data-act="likes"><svg><use href="#i-heart"/></svg>ถูกใจ<b data-n="like"></b></button>
  <button data-act="bag"><svg><use href="#i-bag"/></svg>ถุง<b data-n="bag"></b></button>
</nav>

<dialog id="bag" aria-labelledby="h-bag"></dialog>
<div id="toast" role="status"></div>
</body>
</html>
`;

export function GET() {
  return new Response(page, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
