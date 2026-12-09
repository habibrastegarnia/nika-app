"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Plus,
  Search,
  Edit,
  Trash2,
  Power,
  Users,
  UserCheck,
  UserX,
  Phone,
  Home,
  MessageSquare,
  Wallet,
  RefreshCw,
} from "lucide-react";

interface UserItem {
  id: string;
  fullName: string;
  phone: string;
  roles: string[];
  isActive: boolean;
  units: Array<{ id: string; unitNumber: string }>;
}

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  const fetchUsers = () => {
    setLoading(true);
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => {
        const payload = data as { users?: UserItem[] };
        setUsers((payload.users || []).map((user) => ({
          ...user,
          units: Array.isArray(user.units) ? user.units : [],
        })));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.fullName.includes(search) ||
      u.phone.includes(search) ||
      (u.units || []).some((unit) => unit.unitNumber.includes(search));
    const matchesFilter =
      filter === "all" || (filter === "active" ? u.isActive : !u.isActive);
    return matchesSearch && matchesFilter;
  });

  const activeCount = users.filter((u) => u.isActive).length;
  const inactiveCount = users.filter((u) => !u.isActive).length;

  const toggleUser = async (id: string, currentActive: boolean) => {
    await fetch(`/api/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !currentActive }),
    });
    fetchUsers();
  };

  const deleteUser = async (id: string) => {
    if (!confirm("آیا از حذف این کاربر مطمئن هستید؟")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    fetchUsers();
  };

  return (
    <main className="phone" style={{ padding: "16px 16px 100px", minHeight: "100vh" }}>
      {/* هدر با دکمه بازگشت */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <button
          onClick={() => router.push("/dashboard")}
          style={{
            background: "#30394b",
            border: "1px solid #ffffff18",
            color: "#dce5f7",
            borderRadius: 13,
            width: 40,
            height: 40,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
          <ArrowRight size={18} />
        </button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 20, margin: 0, fontWeight: 700 }}>مدیریت کاربران</h1>
          <p style={{ fontSize: 12, color: "#a9b4c8", margin: "3px 0 0" }}>
            مدیریت حساب‌ها، واحدها و نقش‌ها
          </p>
        </div>
        <button
          onClick={fetchUsers}
          style={{
            background: "#30394b",
            border: "1px solid #ffffff18",
            color: "#dce5f7",
            borderRadius: 13,
            width: 40,
            height: 40,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
          title="تازه‌سازی"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* کارت‌های آماری با آیکون */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <button
          onClick={() => setFilter("all")}
          style={{
            flex: 1,
            background: filter === "all" ? "#2c493f" : "#273247",
            border: filter === "all" ? "1px solid #80d9b0aa" : "1px solid #ffffff16",
            borderRadius: 18,
            padding: "12px 14px",
            textAlign: "right",
            cursor: "pointer",
            color: "#f4f6fb",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Users size={16} color="#82b5f2" />
            <small style={{ fontSize: 11, color: "#a9b4c8" }}>کل کاربران</small>
          </div>
          <strong style={{ fontSize: 22, display: "block", marginTop: 4 }}>{users.length}</strong>
        </button>
        <button
          onClick={() => setFilter("active")}
          style={{
            flex: 1,
            background: filter === "active" ? "#2c493f" : "#273247",
            border: filter === "active" ? "1px solid #80d9b0aa" : "1px solid #ffffff16",
            borderRadius: 18,
            padding: "12px 14px",
            textAlign: "right",
            cursor: "pointer",
            color: "#f4f6fb",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <UserCheck size={16} color="#61dba1" />
            <small style={{ fontSize: 11, color: "#a9b4c8" }}>فعال</small>
          </div>
          <strong style={{ fontSize: 22, display: "block", marginTop: 4 }}>{activeCount}</strong>
        </button>
        <button
          onClick={() => setFilter("inactive")}
          style={{
            flex: 1,
            background: filter === "inactive" ? "#49343a" : "#273247",
            border: filter === "inactive" ? "1px solid #e58a8a77" : "1px solid #ffffff16",
            borderRadius: 18,
            padding: "12px 14px",
            textAlign: "right",
            cursor: "pointer",
            color: "#f4f6fb",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <UserX size={16} color="#e58a8a" />
            <small style={{ fontSize: 11, color: "#a9b4c8" }}>غیرفعال</small>
          </div>
          <strong style={{ fontSize: 22, display: "block", marginTop: 4 }}>{inactiveCount}</strong>
        </button>
      </div>

      {/* دکمه افزودن */}
      <button
        onClick={() => {
          setEditingUser(null);
          setShowModal(true);
        }}
        style={{
          width: "100%",
          background: "linear-gradient(135deg, #687fda, #485b9c)",
          border: 0,
          borderRadius: 13,
          color: "white",
          padding: "12px 16px",
          fontSize: 14,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          cursor: "pointer",
          marginBottom: 16,
          boxShadow: "0 6px 16px #1114",
        }}
      >
        <Plus size={18} />
        ثبت کاربر جدید
      </button>

      {/* جستجو */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <div style={{ flex: 1, position: "relative" }}>
          <Search
            size={16}
            color="#a9b4c8"
            style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            placeholder="جستجوی نام، موبایل یا واحد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              background: "#202b40",
              border: "1px solid #ffffff16",
              borderRadius: 13,
              padding: "11px 36px 11px 12px",
              color: "white",
              fontSize: 13,
              outline: "none",
            }}
          />
        </div>
      </div>

      {/* لیست کاربران */}
      {loading ? (
        <p style={{ textAlign: "center", color: "#a9b4c8", padding: 40 }}>در حال بارگذاری...</p>
      ) : filteredUsers.length === 0 ? (
        <p style={{ textAlign: "center", color: "#a9b4c8", padding: 40 }}>کاربری یافت نشد.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredUsers.map((user) => {
            const userUnits = user.units || [];
            const primaryUnit = userUnits[0]?.unitNumber || "—";
            const relation = userUnits.length > 0 ? "مالک/ساکن" : "بدون واحد";
            return (
              <div
                key={user.id}
                style={{
                  display: "flex",
                  background: "#263247",
                  borderRadius: 999,
                  boxShadow: "0 8px 22px #080d1880",
                  overflow: "hidden",
                  minHeight: 110,
                  opacity: user.isActive ? 1 : 0.6,
                }}
              >
                {/* واحد (سبز) */}
                <div
                  style={{
                    width: 110,
                    minWidth: 110,
                    background: "linear-gradient(145deg, rgba(86,220,165,.48), rgba(38,133,98,.38))",
                    borderLeft: "1px solid rgba(173,255,218,.34)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: "10px 6px",
                    borderRadius: "0 999px 999px 0",
                  }}
                >
                  <b style={{ fontSize: 22, color: "#fff" }}>{primaryUnit}</b>
                  <small style={{ fontSize: 11, color: "#e3ffef", textAlign: "center" }}>
                    {relation}
                  </small>
                </div>

                {/* اطلاعات کاربر */}
                <div
                  style={{
                    flex: 1,
                    display: "grid",
                    gridTemplateColumns: "44px 1fr auto",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    minWidth: 0,
                  }}
                >
                  {/* آواتار */}
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: "linear-gradient(145deg, #53668f66, #344665aa)",
                      border: "2px solid #c5d5f080",
                      display: "grid",
                      placeItems: "center",
                      color: "white",
                      fontSize: 16,
                      fontWeight: 700,
                    }}
                  >
                    {user.fullName.charAt(0)}
                  </div>

                  {/* نام و موبایل */}
                  <div style={{ minWidth: 0 }}>
                    <strong
                      style={{
                        fontSize: 15,
                        display: "block",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {user.fullName}
                    </strong>
                    <small
                      style={{
                        fontSize: 12,
                        color: "#a9b4c8",
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        marginTop: 3,
                      }}
                    >
                      <Phone size={11} />
                      {user.phone}
                    </small>
                  </div>

                  {/* دکمه‌ها */}
                  <div style={{ display: "flex", gap: 4 }}>
                    <button
                      onClick={() => {
                        setEditingUser(user);
                        setShowModal(true);
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        border: "1px solid #ffffff1b",
                        background: "#ffffff0b",
                        color: "#dce7f8",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                      }}
                      title="ویرایش"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => toggleUser(user.id, user.isActive)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        border: "1px solid #ffffff1b",
                        background: "#ffffff0b",
                        color: user.isActive ? "#e8a65d" : "#61dba1",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                      }}
                      title={user.isActive ? "غیرفعال" : "فعال"}
                    >
                      <Power size={14} />
                    </button>
                    <button
                      onClick={() => deleteUser(user.id)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        border: "1px solid #ffffff1b",
                        background: "#ffffff0b",
                        color: "#e77b83",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                      }}
                      title="حذف"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* مدال ثبت/ویرایش */}
      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "#050912b8",
            zIndex: 50,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            padding: 12,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 480,
              maxHeight: "90vh",
              overflow: "auto",
              background: "linear-gradient(145deg, #303b51, #222d42)",
              border: "1px solid #ffffff22",
              borderRadius: 23,
              padding: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h2 style={{ fontSize: 17, margin: 0 }}>
                {editingUser ? "ویرایش کاربر" : "ثبت کاربر جدید"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  background: "#ffffff12",
                  border: 0,
                  color: "white",
                  borderRadius: 10,
                  width: 32,
                  height: 32,
                  cursor: "pointer",
                  fontSize: 18,
                }}
              >
                ×
              </button>
            </div>
            <p style={{ color: "#a9b4c8", fontSize: 12, textAlign: "center" }}>
              فرم کامل در فاز بعدی پیاده‌سازی می‌شود.
            </p>
          </div>
        </div>
      )}

      {/* نوار پایین */}
      <nav
        style={{
          position: "fixed",
          bottom: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(100%, 480px)",
          height: 68,
          background: "#252b39f2",
          backdropFilter: "blur(16px)",
          borderTop: "1px solid #ffffff16",
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          zIndex: 10,
        }}
      >
        <button
          onClick={() => router.push("/dashboard")}
          style={{ background: "none", border: 0, color: "#a9b4c8", display: "grid", gap: 3, justifyItems: "center", fontSize: 10, cursor: "pointer" }}
        >
          <Home size={20} />
          خانه
        </button>
        <button
          onClick={() => router.push("/users")}
          style={{ background: "none", border: 0, color: "#82b5f2", display: "grid", gap: 3, justifyItems: "center", fontSize: 10, cursor: "pointer" }}
        >
          <Users size={20} />
          کاربران
        </button>
        <button
          onClick={() => router.push("/messages")}
          style={{ background: "none", border: 0, color: "#a9b4c8", display: "grid", gap: 3, justifyItems: "center", fontSize: 10, cursor: "pointer" }}
        >
          <MessageSquare size={20} />
          پیام‌ها
        </button>
        <button
          onClick={() => router.push("/profile")}
          style={{ background: "none", border: 0, color: "#a9b4c8", display: "grid", gap: 3, justifyItems: "center", fontSize: 10, cursor: "pointer" }}
        >
          <Wallet size={20} />
          مالی
        </button>
      </nav>
    </main>
  );
}
