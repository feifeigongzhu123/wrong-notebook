"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      return;
    }
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const timer = setTimeout(() => {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .catch(() => {
          // Service Worker 注册失败不影响正常使用
        });
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
