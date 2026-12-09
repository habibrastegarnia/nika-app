"use client";

import { useState } from "react";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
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

      // Force a fresh document request so the browser sends the newly set session cookie.
      window.location.replace("/dashboard");
      return;
    } catch {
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
            <label className="nika-label" htmlFor="phone">
              شماره موبایل
            </label>
            <input
              id="phone"
              className="nika-input"
              type="tel"
              inputMode="tel"
              autoComplete="username"
              dir="ltr"
              placeholder="شماره موبایل"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />

            <label className="nika-label" htmlFor="password">
              شماره واحد (رمز عبور)
            </label>
            <input
              id="password"
              className="nika-input"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              placeholder="شماره واحد"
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
          ورود با شماره موبایل و شماره واحد
        </div>
      </div>
    </section>
  );
}
