import { Button } from "@empire/ui";
import { Link } from "react-router";
import { Seat } from "./seat";
import { Stand } from "./stand";

/** No such page: a stand whose card is not there. */
export function NotFound() {
  return (
    <Seat
      stand={(place) => (
        <Stand {...place}>
          <svg
            viewBox="0 0 420 731"
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 fill-none stroke-current text-muted-foreground"
            style={{ width: place.w, bottom: (place.w * 56) / 268 }}
          >
            <rect
              x="3"
              y="3"
              width="414"
              height="725"
              rx="19"
              strokeWidth="3"
              strokeDasharray="13 13"
              strokeLinecap="round"
            />
          </svg>
        </Stand>
      )}
      head={
        <>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl lg:text-[3.5rem]">
            ไม่พบหน้านี้
          </h1>
          <p className="mt-3 max-w-prose text-pretty lg:text-lg">
            ลิงก์อาจพิมพ์ผิด หรือหน้านี้ถูกย้ายไปแล้ว
          </p>
          <Button asChild className="tt-ink mt-5 h-11 px-5">
            <Link to="/">กลับไปที่ไพ่ประจำวัน</Link>
          </Button>
        </>
      }
    />
  );
}
