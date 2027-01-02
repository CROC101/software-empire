import Workspace from "@/components/Workspace";
import { paths, routeLabel } from "@/lib/routes";
export const dynamicParams = false;
type Props = { params: Promise<{ path: string[] }> };
export function generateStaticParams() {
  return paths.filter((p) => p !== "/").map((p) => ({ path: p.slice(1).split("/") }));
}
export async function generateMetadata({ params }: Props) {
  return {
    title: routeLabel("/" + (await params).path.join("/")) + " · Bosona template",
  };
}
export default async function Route({ params }: Props) {
  return <Workspace initialPath={"/" + (await params).path.join("/")} />;
}
