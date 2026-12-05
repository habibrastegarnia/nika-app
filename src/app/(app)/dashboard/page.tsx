export default function DashboardPage() {
  return (
    <>
      <section
        style={{
          margin: "0 17px",
          background: "linear-gradient(145deg,#30394b,#263247)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 20,
          padding: 20,
          textAlign: "center",
          minHeight: 205,
        }}
      >
        <h2 style={{ fontSize: 16, margin: "0 0 10px" }}>داشبورد</h2>
        <p style={{ color: "#a9b4c8", fontSize: 12 }}>
          در حال ساخت... (اسلایدر صندوق‌ها، تقویم، اطلاعیه)
        </p>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 10,
          margin: "20px 18px 22px",
        }}
      >
        <button style={{ background: "transparent", border: 0, color: "#f4f6fb", cursor: "pointer" }}>
          📄 مقررات
        </button>
        <button style={{ background: "transparent", border: 0, color: "#f4f6fb", cursor: "pointer" }}>
          📋 درخواست‌ها
        </button>
        <button style={{ background: "transparent", border: 0, color: "#f4f6fb", cursor: "pointer" }}>
          📅 تقویم
        </button>
      </section>

      <div
        style={{
          margin: "0 17px",
          padding: 20,
          textAlign: "center",
          background: "#30394b",
          borderRadius: 20,
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <h3 style={{ fontSize: 15, margin: "0 0 10px" }}>پیام کاربران</h3>
        <p style={{ color: "#a9b4c8", fontSize: 12 }}>
          در حال ساخت... (چرخه پیام‌ها)
        </p>
      </div>
    </>
  );
}
