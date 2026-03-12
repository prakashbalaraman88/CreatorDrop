import UploadZone from "@/components/UploadZone";

const steps = [
  {
    icon: "⬆️",
    title: "Upload",
    desc: "Select your video — MP4, MOV, or WEBM",
  },
  {
    icon: "🤖",
    title: "AI Analyzes",
    desc: "Gemini 2.0 Flash reads your video and writes platform-perfect captions",
  },
  {
    icon: "✨",
    title: "Copy & Download",
    desc: "5 platform captions + 15 AI-styled thumbnails, ready instantly",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-5xl px-4 sm:px-6 py-4 flex items-center justify-between">
        <span className="text-xl sm:text-2xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          CreatorDrop
        </span>
        <span className="text-white/40 text-xs sm:text-sm hidden sm:block">
          No account needed · Free to try
        </span>
      </header>

      {/* Hero */}
      <section className="w-full max-w-3xl px-4 sm:px-6 pt-10 sm:pt-16 pb-8 sm:pb-12 text-center">
        <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-purple-300 text-xs font-medium mb-5 sm:mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
          Powered by Gemini 2.0 Flash + fal.ai
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight">
          Upload once.{" "}
          <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            Caption everywhere.
          </span>
        </h1>
        <p className="mt-4 sm:mt-5 text-white/50 text-base sm:text-lg max-w-xl mx-auto leading-relaxed px-2">
          Drop your Reel, Short, or TikTok — get AI-crafted captions for 5 platforms
          and 15 styled thumbnails in under 60 seconds.
        </p>
      </section>

      {/* Upload Zone */}
      <section className="w-full max-w-2xl px-4 sm:px-6 pb-10 sm:pb-12">
        <UploadZone />
      </section>

      {/* Steps */}
      <section className="w-full max-w-3xl px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {steps.map((step, i) => (
            <div
              key={i}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 text-center"
            >
              <div className="text-3xl mb-3">{step.icon}</div>
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                <h3 className="text-white font-semibold">{step.title}</h3>
              </div>
              <p className="text-white/40 text-sm leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
