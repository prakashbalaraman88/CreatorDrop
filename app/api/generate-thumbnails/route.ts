import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";

const platformRatios: Record<string, string> = {
  instagram: "9:16",
  youtube_shorts: "9:16",
  youtube: "16:9",
  linkedin: "1:1",
  x: "16:9",
};

const platformLabels: Record<string, string> = {
  instagram: "Instagram",
  youtube_shorts: "YouTube Shorts",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  x: "X (Twitter)",
};

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, platform, video_topic, suggested_title } = body;

    if (!imageBase64 || !platform) {
      return NextResponse.json({ error: "Missing imageBase64 or platform" }, { status: 400 });
    }

    const apiKey = process.env.FAL_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "FAL_API_KEY not configured" }, { status: 500 });
    }

    fal.config({ credentials: apiKey });

    const ratio = platformRatios[platform] || "16:9";
    const platformName = platformLabels[platform] || platform;

    const prompt = `You are designing a high-performing social media thumbnail for a ${platformName} video about: ${video_topic}.

Take this video frame as the base image. Apply the following:
1. Enhance the image — boost contrast, increase vibrancy and sharpness, make colors pop
2. Add the title text: "${suggested_title}" — use bold white sans-serif font, add a dark shadow or semi-transparent background behind text for readability
3. Position the title in the lower third of the image
4. Add a subtle gradient overlay from transparent to dark at the bottom
5. Format the final image at ${ratio} ratio
6. The result must look like a thumbnail created by a top 1% content creator — eye-catching, clean, professional

Do NOT add any watermarks, logos, or extra text beyond the title.`;

    const result = await fal.subscribe("fal-ai/nano-banana-2", {
      input: {
        prompt,
        image_url: `data:image/png;base64,${imageBase64}`,
        num_images: 3,
      },
    });

    interface FalImage { url: string }
    interface FalResult { images?: FalImage[] }
    const falResult = result as { data: FalResult };
    const images = falResult.data?.images || [];
    const urls = images.map((img: FalImage) => img.url);

    return NextResponse.json({ urls });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
