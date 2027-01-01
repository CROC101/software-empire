import { createBrowserRouter } from "react-router";
import { HistoryPage } from "@/components/history-page";
import { HomePage } from "@/components/home-page";
import { Crashed } from "@/components/crashed";
import { MePage } from "@/components/me-page";
import { NotFound } from "@/components/not-found";
import { ReadPage } from "@/components/read-page";
import { ZodiacPage } from "@/components/zodiac-page";
import { Shell } from "@/components/shell";

const title = (name: string) => <title>{`${name} · crocwork tarot`}</title>;

export const router = createBrowserRouter([
  {
    element: <Shell />,
    errorElement: <Crashed />,
    children: [
      {
        path: "/",
        element: (
          <>
            {title("ไพ่ประจำวัน")}
            <HomePage />
          </>
        ),
      },
      {
        path: "/read",
        element: (
          <>
            {title("อ่านไพ่")}
            <ReadPage />
          </>
        ),
      },
      {
        path: "/history",
        element: (
          <>
            {title("ประวัติ")}
            <HistoryPage />
          </>
        ),
      },
      {
        path: "/zodiac",
        element: (
          <>
            {title("ดวงราศี")}
            <ZodiacPage />
          </>
        ),
      },
      {
        path: "/me",
        element: (
          <>
            {title("โปรไฟล์")}
            <MePage />
          </>
        ),
      },
      {
        path: "*",
        element: (
          <>
            {title("ไม่พบหน้า")}
            <NotFound />
          </>
        ),
      },
    ],
  },
]);
