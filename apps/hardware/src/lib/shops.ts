/**
 * Search pages for one model. Shops with no search address we know are searched through Google, so a
 * link never lands on a missing page.
 */
const google = "https://www.google.com/search?q=";
const SHOPS = [
  ["ihavecpu", `${google}site%3Aihavecpu.com+`],
  ["JIB", `${google}site%3Ajib.co.th+`],
  ["Advice", `${google}site%3Aadvice.co.th+`],
  ["Shopee", "https://shopee.co.th/search?keyword="],
  ["Lazada", "https://www.lazada.co.th/catalog/?q="],
  ["รูปจริง", `https://www.google.com/search?tbm=isch&q=`],
] as const;

export const shops = (name: string) =>
  SHOPS.map(([shop, address]) => ({ shop, href: address + encodeURIComponent(name) }));
