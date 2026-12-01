/** Shown while the account list loads: the same layout, greyed out. */
export default function Loading() {
  const bar = "animate-pulse rounded-lg bg-muted motion-reduce:animate-none";
  return (
    <main
      aria-busy="true"
      aria-label="กำลังโหลดรายชื่อผู้ใช้"
      className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6"
    >
      <div className="grid gap-2">
        <div className={`h-3 w-16 ${bar}`} />
        <div className={`h-8 w-56 ${bar}`} />
        <div className={`h-4 w-80 max-w-full ${bar}`} />
      </div>
      <div className="flex flex-wrap gap-3">
        <div className={`h-11 w-full sm:w-80 ${bar}`} />
        <div className={`h-11 w-32 ${bar}`} />
        <div className={`h-11 w-20 ${bar}`} />
      </div>
      <div className="cw-glass grid gap-4 rounded-2xl p-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className={`size-4 shrink-0 ${bar}`} />
            <div className="grid flex-1 gap-1.5">
              <div className={`h-4 w-40 ${bar}`} />
              <div className={`h-3 w-56 max-w-full ${bar}`} />
            </div>
            <div className={`hidden h-4 w-28 sm:block ${bar}`} />
            <div className={`h-9 w-24 ${bar}`} />
          </div>
        ))}
      </div>
    </main>
  );
}
