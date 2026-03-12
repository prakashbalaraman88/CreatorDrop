"use client";

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

export interface ExtractedFrame {
  timestamp: number;
  blob: Blob;
  dataUrl: string;
  isBestFrame?: boolean;
}

let ffmpegInstance: FFmpeg | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;

  const ffmpeg = new FFmpeg();
  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });

  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

export async function extractFrames(
  videoFile: File,
  bestFrameTimestamp: number,
  onProgress?: (msg: string) => void
): Promise<ExtractedFrame[]> {
  const ffmpeg = await getFFmpeg();

  onProgress?.("Loading video...");
  const videoData = await fetchFile(videoFile);
  await ffmpeg.writeFile("input.mp4", videoData);

  // Get video duration
  const duration = await getVideoDuration(videoFile);
  onProgress?.(`Video duration: ${duration.toFixed(1)}s`);

  const percentages = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85];
  const timestamps = percentages.map((p) => parseFloat((p * duration).toFixed(2)));

  // Add best frame timestamp if not already close to one of the percentage timestamps
  const allTimestamps: Array<{ ts: number; isBest: boolean }> = timestamps.map((ts) => ({
    ts,
    isBest: false,
  }));

  const bestTs = Math.min(bestFrameTimestamp, duration - 0.1);
  const isAlreadyIncluded = allTimestamps.some((t) => Math.abs(t.ts - bestTs) < 1.0);
  if (!isAlreadyIncluded) {
    allTimestamps.push({ ts: bestTs, isBest: true });
  } else {
    // Mark the closest one as best
    let closest = allTimestamps[0];
    let minDiff = Math.abs(closest.ts - bestTs);
    for (const t of allTimestamps) {
      const diff = Math.abs(t.ts - bestTs);
      if (diff < minDiff) {
        minDiff = diff;
        closest = t;
      }
    }
    closest.isBest = true;
  }

  const frames: ExtractedFrame[] = [];

  for (let i = 0; i < allTimestamps.length; i++) {
    const { ts, isBest } = allTimestamps[i];
    const outputName = `frame_${i}.png`;

    onProgress?.(`Extracting frame ${i + 1}/${allTimestamps.length} at ${ts.toFixed(1)}s...`);

    await ffmpeg.exec([
      "-ss",
      ts.toString(),
      "-i",
      "input.mp4",
      "-vframes",
      "1",
      "-q:v",
      "2",
      outputName,
    ]);

    const data = await ffmpeg.readFile(outputName);
    // Copy into a plain ArrayBuffer to satisfy TypeScript strict typing
    const rawBuffer: ArrayBuffer = data instanceof Uint8Array
      ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
      : new ArrayBuffer(0);
    const blob = new Blob([rawBuffer], { type: "image/png" });
    const dataUrl = URL.createObjectURL(blob);

    frames.push({ timestamp: ts, blob, dataUrl, isBestFrame: isBest });

    await ffmpeg.deleteFile(outputName);
  }

  await ffmpeg.deleteFile("input.mp4");

  return frames;
}

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    const url = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load video metadata"));
    };
    video.src = url;
  });
}
