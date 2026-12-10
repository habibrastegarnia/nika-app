"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Send } from "lucide-react";

type PublicPost = { id: string; authorName: string; unitNumber: string; content: string; createdAt: string };
export default function PublicMessagesPage() {
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const load = async () => {
    try {
      const response = await fetch("/api/public-posts", { cache: "no-store" });
      const data = await response.json() as { error?: string; publicPosts?: PublicPost[] };
      if (response.ok) setPosts(data.publicPosts ?? []);
      else setError(data.error ?? "دریافت پیام‌ها ناموفق بود");
    } catch { setError("خطا در دریافت پیام‌ها"); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const submit = async () => {
    if (!content.trim()) return setError("متن پیام را بنویسید");
    setSending(true); setError("");
    try {
      const response = await fetch("/api/public-posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) { setError(data.error ?? "ثبت پیام ناموفق بود"); return; }
      setContent("");
      await load();
    } catch { setError("ثبت پیام ناموفق بود"); }
    finally { setSending(false); }
  };
  return <section className="messages-page public-messages-page">
    <div className="messages-page-head"><Link href="/dashboard" aria-label="بازگشت به خانه"><ArrowRight size={20} /></Link><h2>پیام‌های عمومی کاربران</h2><MessageCircle size={21} /></div>
    <div className="public-message-compose"><textarea rows={3} value={content} onChange={event => setContent(event.target.value)} placeholder="پیام خود را برای همه ساکنان بنویسید..." /><button disabled={sending} onClick={submit}><Send size={16} /> {sending ? "در حال ثبت..." : "ثبت پیام"}</button></div>
    {error && <p className="messages-error">{error}</p>}
    {loading ? <p className="messages-empty">در حال دریافت پیام‌ها...</p> : posts.length === 0 ? <p className="messages-empty">هنوز پیامی ثبت نشده است.</p> : <div className="messages-list">{posts.map(post => <article className="message-item public-message-item" key={post.id}><div className="message-item-top"><strong>{post.authorName} <small>واحد {post.unitNumber}</small></strong><time>{new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(new Date(post.createdAt))}</time></div><p>{post.content}</p></article>)}</div>}
  </section>;
}
