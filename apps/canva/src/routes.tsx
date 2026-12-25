import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, Outlet, useParams } from "react-router";
import { EmptyState, Spinner } from "@/components/base/primitives";
import { Providers } from "@/components/base/providers";
import { EditorSkeleton } from "@/components/editor/editor-skeleton";
import { AppShell } from "@/components/shell/app-shell";
import { CreateDesignProvider } from "@/components/shell/create-dialog";
import { HelpAssistant } from "@/components/shell/help-assistant";
import { loadEditor } from "@/lib/handoff";
import { Link } from "@/lib/router";

// the editor is most of the app's code — the home screen doesn't wait for it
const EditorScreen = lazy(() => loadEditor().then((m) => ({ default: m.EditorScreen })));
const Home = lazy(() => import("@/pages/home"));
const Projects = lazy(() => import("@/pages/projects"));
const Templates = lazy(() => import("@/pages/templates"));
const Trash = lazy(() => import("@/pages/trash"));

const page = (title: string, node: ReactNode) => (
  <>
    <title>{`${title} · Empire Canvas`}</title>
    <Suspense fallback={<Spinner />}>{node}</Suspense>
  </>
);

function Shell() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function DesignRoute() {
  const { id = "" } = useParams();
  return (
    <CreateDesignProvider>
      <title>Empire Canvas</title>
      <Suspense fallback={<EditorSkeleton />}>
        <EditorScreen key={id} id={id} />
      </Suspense>
      <HelpAssistant />
    </CreateDesignProvider>
  );
}

function NotFound() {
  return (
    <div className="px-4 pt-12">
      <title>ไม่มีหน้านี้ · Empire Canvas</title>
      <EmptyState
        title="ไม่มีหน้านี้บนโต๊ะ"
        description="ลิงก์อาจเก่าหรือพิมพ์ผิด งานของคุณยังอยู่ครบที่โปรเจกต์"
        action={
          <Link
            href="/"
            className="inline-flex min-h-tap items-center rounded-lg bg-primary px-5 text-cv-caption font-medium text-on-inverse hover:bg-primary-hover"
          >
            กลับหน้าหลัก
          </Link>
        }
      />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    element: (
      <Providers>
        <Outlet />
      </Providers>
    ),
    children: [
      { path: "design/:id", element: <DesignRoute /> },
      {
        element: <Shell />,
        children: [
          { index: true, element: page("หน้าหลัก", <Home />) },
          { path: "projects", element: page("โปรเจกต์", <Projects />) },
          { path: "templates", element: page("เทมเพลต", <Templates />) },
          { path: "trash", element: page("ถังขยะ", <Trash />) },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
