// A tick on a warm circle: "applied". Drawn at build time, so there are no image files to keep.
export function Mark({ s }: { s: number }) {
  return (
    <div style={{ width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center", background: "#fbf8f3" }}>
      <div style={{ width: s * 0.78, height: s * 0.78, borderRadius: s, background: "#e4572e", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={s * 0.42} height={s * 0.42} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5 10 17 19 7" />
        </svg>
      </div>
    </div>
  );
}
