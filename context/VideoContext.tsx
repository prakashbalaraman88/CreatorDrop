"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export interface AnalysisResult {
  instagram: string;
  youtube_shorts: string;
  youtube_title: string;
  x: string;
  linkedin: string;
  threads: string;
  best_frame_timestamp: number;
  suggested_title: string;
  video_topic: string;
}

export interface ExtractedFrame {
  timestamp: number;
  blob: Blob;
  dataUrl: string;
  isBestFrame?: boolean;
}

export type Platform = "instagram" | "youtube_shorts" | "youtube" | "linkedin" | "x";

export interface ThumbnailResult {
  platform: Platform;
  urls: string[];
}

interface VideoContextType {
  videoFile: File | null;
  setVideoFile: (file: File | null) => void;
  analysisResult: AnalysisResult | null;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  extractedFrames: ExtractedFrame[];
  setExtractedFrames: (frames: ExtractedFrame[]) => void;
  thumbnails: ThumbnailResult[];
  setThumbnails: (thumbnails: ThumbnailResult[]) => void;
  niche: string;
  setNiche: (niche: string) => void;
}

const VideoContext = createContext<VideoContextType | null>(null);

export function VideoProvider({ children }: { children: ReactNode }) {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [extractedFrames, setExtractedFrames] = useState<ExtractedFrame[]>([]);
  const [thumbnails, setThumbnails] = useState<ThumbnailResult[]>([]);
  const [niche, setNiche] = useState<string>("General");

  return (
    <VideoContext.Provider
      value={{
        videoFile,
        setVideoFile,
        analysisResult,
        setAnalysisResult,
        extractedFrames,
        setExtractedFrames,
        thumbnails,
        setThumbnails,
        niche,
        setNiche,
      }}
    >
      {children}
    </VideoContext.Provider>
  );
}

export function useVideo() {
  const ctx = useContext(VideoContext);
  if (!ctx) throw new Error("useVideo must be used within VideoProvider");
  return ctx;
}
