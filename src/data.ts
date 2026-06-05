import { GeneratedWebsite } from "./types";

export const SAMPLE_PROMPTS = [
  {
    title: "Vesper 3D Designer Portfolio",
    category: "Portfolio",
    vibe: "Midnight Matte",
    prompt: "Create an ultra-premium visual portfolio for a 3D designer featuring dark futuristic matte grids, microscopic monospaced details, neon accent lines, and beautiful section folders."
  },
  {
    title: "Verdant Brew Coffee House",
    category: "Food & Beverage",
    vibe: "Warm Ivory Bauhaus",
    prompt: "Design an organic artisan coffee house landing page with elegant serif typography, generous white space, soft ivory tiles, and a cozy warm minimalist menu grid."
  },
  {
    title: "Chronos Ledger",
    category: "Fintech",
    vibe: "Neon Cybernetic Slates",
    prompt: "Craft a modern wealth dashboard layout with a highly technical dark slate structure, sleek neon data rows, thin grid dividers, and precise border highlights."
  }
];

export const PREGENERATED_WEBSITES: Record<string, GeneratedWebsite> = {
  "Vesper 3D Designer Portfolio": {
    title: "VESPER // 3D DIRECTION & DESIGN",
    explanation: "High fidelity futuristic 3D design portfolio under a sleek dark space matte grid scheme.",
    palette: {
      primary: "#6366f1",
      secondary: "#4338ca",
      accent: "#10b981",
      bg: "#09090b",
      text: "#f4f4f5"
    },
    seoTags: "portfolio, 3d, design, space, minimal",
    sections: ["Header", "Philosophy", "Works Gallery", "Process Pipeline", "Contact"],
    html: `
      <div class="bg-[#09090b] text-[#f4f4f5] min-h-screen font-sans border border-zinc-800 p-4 sm:p-8">
        <header class="max-w-6xl mx-auto flex items-center justify-between border-b border-zinc-800 pb-6 mb-12">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse"></span>
            <span class="font-mono text-xs tracking-widest uppercase text-zinc-400">VESPER.STUDIO</span>
          </div>
          <nav class="hidden sm:flex tracking-tight text-xs gap-6 text-zinc-400">
            <a href="#works" class="hover:text-white transition">WORKS</a>
            <a href="#philosophy" class="hover:text-white transition">PHILOSOPHY</a>
            <a href="#pipeline" class="hover:text-white transition">PIPELINE</a>
            <a href="#contact" class="hover:text-white transition">CONNECT</a>
          </nav>
        </header>

        <section class="max-w-4xl mx-auto py-12 text-center sm:text-left space-y-6">
          <span class="inline-block px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded font-mono text-[10px] uppercase tracking-wider">CREATIVE INTERACTIVE CONDUIT</span>
          <h1 class="text-4xl sm:text-6xl font-black tracking-tight leading-none text-white max-w-2xl">Reconstructing 3D visual geometry.</h1>
          <p class="text-zinc-400 text-sm sm:text-base max-w-lg leading-relaxed">Designing digital objects, simulated light matrices, and physical space experiences for modern visionary brands.</p>
        </section>

        <section id="works" class="max-w-6xl mx-auto py-12 border-t border-zinc-800">
          <h2 class="font-mono text-xs text-zinc-500 tracking-widest uppercase mb-8">// SELECTED SIMULATIONS</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-zinc-900/40 border border-zinc-800 p-4 rounded-xl hover:border-indigo-500/40 transition group cursor-pointer">
              <div class="aspect-video bg-zinc-800 rounded-lg mb-4 flex items-center justify-center font-mono text-xs text-zinc-600 transition group-hover:bg-zinc-700/50">SIMULATION_01</div>
              <h3 class="text-sm font-semibold text-white group-hover:text-indigo-400 transition">Liquid Chrome Engine</h3>
              <p class="text-zinc-500 text-[11px] mt-1">Real-time procedural mercury shaders.</p>
            </div>
            <div class="bg-zinc-900/40 border border-zinc-800 p-4 rounded-xl hover:border-indigo-500/40 transition group cursor-pointer">
              <div class="aspect-video bg-zinc-800 rounded-lg mb-4 flex items-center justify-center font-mono text-xs text-zinc-600 transition group-hover:bg-zinc-700/50">SIMULATION_02</div>
              <h3 class="text-sm font-semibold text-white group-hover:text-indigo-400 transition">Light Grid Prism</h3>
              <p class="text-zinc-500 text-[11px] mt-1">Procedural glass diffraction models.</p>
            </div>
            <div class="bg-zinc-900/40 border border-zinc-800 p-4 rounded-xl hover:border-indigo-500/40 transition group cursor-pointer">
              <div class="aspect-video bg-zinc-800 rounded-lg mb-4 flex items-center justify-center font-mono text-xs text-zinc-600 transition group-hover:bg-zinc-700/50">SIMULATION_03</div>
              <h3 class="text-sm font-semibold text-white group-hover:text-indigo-400 transition">Clay Sculpting Node</h3>
              <p class="text-zinc-500 text-[11px] mt-1">Microscopic tactile material layers.</p>
            </div>
          </div>
        </section>

        <footer id="contact" class="max-w-6xl mx-auto border-t border-zinc-800 pt-8 mt-16 text-xs flex justify-between text-zinc-500 font-mono">
          <span>&copy; VESPER PRODUCTION NODES</span>
          <span class="text-zinc-400 hover:text-white transition cursor-pointer">INITIATE_PING →</span>
        </footer>
      </div>
    `
  },
  "Verdant Brew Coffee House": {
    title: "VERDANT BREW // ARTISAN CAFE",
    explanation: "Organic artisan coffee brand landing page featuring soft ivory tiles and modern warm serif layout.",
    palette: {
      primary: "#1c1917",
      secondary: "#78350f",
      accent: "#15803d",
      bg: "#fafaf9",
      text: "#292524"
    },
    seoTags: "cafe, coffee, local, organic, minimal",
    sections: ["Navigation", "Hero Narrative", "House Blends Menu", "About Us", "Hours"],
    html: `
      <div class="bg-[#fafaf9] text-[#292524] min-h-screen font-serif p-6 sm:p-12">
        <header class="max-w-5xl mx-auto flex justify-between items-center pb-8 border-b border-stone-200">
          <h1 class="font-bold text-lg tracking-tight text-stone-900">Verdant Brew</h1>
          <nav class="hidden sm:flex gap-8 text-xs font-sans tracking-wide text-stone-500 font-medium uppercase">
            <a href="#menu" class="hover:text-stone-900">MENU</a>
            <a href="#about" class="hover:text-stone-900">ETHOS</a>
            <a href="#location" class="hover:text-stone-900">HOURS & LOCATION</a>
          </nav>
        </header>

        <section class="max-w-4xl mx-auto py-20 text-center space-y-6">
          <p class="font-sans text-xs tracking-widest text-[#15803d] font-bold uppercase">100% RESPONSIBLY FORAGED COFFEE</p>
          <h2 class="text-4xl sm:text-6xl font-light leading-tight text-stone-900">Sip slowly, stay content.</h2>
          <p class="text-stone-500 font-sans text-sm max-w-md mx-auto leading-relaxed">Our hand-sorted organic beans are roasted locally in tiny batches to capture complex floral undertones and soil accents.</p>
        </section>

        <section id="menu" class="max-w-5xl mx-auto py-16 border-t border-stone-200">
          <h3 class="font-sans text-xs tracking-widest text-stone-400 font-bold uppercase text-center mb-12">TODAY'S HARVEST ACCENTS</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8 font-sans">
            <div class="flex justify-between items-start pb-4 border-b border-stone-200">
              <div>
                <h4 class="font-semibold text-stone-900">Ethopian Yirgacheffe (Pour Over)</h4>
                <p class="text-xs text-stone-500 mt-1">Fruity floral notes with a dynamic jasmine aroma.</p>
              </div>
              <span class="font-semibold text-stone-900 text-sm">$5.5</span>
            </div>
            <div class="flex justify-between items-start pb-4 border-b border-stone-200">
              <div>
                <h4 class="font-semibold text-stone-900">Guatemalan Cold Drip</h4>
                <p class="text-xs text-stone-500 mt-1">Heavy dark cocoa finish infused with honey syrup.</p>
              </div>
              <span class="font-semibold text-stone-900 text-sm">$6.0</span>
            </div>
            <div class="flex justify-between items-start pb-4 border-b border-stone-200">
              <div>
                <h4 class="font-semibold text-stone-900">Matcha Pistachio Foam</h4>
                <p class="text-xs text-stone-500 mt-1">Velvety steamed double-matcha topped with crushed pistachio dust.</p>
              </div>
              <span class="font-semibold text-stone-900 text-sm">$6.5</span>
            </div>
            <div class="flex justify-between items-start pb-4 border-b border-stone-200">
              <div>
                <h4 class="font-semibold text-stone-900">Cardamom Infused Latte</h4>
                <p class="text-xs text-stone-500 mt-1">Light organic espresso swirled with rich seed-infused spices.</p>
              </div>
              <span class="font-semibold text-stone-900 text-sm">$6.0</span>
            </div>
          </div>
        </section>

        <footer class="max-w-5xl mx-auto border-t border-stone-200 pt-8 mt-16 text-[11px] font-sans text-stone-400 text-center uppercase tracking-wide">
          <span>&copy; 2026 Verdant Brew Co. All rights reserved.</span>
        </footer>
      </div>
    `
  },
  "Chronos Ledger": {
    title: "CHRONOS // WEALTH DECENTRALIZED",
    explanation: "Modern tech wealth tracker landing page with highly detailed cobalt slates, grid lines.",
    palette: {
      primary: "#1e293b",
      secondary: "#0284c7",
      accent: "#06b6d4",
      bg: "#0b1329",
      text: "#f1f5f9"
    },
    seoTags: "fintech, ledger, crypto, wealth, dashboard",
    sections: ["Top Nav", "Asset Status", "Performance Row", "Integration Cards", "Footer Info"],
    html: `
      <div class="bg-[#0b1329] text-[#f1f5f9] min-h-screen font-sans p-6 sm:p-10">
        <header class="max-w-6xl mx-auto flex items-center justify-between border border-slate-800 p-4 rounded-xl bg-slate-900/60 backdrop-blur mb-12">
          <div class="flex items-center gap-2">
            <span class="font-mono text-sm tracking-widest text-[#06b6d4] font-bold">CHRONOS_</span>
          </div>
          <span class="font-mono text-[9px] text-[#06b6d4] px-2 py-0.5 bg-[#06b6d4]/10 rounded border border-[#06b6d4]/25">NODE_ONLINE</span>
        </header>

        <section class="max-w-6xl mx-auto py-8">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 border border-slate-800 rounded-xl p-6 bg-slate-900/30">
              <span class="font-mono text-[10px] text-slate-500">LIQUID APY YIELD CONSOLE</span>
              <h2 class="text-3xl font-bold tracking-tight mt-2 text-white">Consolidated Cashflows</h2>
              <p class="text-xs text-slate-400 mt-1 max-w-md">Orchestrate and yield-farm stable balances across isolated decentralized chains securely with real-time audit triggers.</p>
              <div class="mt-8 pt-8 border-t border-slate-800 grid grid-cols-3 gap-4 font-mono">
                <div>
                  <div class="text-[10px] text-slate-500">GLOBAL APY</div>
                  <div class="text-xl font-bold text-[#06b6d4]">14.62%</div>
                </div>
                <div>
                  <div class="text-[10px] text-slate-500">VALUED AT</div>
                  <div class="text-xl font-bold text-white">$148,940</div>
                </div>
                <div>
                  <div class="text-[10px] text-slate-500">RISK_RATIO</div>
                  <div class="text-xl font-bold text-[#10b981]">0.02%</div>
                </div>
              </div>
            </div>
            <div class="border border-slate-800 rounded-xl p-6 bg-slate-900/50 flex flex-col justify-between">
              <div>
                <span class="font-mono text-[10px] text-slate-500">HARDWARE VALIDATION</span>
                <h3 class="text-lg font-bold mt-2 text-white">Safe Cold Sandbox</h3>
                <p class="text-xs text-slate-400 mt-1 leading-relaxed">Cryptographically signed on hardware micro-chips directly without unneeded centralized intermediary relays.</p>
              </div>
              <button class="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-[#06b6d4] text-[11px] font-mono rounded-lg transition border border-slate-700/60 uppercase">INITIATE LEDGER KEY</button>
            </div>
          </div>
        </section>

        <footer class="max-w-6xl mx-auto border-t border-slate-800/80 pt-6 mt-12 text-[10px] font-mono text-slate-500 flex justify-between">
          <span>&copy; 2026 CHRONOS PARADIGM DECENTRALIZED SYSTEM</span>
          <span>SYSTEM_SECURE_AUTH</span>
        </footer>
      </div>
    `
  }
};
