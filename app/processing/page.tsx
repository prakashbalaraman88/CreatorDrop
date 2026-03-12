"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useVideo } from "@/context/VideoContext";
import { extractFrames } from "@/lib/extractFrames";

interface Step {
  id: string;
  label: string;
  status: "pending" | "running" | "done" | "error";
  detail?: string;
}

const PLATFORMS = ["instagram", "youtube_shorts", "youtube", "linkedin", "x"] as const;

export default function ProcessingPage() {
  const router = useRouter();
  const { videoFile, niche, setAnalysisResult, setExtractedFrames, setThumbnails } = useVideo();
  const hasStarted = useRef(false);

  const [steps, setSteps] = useState<Step[]>([
    { id: "upload", label: "Uploading video to AI...", status: "pending" },
    { id: "analyze", label: "Analyzing with Gemini 2.0 Flash...", status: "pending" },
    { id: "frames", label: "Extracting video frames...", status: "pending" },
    { id: "thumbnails", label: "Generating thumbnails (15 variations)...", status: "pending" },
  ]);

  const [frameProgress, setFrameProgress] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  function setStepStatus(id: string, status: Step["status"], detail?: string) {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status, detail: detail ?? s.detail } : s))
    );
  }

  useEffect(() => {
    if (!videoFile) {
      router.replace("/");
      return;
    }
    if (hasStarted.current) return;
    hasStarted.current = true;

    runProcessing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runProcessing() {
    try {
      // Step 1 & 2: Upload + Analyze with Gemini
      setStepStatus("upload", "running");

      const formData = new FormData();
      formData.append("video", videoFile!);
      formData.append("niche", niche);

      setStepStatus("upload", "done");
      setStepStatus("analyze", "running");

      let analysisData: ReturnType<typeof JSON.parse>;
      let framesData: Awaited<ReturnType<typeof extractFrames>>;

      // Run Gemini analysis and frame extraction in parallel
      const [analysisResult, extractedFramesResult] = await Promise.all([
        // Gemini analysis
        (async () => {
          const res = await fetch("/api/analyze", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Analysis failed");
          return data;
        })(),
        // Frame extraction
        (async () => {
          setStepStatus("frames", "running");
          // We'll use 0 as placeholder timestamp until Gemini responds
          // Actually we need to wait for Gemini to get best_frame_timestamp
          // For now, extract the 6 percentage frames immediately
          const frames = await extractFrames(videoFile!, 0, (msg) => {
            setFrameProgress(msg);
          });
          return frames;
        })(),
      ]);

      analysisData = analysisResult;
      framesData = extractedFramesResult;

      setAnalysisResult(analysisData);
      setStepStatus("analyze", "done");

      // Now extract the best frame specifically if we have the timestamp
      if (analysisData.best_frame_timestamp > 0) {
        try {
          const bestFrames = await extractFrames(
            videoFile!,
            analysisData.best_frame_timestamp,
            (msg) => setFrameProgress(msg)
          );
          // Merge: keep percentage frames but replace/add the best frame
          const merged = [...framesData];
          const bestFrame = bestFrames.find((f) => f.isBestFrame);
          if (bestFrame) {
            // Check if we already have a close frame
            const hasClose = merged.some(
              (f) => Math.abs(f.timestamp - bestFrame.timestamp) < 1.0
            );
            if (!hasClose) {
              merged.push({ ...bestFrame, isBestFrame: true });
            } else {
              // Mark the close one as best frame
              for (const f of merged) {
                if (Math.abs(f.timestamp - bestFrame.timestamp) < 1.0) {
                  f.isBestFrame = true;
                  break;
                }
              }
            }
          }
          framesData = merged;
        } catch {
          // Non-fatal: use frames we already have
        }
      }

      setExtractedFrames(framesData);
      setStepStatus("frames", "done");

      // Find the best frame for thumbnail generation
      const bestFrame =
        framesData.find((f) => f.isBestFrame) ||
        framesData[Math.floor(framesData.length / 2)];

      // Convert best frame blob to base64
      const base64 = await blobToBase64(bestFrame.blob);

      // Generate thumbnails for all 5 platforms in parallel
      setStepStatus("thumbnails", "running");

      const thumbnailResults = await Promise.all(
        PLATFORMS.map(async (platform) => {
          const res = await fetch("/api/generate-thumbnails", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageBase64: base64,
              platform,
              video_topic: analysisData.video_topic,
              suggested_title: analysisData.suggested_title,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `Thumbnail generation failed for ${platform}`);
          return { platform, urls: data.urls as string[] };
        })
      );

      setThumbnails(thumbnailResults);
      setStepStatus("thumbnails", "done");

      // Navigate to results
      setTimeout(() => router.push("/results"), 500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(message);
      // Mark running steps as error
      setSteps((prev) =>
        prev.map((s) => (s.status === "running" ? { ...s, status: "error" } : s))
      );
    }
  }

  function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // Remove the data URL prefix
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  const statusIcon = (status: Step["status"]) => {
    if (status === "done") return "✅";
    if (status === "running") return (
      <span className="inline-block w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
    );
    if (status === "error") return "❌";
    return <span className="inline-block w-5 h-5 rounded-full border-2 border-white/20" />;
  };

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🎬</div>
          <h1 className="text-3xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Working on it...
          </h1>
          <p className="text-white/40 mt-2">
            Analyzing <span className="text-white/60 font-medium">{videoFile?.name}</span>
          </p>
        </div>

        {/* Steps */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
          {steps.map((step) => (
            <div key={step.id} className="flex items-center gap-4">
              <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                {statusIcon(step.status)}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium ${
                    step.status === "running"
                      ? "text-white"
                      : step.status === "done"
                      ? "text-white/60"
                      : step.status === "error"
                      ? "text-red-400"
                      : "text-white/30"
                  }`}
                >
                  {step.label}
                </p>
                {step.id === "frames" && step.status === "running" && frameProgress && (
                  <p className="text-xs text-purple-400 mt-0.5 truncate">{frameProgress}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 space-y-3">
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={() => router.push("/")}
              className="text-white/60 text-sm hover:text-white transition-colors underline"
            >
              ← Start over
            </button>
          </div>
        )}

        {/* Tip */}
        {!error && (
          <p className="text-center text-white/20 text-xs">
            This usually takes 20–60 seconds depending on video length
          </p>
        )}
      </div>
    </main>
  );
}
