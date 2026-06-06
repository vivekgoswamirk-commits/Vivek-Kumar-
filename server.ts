import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// API health endpoint
app.get("/api/health", (req, res) => {
  const hasApiKey = !!process.env.GEMINI_API_KEY;
  res.json({ status: "ok", hasApiKey });
});

// Real-time AI generative endpoint
app.post("/api/website/generate", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ 
        error: "Gemini API Key is not configured. Please add GEMINI_API_KEY in the Settings > Secrets menu." 
      });
    }

    const { prompt, referenceStyle } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Please provide a valid text prompt description." });
    }

    // Lazy initialization to prevent app crashing on startup if key is initially absent
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const styleInstruction = referenceStyle ? `Aesthetic style vibe: ${referenceStyle}.` : "";

    const systemInstruction = `
You are Santoshi AI, a world-class UI/UX designer and senior frontend architect.
Your task is to generate premium, modern, production-level, fully responsive single-page web applications and beautifully animated layouts.
The design must be meticulous, balanced, have proper high contrast, generous negative space, and looks like a bespoke creation from a multi-million dollar digital design agency.

Design Requirements:
1. Palette & Theme: Take the vibe into consideration (Style: ${styleVibeDescription(referenceStyle)}). Craft and output high-quality HEX color values in the palette field. Utilize classes like 'bg-primary/10', 'text-accent', 'border-secondary/40' to map your palette.
2. Complete Structure: Build a fully structured layout. Must include a stylish sticky Navbar with functional links, an immersive detailed Hero section, a Features/Services grid with elegant hover cards, an interactive-looking Pricing tables or Product display, beautiful client testimonials/quotes, and a highly polished Footer.
3. Typography & Spacing: Choose high quality typography combinations (use standard Tailwind spacing models with varied margins 'py-16 sm:py-24'). Ensure all headings are punchy, bold, and modern (e.g. 'tracking-tight leading-none text-zinc-900').
4. Interactive Elements: Inject clean stylized input elements (such as an email signup field, pricing toggle, search input) and multiple custom styled CTA buttons (e.g. focus primary actions and outlines).
5. Real-Time Iconography: Include beautiful Lucide icons throughout the design using standard syntax: <i data-lucide="icon-name" class="w-4 h-4 text-accent inline-block mr-1"></i>. Make sure to choose valid Lucide icon names like 'sparkles', 'check', 'arrow-right', 'laptop', 'activity', 'cpu', 'shield', etc. Always apply custom width and height classes.
6. Authentic Content: Do not output dry generic placeholders like 'Lorem Ipsum' or dummy tags. Write highly engaging, realistic, custom sales copy and feature descriptions tailored precisely to the user's prompt.
7. Fluid Animations & Micro-Interactions: Since Animate.css is preloaded inside the template, make the interface feel deeply premium and immersive! Inject beautiful entrance animations (e.g. adding scroll/load triggers or class tags like 'animate__animated animate__fadeInUp', 'animate__animated animate__fadeIn', or custom delays) and custom hover transition states ('hover:scale-[1.03] hover:-translate-y-1 hover:shadow-lg active:scale-95 transition-all duration-300') on CTA buttons, services boxes, icons, and hero titles.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Design a premium website/landing page based on the following user prompt instruction: "${prompt}". ${styleInstruction}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A stylish, professional title for the website (e.g. 'Vesper // Creative Spatial Engine')"
            },
            explanation: {
              type: Type.STRING,
              description: "Brief professional explanation outlining your color selection, spatial alignment choices, and interactive guidelines."
            },
            palette: {
              type: Type.OBJECT,
              properties: {
                primary: { type: Type.STRING, description: "HEX color code of the primary emphasis shade" },
                secondary: { type: Type.STRING, description: "HEX color code of the secondary anchor shade" },
                accent: { type: Type.STRING, description: "HEX color code of the vibrant highlights accent shade" },
                bg: { type: Type.STRING, description: "HEX color code of the canvas layout background container" },
                text: { type: Type.STRING, description: "HEX color code of primary legible body typography text" }
              },
              required: ["primary", "secondary", "accent", "bg", "text"]
            },
            html: {
              type: Type.STRING,
              description: "Complete raw single-page responsive HTML framework block. This code must contain all layout columns, interactive elements, detailed copy, navigation, forms, and fully configured <i data-lucide='icon-name'></i> icons."
            },
            seoTags: {
              type: Type.STRING,
              description: "Relevant search tags as a list of comma separated values"
            },
            sections: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Names of distinct styled component blocks configured inside the markup (e.g., ['Sticky Navbar', 'Sleek Hero Panel', 'Bento Services Grid', 'Contact Segment'])"
            }
          },
          required: ["title", "explanation", "palette", "html", "seoTags", "sections"]
        }
      }
    });

    let rawText = (response.text || "").trim();
    if (rawText.startsWith("```")) {
      rawText = rawText.replace(/^```[a-zA-Z0-9]*\n/, "").replace(/\n```$/, "").trim();
    }
    const websiteJson = JSON.parse(rawText || "{}");
    res.json(websiteJson);

  } catch (err: any) {
    console.error("Gemini live generation pipeline failure:", err);
    res.status(500).json({ error: err.message || "An unexpected error occurred during page synthesis." });
  }
});

// Cognitive chat message proxy endpoint
app.post("/api/chat/message", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ 
        error: "Gemini API Key is not configured. Please add GEMINI_API_KEY in the Settings > Secrets menu." 
      });
    }

    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Please provide a valid conversation messages array." });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Translate standard messages to GoogleGenAI multi-turn dialog context format
    const contents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : m.role === "system" ? "user" : m.role,
      parts: [{ text: m.content || "" }]
    }));

    const chatResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: "You are Santoshi AI, an advanced AI senior front-end software architect and UI/UX expert. Provide highly detailed, authoritative, extremely clean, professional markdown guides on code configurations, React layouts, or Tailwind architectures.",
      }
    });

    res.json({ message: chatResponse.text || "I was unable to formulate a cognitive response. Let's draft a new design strategy." });
  } catch (err: any) {
    console.error("Cognitive chat pipeline failure:", err);
    res.status(500).json({ error: err.message || "An unexpected cognitive server error occurred during communication." });
  }
});

function styleVibeDescription(vibe: string): string {
  switch (vibe) {
    case "Midnight Matte":
      return "Futuristic matte grids, deep cosmic indigo and black slate background shades, white minimalist typography with clean neon sky highlights.";
    case "Neon Cybernetic Slates":
      return "Aggressive high-tech dark background plates, vivid hyper neon cyan, emerald or fuchsia details, high-density elements, tactical lines.";
    case "Warm Ivory Bauhaus":
      return "Gorgeous cozy soft beige or warm ivory background canvas, elegant serif pairing, deep charcoal typography text, bold amber accents, elegant white content card tiles.";
    case "Emerald Mono":
      return "Sleek monochromatic dark scale layout accented with intense emerald green details, clean monospaced layout elements, code highlights.";
    default:
      return "Balanced premium universal layout with cohesive branding tints.";
  }
}

// Vite and Static assets integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Santoshi AI node server listening on port ${PORT}`);
  });
}

startServer();
