import { base, link } from "@/lib/base";
export default function NotFound() {
  return (
    <main style={{ maxWidth: 680, margin: "20vh auto", padding: 24 }}>
      <img width="38" src={base + "/icon.svg"} alt="" />
      <h1 style={{ fontSize: 36, marginBlock: 24 }}>Page unavailable in this demo</h1>
      <p style={{ marginBottom: 24 }}>
        This URL is outside the offline collection. Choose a saved route or return home.
      </p>
      <a className="hf-btn" href={link("/routes/")}>
        Browse routes
      </a>
      　<a href={link("/")}>Home</a>
    </main>
  );
}
