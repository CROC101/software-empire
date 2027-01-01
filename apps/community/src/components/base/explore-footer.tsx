/// ไม่มีลิงก์ท้ายหน้าจนกว่าจะมีหน้าจริงให้ไป
export function ExploreFooter() {
  return (
    <footer className="mt-12 px-4 pb-4 text-center text-nx-caption text-muted-foreground">
      <p>© {new Date().getFullYear()} crocwork community · crocwork</p>
    </footer>
  );
}
