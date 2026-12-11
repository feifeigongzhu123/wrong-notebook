"use client";

import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { cropToDataUrl } from "@/lib/client-image";
import Portal from "./Portal";

export default function ImageCropper({
  src,
  onCancel,
  onDone,
}: {
  src: string;
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(4 / 3);
  const [area, setArea] = useState<Area | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    if (!area) return;
    setWorking(true);
    setError("");
    try {
      const dataUrl = await cropToDataUrl(src, area);
      onDone(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "裁剪失败");
      setWorking(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-white">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-9 items-center gap-1 rounded-full px-2 text-[13px] text-white/80"
        >
          <X size={18} />
          取消
        </button>
        <span className="text-[13px] font-medium">裁剪题目区域</span>
        <button
          type="button"
          onClick={confirm}
          disabled={working}
          className="flex h-9 items-center gap-1 rounded-full bg-white px-3 text-[13px] font-semibold text-ink"
        >
          {working ? (
            <Loader2 size={15} className="spinner" />
          ) : (
            <Check size={15} />
          )}
          完成
        </button>
      </div>

      <div className="relative flex-1">
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_area, pixels) => setArea(pixels)}
          showGrid
          objectFit="contain"
        />
      </div>

      <div className="space-y-4 px-6 pb-[calc(20px+env(safe-area-inset-bottom))] pt-5">
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAspect(4 / 3);
              setZoom(1);
            }}
            className={`rounded-full px-4 py-2 text-[12px] ${
              aspect > 1 ? "bg-white text-ink" : "border border-white/25 text-white/75"
            }`}
          >
            横向
          </button>
          <button
            type="button"
            onClick={() => {
              setAspect(3 / 4);
              setZoom(1);
            }}
            className={`rounded-full px-4 py-2 text-[12px] ${
              aspect < 1 ? "bg-white text-ink" : "border border-white/25 text-white/75"
            }`}
          >
            竖向
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setCrop({ x: 0, y: 0 });
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-white/75"
            aria-label="重置"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        <div className="flex items-center gap-3 text-white/70">
          <span className="text-[11px]">缩放</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-1 flex-1 accent-white"
          />
        </div>

        {error ? (
          <p className="text-center text-[12px] text-red-300">{error}</p>
        ) : (
          <p className="text-center text-[11px] text-white/40">
            只保留题目本身，去掉无关的页眉和空白
          </p>
        )}
      </div>
      </div>
    </Portal>
  );
}
