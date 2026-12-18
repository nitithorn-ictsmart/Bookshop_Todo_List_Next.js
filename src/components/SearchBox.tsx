"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

// ช่องค้นหาเดียว: พิมพ์แล้วเปลี่ยน URL เป็น ?q=... ให้เซิร์ฟเวอร์ render รายการใหม่
// (ไม่มีการเรียก /api จากเบราว์เซอร์)
export default function SearchBox({ initial }: { initial: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initial);
  const lastApplied = useRef(initial.trim());

  useEffect(() => {
    const q = value.trim();
    if (q === lastApplied.current) return;
    const t = setTimeout(() => {
      lastApplied.current = q;
      router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, {
        scroll: false,
      });
    }, 300);
    return () => clearTimeout(t);
  }, [value, pathname, router]);

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <input
        className={input}
        placeholder="ค้นหา ชื่อหนังสือ / ผู้แต่ง / สำนักพิมพ์ / ISBN / ปี"
        value={value}
        maxLength={100}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
}
