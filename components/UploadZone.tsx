"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVideo } from "@/context/VideoContext";

const NICHES = [
  "General",
  "Fitness",
  "Food",
  "Travel",
  "Business",
  "Beauty",
  "Interior Design",
  "Education",
  "Other",
];

const ACCEPTED_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const ACCEPTED_EXT = [".mp4", ".mov", ".webm"];

export default function UploadZone() {
  const router = useRouter();
  const { setVideoFile, niche, setNiche } = useVideo();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  function validateFile(file: File): string | null {
    if (
      !ACCEPTED_TYPES.includes(file.type) &&
      !ACCEPTED_EXT.some((e) => file.name.toLowerCase().endsWith(e))
    ) {
      return "Please upload an MP4, MOV, or WEBM video file.";
    }
    return null;
  }

  const handleFile = useCallback(
    (file: File) => {
      const err = validateFile(file);
      if (err) {
        setError(err);
        setSelectedFile(null);
        return;
      }
      setError(null);
      setSelectedFile(file);
      setVideoFile(file);
    },
    [setVideoFile]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => setIsDragging(false);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleStart = () => {
    if (!selectedFile) return;
    router.push("/processing");
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  return (
    <div className="w-full space-y-4">
      {/* Drag-and-drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer
          transition-all duration-200 select-none
          ${
            isDragging
              ? "border-purple-400 bg-purple-500/10 scale-[1.01]"
              : "border-white/20 hover:border-purple-400/60 active:border-purple-400/60 hover:bg-white/5"
          }
          ${selectedFile ? "border-green-400/60 bg-green-500/5" : ""}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXT.join(",")}
          className="hidden"
          onChange={onInputChange}
        />

        {selectedFile ? (
          <div className="space-y-2">
            <div className="text-4xl">✅</div>
            <p className="text-white font-semibold text-base sm:text-lg break-all">
              {selectedFile.name}
            </p>
            <p className="text-white/50 text-sm">{formatBytes(selectedFile.size)}</p>
            <p className="text-white/40 text-xs mt-1">Tap to change file</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-5xl">🎬</div>
            <p className="text-white text-lg sm:text-xl font-semibold">
              Tap to select your video
            </p>
            <p className="text-white/50 text-sm hidden sm:block">
              or drag & drop here
            </p>
            <p className="text-white/30 text-xs">MP4, MOV, WEBM — any size</p>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm text-center">
          {error}
        </div>
      )}

      {/* Niche selector */}
      <div className="flex items-center gap-3">
        <label className="text-white/60 text-sm whitespace-nowrap">Niche:</label>
        <select
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          className="flex-1 bg-white/10 border border-white/20 text-white rounded-xl px-4 py-2.5 text-sm
                     focus:outline-none focus:border-purple-400 cursor-pointer"
        >
          {NICHES.map((n) => (
            <option key={n} value={n} className="bg-gray-900 text-white">
              {n}
            </option>
          ))}
        </select>
      </div>

      {/* Start button */}
      <button
        onClick={handleStart}
        disabled={!selectedFile}
        className={`
          w-full py-4 rounded-2xl font-bold text-base sm:text-lg transition-all duration-200 select-none
          ${
            selectedFile
              ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 active:scale-95 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40"
              : "bg-white/10 text-white/30 cursor-not-allowed"
          }
        `}
      >
        {selectedFile ? "Start Analysis →" : "Select a video to continue"}
      </button>
    </div>
  );
}
