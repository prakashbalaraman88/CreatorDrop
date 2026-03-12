import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `You are an expert social media strategist for short-form video content.
Analyze this video carefully — the visuals, any spoken words, text on screen, mood, and topic.

Then generate platform-optimized captions for the following platforms. Return as JSON.

For each platform follow these exact rules:

INSTAGRAM:
- Max 2,200 characters
- First line must be a scroll-stopping hook (shown before "more" cutoff — keep under 125 chars)
- Body: 3-5 sentences expanding on the hook
- 5-8 niche-relevant hashtags at the end (not generic spam)
- End with a soft CTA (e.g., "Save this for later" or "Tag someone who needs this")

YOUTUBE SHORTS:
- Max 500 characters
- Lead with the primary SEO keyword naturally in the first sentence
- Include 3 searchable hashtags (#Shorts mandatory as one of them)
- Suggest a separate video title (max 60 chars, SEO optimized)

X (TWITTER):
- Max 280 characters total
- One punchy, opinionated or curiosity-driven statement
- Maximum 2 hashtags, only if they add value
- No filler phrases

LINKEDIN:
- Max 1,300 characters
- Professional but conversational tone
- Start with a bold insight or surprising stat related to the video topic
- 3 short paragraphs: Hook → Insight → Takeaway
- No hashtags or maximum 2 very generic ones
- End with a question to drive comments

THREADS (META):
- Max 500 characters
- Casual, witty, relatable tone
- Can be a continuation thought or hot take based on the video
- 0-1 hashtags only

Also return:
- best_frame_timestamp: the timestamp in seconds of the most visually striking moment in the video
- suggested_title: a 6-8 word punchy title for the thumbnail text
- video_topic: a 1-sentence description of what this video is about

Return strictly valid JSON in this format:
{
  "instagram": "...",
  "youtube_shorts": "...",
  "youtube_title": "...",
  "x": "...",
  "linkedin": "...",
  "threads": "...",
  "best_frame_timestamp": 12,
  "suggested_title": "...",
  "video_topic": "..."
}`;

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const videoFile = formData.get("video") as File | null;
    const niche = (formData.get("niche") as string) || "General";

    if (!videoFile) {
      return NextResponse.json({ error: "No video file provided" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY not configured" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Upload the video file to Gemini Files API
    const videoBytes = await videoFile.arrayBuffer();
    const videoBuffer = Buffer.from(videoBytes);
    const mimeType = videoFile.type || "video/mp4";

    // Use the Files API to upload
    const uploadUrl = `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${apiKey}`;
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Command": "start, upload, finalize",
        "X-Goog-Upload-Header-Content-Length": videoBuffer.length.toString(),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": mimeType,
      },
      body: videoBuffer,
    });

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      return NextResponse.json(
        { error: `Failed to upload video to Gemini: ${errText}` },
        { status: 500 }
      );
    }

    const uploadData = await uploadResponse.json();
    const fileUri = uploadData.file?.uri;
    const fileName = uploadData.file?.name;

    if (!fileUri) {
      return NextResponse.json({ error: "No file URI returned from Gemini upload" }, { status: 500 });
    }

    // Poll until file is ACTIVE
    let fileState = uploadData.file?.state;
    let attempts = 0;
    while (fileState !== "ACTIVE" && attempts < 20) {
      await new Promise((r) => setTimeout(r, 2000));
      const statusRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${apiKey}`
      );
      const statusData = await statusRes.json();
      fileState = statusData.state;
      attempts++;
    }

    if (fileState !== "ACTIVE") {
      return NextResponse.json({ error: "Video file processing timed out" }, { status: 500 });
    }

    // Generate captions
    const niched_prompt = niche !== "General"
      ? `\n\nIMPORTANT CONTEXT: This video is in the "${niche}" niche. Tailor all captions, hashtags, and language specifically for the ${niche} audience and community.`
      : "";

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent([
      { text: SYSTEM_PROMPT + niched_prompt },
      {
        fileData: {
          mimeType,
          fileUri,
        },
      },
    ]);

    const responseText = result.response.text();

    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: "Could not parse JSON from Gemini response", raw: responseText },
        { status: 500 }
      );
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
