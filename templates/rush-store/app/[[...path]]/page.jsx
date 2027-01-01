import { pages } from "../../lib/catalog.mjs";
import Content from "../../components/content";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(pages).map((key) => ({ path: key ? key.split("/") : [] }));
}
async function slug(params) {
  return (await params).path?.join("/") || "";
}
export async function generateMetadata({ params }) {
  const name = await slug(params);
  return name ? { title: pages[name] } : {};
}
export default async function Page({ params }) {
  return <Content page={await slug(params)} />;
}
