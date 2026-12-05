"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");
  setLoading(true);

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });

    const data = (await res.json()) as {
      error?: string;
      success?: boolean;
      user?: { id: string; fullName: string; roles: string[] };
    };

    if (!res.ok) {
      setError(data.error || "خطا در ورود");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  } catch (err) {
    setError("خطای شبکه. لطفاً دوباره تلاش کنید.");
    setLoading(false);
  }
};

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError("خطای شبکه. لطفاً دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  return (
    <section id="nikaGate">
      <div className="nika-shell">
        <div className="nika-brand">
          <img
            className="nika-logo"
            src="/nika-logo.webp"
            alt="نیکا"
            style={{ width: 104, height: 104, objectFit: "contain" }}
          />
          <div>
            <h1>نیکا</h1>
            <p>سامانه مدیریت مجتمع مسکونی</p>
          </div>
        </div>

        <div className="nika-authcard">
          <h2>ورود به حساب کاربری</h2>

          <form onSubmit={handleSubmit} noValidate>
            <label className="nika-label" htmlFor="identifier">
              شماره موبایل
            </label>
            <input
              id="identifier"
              className="nika-input"
              type="text"
              inputMode="tel"
              autoComplete="username"
              dir="rtl"
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />

            <label className="nika-label" htmlFor="password">
              رمز عبور
            </label>
            <input
              id="password"
              className="nika-input"
              type="password"
              autoComplete="current-password"
              dir="rtl"
              placeholder="رمز عبور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <p className="nika-error" role="alert">
                {error}
              </p>
            )}

            <div className="nika-actions">
              <button
                className="nika-primary"
                type="submit"
                disabled={loading}
                style={{ opacity: loading ? 0.6 : 1 }}
              >
                {loading ? "در حال ورود..." : "ورود به نیکا"}
              </button>
            </div>
          </form>
        </div>

        <div className="nika-footnote" style={{ textAlign: "center" }}>
          ورود امن · اطلاعات حساب توسط مدیریت ساختمان تعریف می‌شود
        </div>
      </div>
    </section>
  );
}
