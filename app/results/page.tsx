"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useVideo, Platform } from "@/context/VideoContext";
import JSZip from "jszip";
import Image from "next/image";

const CAPTION_PLATFORMS = [
  { key: "instagram" as const, label: "Instagram", emoji: "📸", max: 2200 },
  { key: "youtube_shorts" as const, label: "YouTube", emoji: "▶️", max: 500 },
  { key: "x" as const, label: "X", emoji: "𝕏", max: 280 },
  { key: "linkedin" as const, label: "LinkedIn", emoji: "💼", max: 1300 },
  { key: "threads" as const, label: "Threads", emoji: "🧵", max: 500 },
];

const THUMBNAIL_PLATFORMS: { key: Platform; label: string; ratio: string }[] = [
  { key: "instagram", label: "Instagram", ratio: "9:16" },
  { key: "youtube_shorts", label: "YouTube Shorts", ratio: "9:16" },
  { key: "youtube", label: "YouTube", ratio: "16:9" },
  { key: "linkedin", label: "LinkedIn", ratio: "1:1" },
  { key: "x", label: "X (Twitter)", ratio: "16:9" },
];

export default function ResultsPage() {
  const router = useRouter();
  const { analysisResult, thumbnails } = useVideo();
  const [captionTab, setCaptionTab] = useState<string>("instagram");
  const [thumbnailPlatform, setThumbnailPlatform] = useState<Platform>("instagram");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [activePanel, setActivePanel] = useState<"captions" | "thumbnails">("captions");

  useEffect(() => {
    if (!analysisResult) {
      router.replace("/");
    }
  }, [analysisResult, router]);

  if (!analysisResult) return null;

  const captionMap: Record<string, string> = {
    instagram: analysisResult.instagram,
    youtube_shorts: analysisResult.youtube_shorts,
    x: analysisResult.x,
    linkedin: analysisResult.linkedin,
    threads: analysisResult.threads,
  };

  const currentCaption = captionMap[captionTab] || "";
  const currentPlatformMeta = CAPTION_PLATFORMS.find((p) => p.key === captionTab)!;
  const charCount = currentCaption.length;
  const charMax = currentPlatformMeta?.max || 2200;
  const charPercent = Math.min((charCount / charMax) * 100, 100);

  function copyToClipboard(text: string, fieldKey: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(null), 2000);
    });
  }

  const currentThumbnails = thumbnails.find((t) => t.platform === thumbnailPlatform);
  const currentThumbnailUrls = currentThumbnails?.urls || [];
  const currentRatio =
    THUMBNAIL_PLATFORMS.find((p) => p.key === thumbnailPlatform)?.ratio || "16:9";
  const totalThumbnails = thumbnails.reduce((acc, t) => acc + t.urls.length, 0);

  async function downloadImage(url: string, filename: string) {
    const res = await fetch(url);
    const blob = await res.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function downloadAll() {
    setDownloadingAll(true);
    try {
      const zip = new JSZip();
      for (const thumbGroup of thumbnails) {
        for (let i = 0; i < thumbGroup.urls.length; i++) {
          const url = thumbGroup.urls[i];
          const res = await fetch(url);
          const blob = await res.blob();
          const arrayBuffer = await blob.arrayBuffer();
          zip.file(`${thumbGroup.platform}_variation_${i + 1}.png`, arrayBuffer);
        }
      }
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = "creatordrop-thumbnails.zip";
      link.click();
      URL.revokeObjectURL(link.href);
    } finally {
      setDownloadingAll(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-white/10 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between flex-shrink-0">
        <button
          onClick={() => router.push("/")}
          className="text-white/40 hover:text-white active:text-white transition-colors text-sm flex items-center gap-1.5 py-1"
        >
          ← New video
        </button>
        <span className="text-base sm:text-lg font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          CreatorDrop
        </span>
        <div className="w-20 sm:w-24" />
      </header>

      {/* Topic badge */}
      {analysisResult.video_topic && (
        <div className="px-4 sm:px-6 py-2 border-b border-white/5 flex-shrink-0">
          <p className="text-white/40 text-xs sm:text-sm text-center line-clamp-2">
            <span className="text-white/60">Topic: </span>
            {analysisResult.video_topic}
          </p>
        </div>
      )}

      {/* Mobile panel switcher */}
      <div className="flex lg:hidden border-b border-white/10 flex-shrink-0">
        <button
          onClick={() => setActivePanel("captions")}
          className={`flex-1 py-3 text-sm font-semibold transition-colors border-b-2 select-none ${
            activePanel === "captions"
              ? "border-purple-500 text-purple-400"
              : "border-transparent text-white/40"
          }`}
        >
          📝 Captions
        </button>
        <button
          onClick={() => setActivePanel("thumbnails")}
          className={`flex-1 py-3 text-sm font-semibold transition-colors border-b-2 select-none ${
            activePanel === "thumbnails"
              ? "border-purple-500 text-purple-400"
              : "border-transparent text-white/40"
          }`}
        >
          🖼️ Thumbnails
        </button>
      </div>

      {/* Main content */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* ===== LEFT PANEL: Captions ===== */}
        <div
          className={`flex-1 lg:border-r border-white/10 flex flex-col overflow-hidden
            ${activePanel === "thumbnails" ? "hidden lg:flex" : "flex"}`}
        >
          <div className="px-4 sm:px-6 py-3 border-b border-white/10 flex-shrink-0 hidden lg:block">
            <h2 className="text-white font-semibold text-base sm:text-lg">Captions</h2>
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-white/10 overflow-x-auto flex-shrink-0">
            {CAPTION_PLATFORMS.map((p) => (
              <button
                key={p.key}
                onClick={() => setCaptionTab(p.key)}
                className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px flex-shrink-0 select-none
                  ${
                    captionTab === p.key
                      ? "border-purple-500 text-purple-400"
                      : "border-transparent text-white/40 active:text-white/70"
                  }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Caption content */}
          <div className="flex-1 flex flex-col p-4 sm:p-6 gap-3 sm:gap-4 overflow-auto">
            {/* YouTube title */}
            {captionTab === "youtube_shorts" && analysisResult.youtube_title && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-white/50 text-xs font-medium uppercase tracking-wider">
                    Video Title
                  </label>
                  <button
                    onClick={() => copyToClipboard(analysisResult.youtube_title, "yt_title")}
                    className="text-xs text-purple-400 hover:text-purple-300 transition-colors py-1 px-2"
                  >
                    {copiedField === "yt_title" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-white/80 text-sm font-medium">
                  {analysisResult.youtube_title}
                </div>
              </div>
            )}

            {/* Character count */}
            <div className="flex items-center justify-between">
              <span className="text-white/40 text-xs">
                {charCount.toLocaleString()} / {charMax.toLocaleString()} chars
              </span>
              <span
                className={`text-xs font-medium ${
                  charCount > charMax
                    ? "text-red-400"
                    : charCount > charMax * 0.9
                    ? "text-yellow-400"
                    : "text-green-400"
                }`}
              >
                {charCount > charMax ? "Over limit" : "OK"}
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  charPercent >= 100
                    ? "bg-red-500"
                    : charPercent >= 90
                    ? "bg-yellow-500"
                    : "bg-purple-500"
                }`}
                style={{ width: `${charPercent}%` }}
              />
            </div>

            {/* Textarea */}
            <textarea
              readOnly
              value={currentCaption}
              className="flex-1 min-h-[200px] sm:min-h-[280px] bg-white/5 border border-white/10 rounded-xl p-3 sm:p-4 text-white/80 text-sm
                         resize-none focus:outline-none focus:border-purple-400/50 transition-colors leading-relaxed"
            />

            {/* Copy button */}
            <button
              onClick={() => copyToClipboard(currentCaption, "caption")}
              className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all select-none active:scale-95 ${
                copiedField === "caption"
                  ? "bg-green-600 text-white"
                  : "bg-purple-600 hover:bg-purple-500 text-white"
              }`}
            >
              {copiedField === "caption" ? "Copied ✓" : "Copy Caption"}
            </button>
          </div>
        </div>

        {/* ===== RIGHT PANEL: Thumbnails ===== */}
        <div
          className={`flex-1 flex flex-col overflow-hidden
            ${activePanel === "captions" ? "hidden lg:flex" : "flex"}`}
        >
          <div className="px-4 sm:px-6 py-3 border-b border-white/10 flex-shrink-0 hidden lg:block">
            <h2 className="text-white font-semibold text-base sm:text-lg">Thumbnails</h2>
          </div>

          {/* Platform selector */}
          <div className="px-4 sm:px-6 pt-4 flex-shrink-0">
            <select
              value={thumbnailPlatform}
              onChange={(e) => setThumbnailPlatform(e.target.value as Platform)}
              className="w-full bg-white/10 border border-white/20 text-white rounded-xl px-4 py-2.5 text-sm
                         focus:outline-none focus:border-purple-400 cursor-pointer"
            >
              {THUMBNAIL_PLATFORMS.map((p) => (
                <option key={p.key} value={p.key} className="bg-gray-900">
                  {p.label} ({p.ratio})
                </option>
              ))}
            </select>
          </div>

          {/* Thumbnail grid */}
          <div className="flex-1 p-4 sm:p-6 overflow-auto">
            {currentThumbnailUrls.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {currentThumbnailUrls.map((url, i) => (
                  <div
                    key={i}
                    className="bg-white/5 border border-white/10 rounded-xl overflow-hidden"
                  >
                    <div className="relative w-full bg-black/40" style={{ paddingTop: "56.25%" }}>
                      <Image
                        src={url}
                        alt={`Thumbnail ${i + 1}`}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                      <span className="absolute top-2 left-2 bg-black/60 text-white/80 text-xs px-2 py-0.5 rounded-full">
                        {currentRatio}
                      </span>
                      <span className="absolute top-2 right-2 bg-black/60 text-white/60 text-xs px-2 py-0.5 rounded-full">
                        #{i + 1}
                      </span>
                    </div>
                    <div className="p-3">
                      <button
                        onClick={() =>
                          downloadImage(
                            url,
                            `creatordrop_${thumbnailPlatform}_v${i + 1}.png`
                          )
                        }
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 active:bg-white/30 rounded-lg text-white/70 hover:text-white text-xs font-medium transition-all active:scale-95 select-none"
                      >
                        ⬇️ Download PNG
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-40 text-white/30 text-sm">
                No thumbnails available for this platform.
              </div>
            )}
          </div>

          {/* Download All */}
          {thumbnails.length > 0 && (
            <div className="px-4 sm:px-6 pb-4 sm:pb-6 flex-shrink-0">
              <button
                onClick={downloadAll}
                disabled={downloadingAll}
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500
                           disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-semibold text-sm
                           transition-all active:scale-95 select-none"
              >
                {downloadingAll
                  ? "Preparing ZIP..."
                  : `⬇️ Download All ${totalThumbnails} Thumbnails (ZIP)`}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
