import { useState, useEffect, useRef, FormEvent } from "react";
import { 
  Laptop, Tablet, Smartphone, Sparkles, Code, RefreshCw, 
  Download, Globe, Check, Eye, Layout, ShieldAlert, Maximize2,
  Cloud, CloudUpload, Trash2, Calendar, FileText, AlertCircle, Sparkle, Copy,
  Edit, Image
} from "lucide-react";
import { SAMPLE_PROMPTS, PREGENERATED_WEBSITES } from "../data";
import { GeneratedWebsite } from "../types";
import { 
  saveProjectToFirestore, 
  loadProjectsFromFirestore, 
  deleteProjectFromFirestore, 
  DbProject,
  getFirebaseInstance,
  saveSubmissionToFirestore,
  loadSubmissionsFromFirestore,
  deleteSubmissionFromFirestore,
  DbSubmission
} from "../firebase";

interface EditableElement {
  id: string;
  type: "text" | "image";
  tag: string;
  originalValue: string;
  currentValue: string;
  label: string;
}

const STOCK_PHOTOS = [
  {
    category: "Technology & Workspace",
    photos: [
      { name: "Minimalist Coding Desk", url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80" },
      { name: "Sleek Workspace Coffee", url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80" },
      { name: "Neon Smart Desk Setup", url: "https://images.unsplash.com/photo-1587831990711-23ca6441447b?auto=format&fit=crop&w=800&q=80" },
      { name: "Mechanical Keyboard Close-up", url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80" },
      { name: "Cloud Server Neon Racks", url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    category: "Corporate & Business",
    photos: [
      { name: "Modern Office Architectural Glass", url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80" },
      { name: "Team Collaborative Brainstorm", url: "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?auto=format&fit=crop&w=800&q=80" },
      { name: "Executive Workspace Meeting", url: "https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=800&q=80" },
      { name: "Creative Agency Studio Desk", url: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    category: "Product & Artisanal",
    photos: [
      { name: "Pour Over Coffee Brewing", url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80" },
      { name: "Specialty Cafe Espressos", url: "https://images.unsplash.com/photo-1507133750040-4a8f57021571?auto=format&fit=crop&w=800&q=80" },
      { name: "Minimalist Clay Ceramics", url: "https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=800&q=80" },
      { name: "Luxury Black Smartwatch", url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80" }
    ]
  },
  {
    category: "Portraits & Avatars",
    photos: [
      { name: "Male Active Developer Portrait", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80" },
      { name: "Female Product Designer Portrait", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80" },
      { name: "Startup Tech Founder Portrait", url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80" },
      { name: "Warm Friendly Help Expert", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80" }
    ]
  },
  {
    category: "Scenic & Artistic",
    photos: [
      { name: "Vivid Cosmic Star Galaxy", url: "https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=800&q=80" },
      { name: "Misty Pine Mountain Hills", url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80" },
      { name: "Abstract Warm Pastel Shapes", url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80" }
    ]
  }
];

function extractEditableElements(html: string): EditableElement[] {
  const elements: EditableElement[] = [];
  if (!html) return elements;

  // 1. Extract Images
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  let imgIdx = 1;
  while ((match = imgRegex.exec(html)) !== null) {
    const src = match[1];
    if (src && !src.startsWith("data:") && !elements.find(e => e.currentValue === src)) {
      elements.push({
        id: `img_${imgIdx++}`,
        type: "image",
        tag: "img",
        originalValue: src,
        currentValue: src,
        label: `Photo / Image #${imgIdx - 1}`
      });
    }
  }

  // 2. Extract Headings (H1, H2, H3, H4)
  const headingRegex = /<(h1|h2|h3|h4)[^>]*>([\s\S]*?)<\/h1|h2|h3|h4>/gi;
  let headingIdx = 1;
  const tempHtml = html;
  const headings = tempHtml.matchAll(/<(h1|h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/gi);
  for (const hMatch of headings) {
    const tag = hMatch[1];
    const content = hMatch[2].trim();
    const cleanContent = content.replace(/<[^>]*>/g, "").trim();
    if (cleanContent && cleanContent.length > 2 && cleanContent.length < 150) {
      if (!elements.find(e => e.originalValue === content)) {
        elements.push({
          id: `heading_${headingIdx++}`,
          type: "text",
          tag,
          originalValue: content,
          currentValue: cleanContent,
          label: `${tag.toUpperCase()} Heading`
        });
      }
    }
  }

  // 3. Extract Buttons
  const buttons = tempHtml.matchAll(/<(button)[^>]*>([\s\S]*?)<\/button>/gi);
  let btnIdx = 1;
  for (const bMatch of buttons) {
    const content = bMatch[2].trim();
    const cleanContent = content.replace(/<[^>]*>/g, "").trim();
    if (cleanContent && cleanContent.length > 1 && cleanContent.length < 50) {
      if (!elements.find(e => e.originalValue === content)) {
        elements.push({
          id: `btn_${btnIdx++}`,
          type: "text",
          tag: "button",
          originalValue: content,
          currentValue: cleanContent,
          label: `Button label #${btnIdx - 1}`
        });
      }
    }
  }

  // 4. Extract Paragraphs
  const paragraphs = tempHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi);
  let pIdx = 1;
  for (const pMatch of paragraphs) {
    const content = pMatch[1].trim();
    const cleanContent = content.replace(/<[^>]*>/g, "").trim();
    if (cleanContent && cleanContent.length > 8 && cleanContent.length < 400 && !content.includes("<script")) {
      if (!elements.find(e => e.originalValue === content)) {
        elements.push({
          id: `p_${pIdx++}`,
          type: "text",
          tag: "p",
          originalValue: content,
          currentValue: cleanContent,
          label: `Paragraph text #${pIdx - 1}`
        });
      }
    }
  }

  return elements;
}

interface AIBuilderProps {
  currentUser: {
    uid?: string;
    email: string;
    displayName?: string;
    photoURL?: string;
    isSimulated?: boolean;
  } | null;
  selectedProjectId?: string | null;
  onClearSelectedProjectId?: () => void;
  startNewDesignTrigger?: number;
}

export default function AIBuilder({ 
  currentUser, 
  selectedProjectId, 
  onClearSelectedProjectId, 
  startNewDesignTrigger 
}: AIBuilderProps) {
  const [prompt, setPrompt] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");
  const [styleVibe, setStyleVibe] = useState("Midnight Matte");
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeTab, setActiveTab] = useState<"preview" | "code" | "edit" | "submissions">("preview");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationLogs, setGenerationLogs] = useState<string[]>([]);
  const [hasApiKey, setHasApiKey] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Form Submissions states
  const [projectSubmissions, setProjectSubmissions] = useState<DbSubmission[]>([]);
  const [isSubmissionsLoading, setIsSubmissionsLoading] = useState(false);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);

  // Visual Editor states
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [localTextValue, setLocalTextValue] = useState<string>("");
  const [customImageUrl, setCustomImageUrl] = useState<string>("");
  const [editorActiveSection, setEditorActiveSection] = useState<"identity" | "photos" | "texts">("identity");
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);

  const updateWebsiteTitle = (newTitle: string) => {
    if (!website) return;
    let updatedHtml = website.html;
    updatedHtml = updatedHtml.replace(/<title>[\s\S]*?<\/title>/gi, `<title>${newTitle}</title>`);
    setWebsite({
      ...website,
      title: newTitle,
      html: updatedHtml
    });
  };

  const updateEditableElement = (originalVal: string, newVal: string, elementType: "text" | "image") => {
    if (!website) return;
    let updatedHtml = website.html;
    updatedHtml = updatedHtml.split(originalVal).join(newVal);
    setWebsite({
      ...website,
      html: updatedHtml
    });

    setEditSuccessMsg("Synced live updates!");
    setTimeout(() => {
      setEditSuccessMsg(null);
    }, 2050);
  };

  // Mobile navigation switch helpers
  const [mobileActiveTab, setMobileActiveTab] = useState<"configure" | "preview">("configure");

  // Real Web Publishing States
  const [publishStatus, setPublishStatus] = useState<"idle" | "publishing" | "success" | "error">("idle");
  const [publishedUrl, setPublishedUrl] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  // Default initial generated page
  const [website, setWebsite] = useState<GeneratedWebsite | null>({
    title: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].title,
    explanation: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].explanation,
    palette: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].palette,
    html: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].html,
    seoTags: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].seoTags,
    sections: PREGENERATED_WEBSITES["Vesper 3D Designer Portfolio"].sections,
  });

  const [deploymentStatus, setDeploymentStatus] = useState<"idle" | "deploying" | "success">("idle");
  const [deploymentUrl, setDeploymentUrl] = useState("");

  const logsIntervalRef = useRef<any>(null);

  // Cloud Storage States
  const [cloudProjects, setCloudProjects] = useState<DbProject[]>([]);
  const [leftTab, setLeftTab] = useState<"generate" | "cloud">("generate");
  const [isCloudLoading, setIsCloudLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Left sidebar project selection listener
  useEffect(() => {
    if (selectedProjectId && cloudProjects.length > 0) {
      const match = cloudProjects.find(p => p.id === selectedProjectId);
      if (match) {
        loadSavedCloudPage(match);
        if (onClearSelectedProjectId) {
          onClearSelectedProjectId();
        }
      }
    }
  }, [selectedProjectId, cloudProjects]);

  // Left sidebar start new design canvas listener
  useEffect(() => {
    if (startNewDesignTrigger && startNewDesignTrigger > 0) {
      setWebsite({
        title: "Untitled Layout",
        explanation: "Started a fresh high fidelity layout skeleton.",
        palette: {
          primary: "#14b8a6",
          secondary: "#0f172a",
          accent: "#f59e0b",
          bg: "#ffffff",
          text: "#0f172a"
        },
        html: `
          <div className="bg-white min-h-screen font-sans flex items-center justify-center p-6 text-center">
            <div className="max-w-md space-y-4">
              <i data-lucide="sparkles" class="w-12 h-12 text-teal-500 mx-auto animate-bounce"></i>
              <h1 class="text-3xl font-black text-slate-900 leading-tight">Your New Canvas</h1>
              <p class="text-xs text-slate-500 leading-relaxed font-sans">This is a fresh interactive Santoshi blueprint. Use the editor below or chat with the AI copilot to build out dynamic segments, lead forms, pricing structures, and stunning designs.</p>
              <div class="flex items-center justify-center gap-2">
                <span class="px-3 py-1 bg-teal-50 text-teal-700 text-[10px] font-bold uppercase rounded border border-teal-200">Interactive Canvas</span>
              </div>
            </div>
          </div>
        `,
        seoTags: {
          description: "New page layout designed with Santoshi AI.",
          keywords: "Ai, landing, builder"
        },
        sections: []
      } as any);
      setStyleVibe("Midnight Matte");
    }
  }, [startNewDesignTrigger]);

  useEffect(() => {
    // Check backend health for API key status
    fetch("/api/health")
      .then(res => {
        if (!res.ok) throw new Error("Not OK");
        return res.json();
      })
      .then(data => {
        setHasApiKey(!!data.hasApiKey);
      })
      .catch(() => {
        setHasApiKey(false); // Sane fallback for offline sandbox
      });
  }, []);

  // Fetch projects when user state is ready
  useEffect(() => {
    if (currentUser) {
      loadUserProjects();
    } else {
      setCloudProjects([]);
    }
  }, [currentUser]);

  // Load form submissions when active website transitions
  useEffect(() => {
    const activeProjId = website ? (website as any).id : null;
    if (activeProjId) {
      loadActiveProjectSubmissions(activeProjId);
    } else {
      setProjectSubmissions([]);
    }
  }, [website]);

  const loadActiveProjectSubmissions = async (projectId: string) => {
    setIsSubmissionsLoading(true);
    setSubmissionsError(null);
    try {
      const results = await loadSubmissionsFromFirestore(projectId);
      setProjectSubmissions(results);
    } catch (e: any) {
      console.error("Failed loading submissions:", e);
      setSubmissionsError("Unable to retrieve submissions for this design node.");
    } finally {
      setIsSubmissionsLoading(false);
    }
  };

  const loadUserProjects = async () => {
    if (!currentUser) return;
    setIsCloudLoading(true);
    setCloudError(null);
    try {
      const projs = await loadProjectsFromFirestore(currentUser.uid || currentUser.email);
      setCloudProjects(projs);
      // Dispatch custom DOM event to alert the App shell sidebar of updated projects
      window.dispatchEvent(new CustomEvent("SANTOSHI_PROJECTS_UPDATED", { detail: projs }));
    } catch (e: any) {
      console.error(e);
      setCloudError("Could not query your cloud projects directory. Ensure database structure rules are deployed.");
    } finally {
      setIsCloudLoading(false);
    }
  };

  const triggerAnimationLogs = () => {
    setGenerationLogs([]);
    const messages = [
      "📡 Contacting Santoshi AI Quantum Nodes...",
      "⚙️ Extracting visual design token descriptors...",
      "🎨 Auto-mapping premium modern color palette...",
      "📐 Orchestrating responsive UI grid columns...",
      "⚡ Injecting tactile micro-animation frames...",
      "🧩 Integrating Lucide semantic icons vector sets...",
      "🚀 final-check: Packaging production HTML5 conduit...",
      "✅ Web synthesis operational!"
    ];

    let count = 0;
    logsIntervalRef.current = setInterval(() => {
      if (count < messages.length) {
        setGenerationLogs(prev => [...prev, messages[count]]);
        count++;
      } else {
        clearInterval(logsIntervalRef.current);
      }
    }, 600);
  };

  const handleGenerate = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGenerationError(null);
    setDeploymentStatus("idle");
    setPublishStatus("idle");
    setPublishedUrl("");
    triggerAnimationLogs();

    try {
      const response = await fetch("/api/website/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          referenceStyle: styleVibe
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate website.");
      }

      const generatedId = "proj_" + Math.random().toString(36).substring(2, 11);
      const readyWebsite = {
        ...data,
        id: generatedId
      };

      setWebsite(readyWebsite);
      setActiveTab("preview");
      setMobileActiveTab("preview");

      // Auto-save generated website directly to database
      if (currentUser) {
        const payload: DbProject = {
          id: generatedId,
          userId: currentUser.uid || currentUser.email,
          title: readyWebsite.title,
          explanation: readyWebsite.explanation,
          palette: readyWebsite.palette,
          html: readyWebsite.html,
          seoTags: readyWebsite.seoTags,
          sections: readyWebsite.sections,
          styleVibe: styleVibe
        };
        await saveProjectToFirestore(payload);
        loadUserProjects();
      }
    } catch (err: any) {
      console.warn("Website synthesis sandbox fallback mode activated:", err.message);
      setGenerationError(err.message || "An unexpected error occurred during website synthesis.");
      // Fallback to high quality prefilled templates if key is missing or system limits reached
      const presetMatches = Object.keys(PREGENERATED_WEBSITES);
      const randomPreset = PREGENERATED_WEBSITES[selectedPreset] || PREGENERATED_WEBSITES[presetMatches[0]];

      if (randomPreset) {
        const generatedId = "proj_" + Math.random().toString(36).substring(2, 11);
        const fbWebsite = {
          title: randomPreset.title + " (Preset Mode)",
          explanation: "Displaying styled preview as your offline sandbox backup conduit.",
          palette: randomPreset.palette,
          html: randomPreset.html,
          seoTags: randomPreset.seoTags,
          sections: randomPreset.sections,
          id: generatedId
        };
        setWebsite(fbWebsite);
        setActiveTab("preview");
        setMobileActiveTab("preview");

        // Auto-save preset to cloud database
        if (currentUser) {
          const payload: DbProject = {
            id: generatedId,
            userId: currentUser.uid || currentUser.email,
            title: fbWebsite.title,
            explanation: fbWebsite.explanation,
            palette: fbWebsite.palette,
            html: fbWebsite.html,
            seoTags: fbWebsite.seoTags,
            sections: fbWebsite.sections,
            styleVibe: styleVibe
          };
          await saveProjectToFirestore(payload);
          loadUserProjects();
        }
      }
    } finally {
      clearInterval(logsIntervalRef.current);
      setIsGenerating(false);
    }
  };

  const handleSaveToCloud = async () => {
    if (!website || !currentUser) return;
    setSaveStatus("saving");
    setCloudError(null);
    try {
      const projectId = (website as any).id || "proj_" + Math.random().toString(36).substring(2, 11);
      
      const payload: DbProject = {
        id: projectId,
        userId: currentUser.uid || currentUser.email,
        title: website.title,
        explanation: website.explanation,
        palette: website.palette,
        html: website.html,
        seoTags: website.seoTags,
        sections: website.sections,
        styleVibe: styleVibe
      };

      await saveProjectToFirestore(payload);
      
      setWebsite({
        ...website,
        id: projectId
      } as any);

      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
      loadUserProjects();
    } catch (e: any) {
      console.error(e);
      setSaveStatus("error");
      setCloudError("Insufficient Perms or Storage Limit validation blocked secure cloud saving.");
    }
  };

  const handleDeleteFromCloud = async (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    if (!window.confirm("Are you sure you want to delete this design from your secure Cloud Projects database?")) return;

    try {
      await deleteProjectFromFirestore(projectId, currentUser.uid || currentUser.email);
      // If we deleted the active project, reset its ID identifier representation
      if (website && (website as any).id === projectId) {
        setWebsite({
          ...website,
          id: undefined
        } as any);
      }
      loadUserProjects();
    } catch (e: any) {
      console.error(e);
      alert("Could not satisfy delete constraints. Authenticate and try again.");
    }
  };

  const loadSavedCloudPage = (proj: DbProject) => {
    setWebsite({
      title: proj.title,
      explanation: proj.explanation,
      palette: proj.palette,
      html: proj.html,
      seoTags: proj.seoTags,
      sections: proj.sections,
      id: proj.id
    } as any);
    setStyleVibe(proj.styleVibe || "Midnight Matte");
    setActiveTab("preview");
    setMobileActiveTab("preview");
    setPublishStatus("idle");
    setPublishedUrl("");
  };

  const selectPresetPrompt = (p: typeof SAMPLE_PROMPTS[0]) => {
    setPrompt(p.prompt);
    setSelectedPreset(p.title);
    setStyleVibe(p.vibe);
    setPublishStatus("idle");
    setPublishedUrl("");
  };

  const handleDeploySimulation = () => {
    setDeploymentStatus("deploying");
    setTimeout(() => {
      setDeploymentStatus("success");
      const sub = (website?.title || "mystat").toLowerCase().replace(/[^a-z0-9]/g, "");
      setDeploymentUrl(`https://${sub || "santoshi"}-nodes.live-host.io`);
    }, 2500);
  };

  const handlePublishToWeb = async () => {
    if (!website) return;
    setPublishStatus("publishing");
    try {
      const projectId = (website as any).id || "proj_" + Math.random().toString(36).substring(2, 11);
      
      const payload: DbProject = {
        id: projectId,
        userId: currentUser ? (currentUser.uid || currentUser.email) : "public_sandbox_user",
        title: website.title,
        explanation: website.explanation,
        palette: website.palette,
        html: website.html,
        seoTags: website.seoTags,
        sections: website.sections,
        styleVibe: styleVibe
      };

      await saveProjectToFirestore(payload);
      
      setWebsite({
        ...website,
        id: projectId
      } as any);

      const livePath = `${window.location.origin}/view/${projectId}`;
      setPublishedUrl(livePath);
      setPublishStatus("success");
      
      if (currentUser) {
        loadUserProjects();
      }
    } catch (e) {
      console.error(e);
      setPublishStatus("error");
    }
  };

  const copyShareLink = () => {
    if (!publishedUrl) return;
    navigator.clipboard.writeText(publishedUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Convert HTML code to an interactive blob URL for the preview iframe
  const getIframeSrc = () => {
    if (!website?.html) return "";
    
    // Inject Tailwind CDN automatically to ensure all classes function perfectly inside the iframe sandbox
    const formattedHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${website.title}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <script src="https://unpkg.com/lucide@latest"></script>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"/>
          <script>
            tailwind.config = {
              theme: {
                extend: {
                  colors: {
                    primary: '${website.palette.primary}',
                    secondary: '${website.palette.secondary}',
                    accent: '${website.palette.accent}',
                    bg: '${website.palette.bg}',
                    text: '${website.palette.text}'
                  }
                }
              }
            }
          </script>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;800&family=JetBrains+Mono:wght@400;700&display=swap');
            body { font-family: 'Inter', sans-serif; }
            .font-mono { font-family: 'JetBrains Mono', monospace; }
          </style>
        </head>
        <body class="overflow-x-hidden" style="background-color: ${website.palette.bg}; color: ${website.palette.text};">
          ${website.html}
          <script>
            setTimeout(() => {
              try {
                lucide.createIcons();
              } catch (e) {
                console.warn("Lucide render deferral:", e);
              }
            }, 100);

            document.addEventListener('submit', function(e) {
              const form = e.target;
              if (form) {
                e.preventDefault();
                const formData = new FormData(form);
                const data = {};
                formData.forEach((value, key) => {
                  data[key] = value;
                });
                
                window.parent.postMessage({
                  type: 'SANTOSHI_FORM_SUBMISSION',
                  data: data,
                  formId: form.id || 'contact-form'
                }, '*');

                const submitBtn = form.querySelector('[type="submit"]') || form.querySelector('button');
                const originalText = submitBtn ? submitBtn.innerHTML : 'Submit';
                if (submitBtn) {
                  submitBtn.disabled = true;
                  submitBtn.innerHTML = 'Sending...';
                  setTimeout(() => {
                    submitBtn.innerHTML = 'Success!';
                    form.reset();
                    setTimeout(() => {
                      submitBtn.disabled = false;
                      submitBtn.innerHTML = originalText;
                    }, 2000);
                  }, 1000);
                }
              }
            });
          </script>
        </body>
      </html>
    `;
    const blob = new Blob([formattedHtml], { type: "text/html" });
    return URL.createObjectURL(blob);
  };

  const downloadHtmlCode = () => {
    if (!website) return;
    const blob = new Blob([website.html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(website.title || "website").toLowerCase().replace(/\s+/g, "_")}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col gap-1 w-full">
      {/* Mobile Top Level Responsive View Switcher */}
      <div className="lg:hidden flex bg-stone-100 p-1.5 rounded-xl border border-stone-200/50 gap-1 mb-4 select-none">
        <button
          type="button"
          onClick={() => setMobileActiveTab("configure")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileActiveTab === "configure" ? "bg-stone-900 text-white shadow-sm" : "text-stone-500 hover:bg-stone-100/40"
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          <span>Configure & Create</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileActiveTab("preview")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileActiveTab === "preview" ? "bg-stone-900 text-white shadow-sm" : "text-stone-500 hover:bg-stone-100/40"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview Sandbox</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-140px)]">
        {/* Control Panel - Left Pane */}
        <div className={`lg:col-span-4 flex flex-col gap-6 bg-white border border-stone-200/80 p-6 rounded-2xl shadow-sm ${
          mobileActiveTab === "configure" ? "flex" : "hidden lg:flex"
        }`}>
        
        {/* Tab selector for AI inputs vs Saved Projects */}
        <div className="flex border-b border-stone-100 pb-2.5 gap-2">
          <button
            onClick={() => setLeftTab("generate")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg text-center transition-all cursor-pointer ${
              leftTab === "generate" ? "bg-stone-900 text-white text-[11px]" : "text-stone-500 hover:bg-stone-100/40"
            }`}
          >
            AI Generator
          </button>
          <button
            onClick={() => setLeftTab("cloud")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              leftTab === "cloud" ? "bg-stone-900 text-white text-[11px]" : "text-stone-500 hover:bg-stone-100/40"
            }`}
          >
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span>Cloud Designs ({cloudProjects.length})</span>
          </button>
        </div>

        {leftTab === "generate" ? (
          <>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900 tracking-tight uppercase mb-1">
                <Sparkles className="w-4 h-4 text-amber-500 animate-bounce" />
                <span>AI Design Engine</span>
              </div>
              <h2 className="text-lg font-bold tracking-tight text-stone-900">Website Generator</h2>
              <p className="text-xs text-stone-500 mt-1">Describe your design idea. Santoshi AI will draft, design, and code your single-page app in real-time.</p>
            </div>

            {/* Presets suggestions */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Suggested Prompts</label>
              <div className="grid grid-cols-1 gap-2">
                {SAMPLE_PROMPTS.map((p: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectPresetPrompt(p)}
                    className={`p-3 rounded-xl border text-left hover:bg-stone-50/50 transition-all text-xs flex flex-col gap-1 cursor-pointer ${
                      selectedPreset === p.title ? "border-stone-900 bg-stone-50 font-medium" : "border-stone-200 bg-stone-50/10"
                    }`}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className="font-semibold text-stone-800">{p.title}</span>
                      <span className="text-[9px] font-mono bg-stone-100/80 text-stone-500 px-1.5 py-0.5 rounded uppercase">{p.category}</span>
                    </div>
                    <p className="text-[11px] text-stone-500 line-clamp-1">{p.prompt}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input Form */}
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1">Aesthetic Guide</label>
                <select
                  value={styleVibe}
                  onChange={(e) => setStyleVibe(e.target.value)}
                  className="w-full bg-stone-50 text-stone-800 text-xs rounded-xl border border-stone-200/80 p-3 outline-none focus:border-stone-900 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="Midnight Matte">Midnight Matte Blue / Indigo vibe</option>
                  <option value="Neon Cybernetic Slates">Cyberpunk Slates / Vivid Neon</option>
                  <option value="Warm Ivory Bauhaus">Bauhaus Warm Ivory Beige / Minimalist Serif</option>
                  <option value="Emerald Mono">Emerald Green Matrix / Monospace Terminal</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1">Describe your page</label>
                <div className="relative">
                  <textarea
                    placeholder="E.g., Create a beautiful vintage mechanical keyboard shop website..."
                    value={prompt}
                    onChange={(e) => {
                      setPrompt(e.target.value);
                      setSelectedPreset(""); 
                    }}
                    rows={4}
                    className="w-full bg-stone-50/50 text-stone-800 text-xs rounded-xl border border-stone-200/85 p-3 outline-none focus:border-stone-900 focus:bg-white transition-all resize-none placeholder-stone-400 block"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating custom code...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Website</span>
                  </>
                )}
              </button>
            </form>

            {generationError && (
              <div className="bg-red-50 border border-red-200/80 p-3.5 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Generation Error Detected</p>
                  <p className="text-[10px] text-red-700 leading-normal">
                    {generationError}
                  </p>
                  <p className="text-[10px] text-stone-500 font-mono">
                    Santoshi AI automatically activated the offline sandbox backup with stylistic templates.
                  </p>
                </div>
              </div>
            )}

            {isGenerating && (
              <div className="border border-stone-200 rounded-xl p-3.5 bg-stone-50 font-mono text-[10px] text-stone-500 space-y-1.5">
                <div className="text-stone-800 border-b border-stone-200 pb-1 flex justify-between items-center font-bold">
                  <span>DESIGN PIPELINE STATUS</span>
                  <span className="text-emerald-600 animate-pulse">ACTIVE</span>
                </div>
                {generationLogs.map((log, lIdx) => (
                  <div key={lIdx} className="line-clamp-2">
                    {log && typeof log === "string" ? log.replace(/📡|⚙️|🎨|📐|⚡|🧩|🚀|✅/g, "→") : ""}
                  </div>
                ))}
              </div>
            )}

            {/* API Key notice with humble design */}
            {!hasApiKey && (
              <div className="bg-amber-50 border border-amber-200/80 p-3 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-semibold">Offline Sandbox Mode</p>
                  <p className="text-[10px] mt-0.5 text-amber-700 leading-normal">
                    To connect real-time Gemini generation, add your API key in the platform Settings menu. Using loaded stylistic template presets for current builds.
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4 flex-1 flex flex-col">
            <div>
              <h3 className="font-bold text-sm text-stone-900 flex items-center gap-1.5">
                <Cloud className="w-4 h-4 text-stone-600" />
                <span>Cloud Database Projects</span>
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5">Your generated website designs, securely stored using Firestore rules.</p>
            </div>

            {!currentUser ? (
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-center space-y-2">
                <CloudUpload className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-xs font-semibold text-stone-700">Account Sync Disconnected</p>
                <p className="text-[10px] text-stone-500 leading-relaxed">
                  Sign in with Google to query and save custom landing page websites dynamically on the cloud db.
                </p>
              </div>
            ) : isCloudLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 gap-2 text-stone-400">
                <RefreshCw className="w-6 h-6 animate-spin" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider">Loading Cloud Index...</span>
              </div>
            ) : cloudProjects.length === 0 ? (
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-6 text-center text-xs text-stone-500 space-y-2">
                <FileText className="w-8 h-8 text-stone-300 mx-auto" />
                <p className="font-semibold text-stone-700">No cloud files stored</p>
                <p className="text-[10px] text-stone-450">Any successful AI generated design builds will automatically persist to your cloud list here.</p>
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto max-h-[420px] pr-1 flex-1">
                {cloudProjects.map((proj) => {
                  const isActive = website && (website as any).id === proj.id;
                  return (
                    <div
                      key={proj.id}
                      onClick={() => loadSavedCloudPage(proj)}
                      className={`p-3.5 rounded-xl border text-left hover:bg-stone-50 transition-all text-xs cursor-pointer flex justify-between items-start gap-2 group relative ${
                        isActive ? "border-stone-900 bg-stone-50/50" : "border-stone-100"
                      }`}
                    >
                      <div className="space-y-1 min-w-0 pr-6">
                        <div className="font-bold text-stone-850 truncate max-w-[190px]" title={proj.title}>
                          {proj.title}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-semibold bg-stone-100 border border-stone-200 px-1.5 rounded py-0.5 text-stone-600">
                            {proj.styleVibe || "Midnight Matte"}
                          </span>
                          {isActive && (
                            <span className="text-[9px] font-semibold bg-emerald-100 text-emerald-800 px-1 py-0.5 rounded uppercase flex items-center gap-0.5">
                              Active Workspace
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-stone-400 mt-1 flex items-center gap-1">
                          <Calendar className="w-2.5 h-2.5" />
                          <span>Saved on Cloud</span>
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteFromCloud(proj.id, e)}
                        className="p-1 text-stone-400 hover:text-red-600 transition-all self-center rounded-lg hover:bg-red-50 cursor-pointer opacity-0 group-hover:opacity-100 absolute right-3 top-3.5"
                        title="Delete from database"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {cloudError && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-lg text-xs leading-normal text-red-800 flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <p>{cloudError}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Editor & Render Frame - Right Pane */}
      <div className={`lg:col-span-8 flex flex-col bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-sm ${
        mobileActiveTab === "preview" ? "flex" : "hidden lg:flex"
      }`}>
        {/* Render Frame Header Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-stone-200/50 p-4 gap-3 bg-white">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <span className="w-2.5 h-2.5 rounded-full bg-stone-200 shrink-0"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-stone-300 shrink-0"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-stone-400 shrink-0"></span>
            <span className="text-xs text-stone-600 font-medium ml-2 px-3 py-1 bg-stone-50 rounded-lg border border-stone-200/40 truncate max-w-[200px]" title={website?.title || "Draft Workbench"}>
              {website?.title || "Draft Workbench"}
            </span>
            {(website as any)?.id && (
              <span className="text-[9px] font-mono bg-stone-100 border border-stone-200 px-1.5 py-0.5 text-stone-500 rounded text-center shrink-0 uppercase">
                ID: {(website as any).id.substring(5, 12)}
              </span>
            )}
          </div>

          {/* Viewport resizing toggles */}
          <div className="flex items-center gap-1 border border-stone-200 p-1 bg-stone-50 rounded-lg shrink-0">
            <button
              onClick={() => setPreviewMode("desktop")}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "desktop" ? "bg-white text-stone-900 shadow-sm" : "text-stone-400 hover:text-stone-750"}`}
              title="Desktop view"
            >
              <Laptop className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPreviewMode("tablet")}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "tablet" ? "bg-white text-stone-900 shadow-sm" : "text-stone-400 hover:text-stone-750"}`}
              title="Tablet view"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPreviewMode("mobile")}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "mobile" ? "bg-white text-stone-900 shadow-sm" : "text-stone-400 hover:text-stone-750"}`}
              title="Mobile smartphone view"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-3 bg-stone-200 mx-1"></div>
            <button
              onClick={() => setIsFullScreen(true)}
              className="p-1.5 rounded-md transition-all text-stone-400 hover:text-stone-750 hover:bg-stone-100/50 cursor-pointer"
              title="Enter Dynamic Full Screen Preview"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tab Selection */}
          <div className="flex gap-1 border border-stone-100 p-1 bg-stone-50 rounded-lg shrink-0 flex-wrap">
            <button
              onClick={() => setActiveTab("preview")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "preview" ? "bg-stone-950 text-white shadow-sm" : "text-stone-500 hover:text-stone-880"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            <button
              onClick={() => setActiveTab("edit")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "edit" ? "bg-stone-950 text-white shadow-sm" : "text-stone-500 hover:text-stone-880"
              }`}
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Visual Editor</span>
            </button>
            <button
              onClick={() => setActiveTab("code")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "code" ? "bg-stone-950 text-white shadow-sm" : "text-stone-500 hover:text-stone-880"
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Source Code</span>
            </button>
            <button
              onClick={() => setActiveTab("submissions")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer relative ${
                activeTab === "submissions" ? "bg-stone-950 text-white shadow-sm" : "text-stone-500 hover:text-stone-880"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Inbox/Leads</span>
              {projectSubmissions.length > 0 && (
                <span className="ml-1 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full min-w-4 h-4 flex items-center justify-center animate-pulse">
                  {projectSubmissions.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Content Panel Box */}
        <div className="flex-1 bg-stone-50/50 min-h-[480px] p-6 flex justify-center items-center relative overflow-hidden">
          {website ? (
            <div 
              className="transition-all duration-300 flex flex-col h-full w-full justify-center items-center"
              style={{
                width: previewMode === "mobile" ? "375px" : previewMode === "tablet" ? "768px" : "100%",
              }}
            >
              {activeTab === "preview" && (
                <div className="w-full h-[520px] border border-stone-200/80 rounded-xl overflow-hidden shadow-sm bg-white relative flex flex-col">
                  {/* Address Simulator Bar */}
                  <div className="w-full h-8 bg-stone-50 border-b border-stone-200/60 flex items-center px-4 justify-between gap-4 font-mono text-[10px] text-stone-400">
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-stone-400" />
                      <span className="text-stone-600">https://santoshi.ai/draft-preview</span>
                    </div>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200/40 uppercase font-semibold flex items-center gap-1 leading-none">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                      Interactive Preview
                    </span>
                  </div>
                  {/* Frame renderer */}
                  <iframe
                    title="Live Sandboxed Web App View"
                    src={getIframeSrc()}
                    className="w-full flex-1 bg-white border-0"
                  />
                </div>
              )}

              {activeTab === "code" && (
                <div className="w-full h-[520px] border border-stone-250 rounded-xl overflow-hidden font-mono text-xs text-stone-700 bg-stone-950 p-4 flex flex-col">
                  <div className="flex justify-between items-center pb-3 border-b border-stone-800 mb-3 text-stone-450">
                    <span>// HTML CODE OUTFLOW</span>
                    <button
                      onClick={downloadHtmlCode}
                      className="px-3 py-1 bg-stone-900 border border-stone-800 hover:border-stone-700 rounded text-[10px] font-mono flex items-center gap-1 cursor-pointer text-stone-300"
                    >
                      <Download className="w-3 h-3" /> COPY CODE
                    </button>
                  </div>
                  <textarea
                    readOnly
                    className="w-full flex-1 bg-stone-900/60 p-4 rounded-lg font-mono text-xs text-stone-300 border border-stone-800/80 resize-none outline-none overflow-y-auto block whitespace-pre"
                    value={website.html}
                  />
                </div>
              )}

              {activeTab === "edit" && (
                <div className="w-full flex flex-col xl:flex-row gap-6 items-stretch h-[560px] w-full">
                  {/* Left Column: Editor controls */}
                  <div className="w-full xl:w-[330px] bg-white border border-stone-200 rounded-xl flex flex-col overflow-hidden shadow-sm shrink-0">
                    <div className="p-3.5 border-b border-stone-150 bg-stone-50/50 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Layout className="w-4 h-4 text-stone-900" />
                        <span className="font-bold text-[10px] text-stone-900 uppercase tracking-wider">Live Page Editor</span>
                      </div>
                      {editSuccessMsg && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-150 px-2 py-0.5 rounded animate-pulse">
                          Synced Live!
                        </span>
                      )}
                    </div>

                    {/* Section Swappers */}
                    <div className="flex border-b border-stone-150 p-1 bg-stone-50 gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditorActiveSection("identity");
                          setEditingElementId(null);
                        }}
                        className={`flex-1 py-1.5 text-[9px] font-bold rounded-md text-center transition-all cursor-pointer ${
                          editorActiveSection === "identity" ? "bg-white text-stone-900 shadow-sm border border-stone-200/50 font-extrabold" : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        Site Name
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditorActiveSection("photos");
                          setEditingElementId(null);
                        }}
                        className={`flex-1 py-1.5 text-[9px] font-bold rounded-md text-center transition-all cursor-pointer ${
                          editorActiveSection === "photos" ? "bg-white text-stone-900 shadow-sm border border-stone-200/50 font-extrabold" : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        Photos & Images
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditorActiveSection("texts");
                          setEditingElementId(null);
                        }}
                        className={`flex-1 py-1.5 text-[9px] font-bold rounded-md text-center transition-all cursor-pointer ${
                          editorActiveSection === "texts" ? "bg-white text-stone-900 shadow-sm border border-stone-200/50 font-extrabold" : "text-stone-500 hover:text-stone-800"
                        }`}
                      >
                        Copywriter
                      </button>
                    </div>

                    {/* Editor Form List */}
                    <div className="flex-1 overflow-y-auto p-3.5 space-y-4 max-h-[460px]">
                      {editorActiveSection === "identity" && (
                        <div className="space-y-4">
                          <div className="bg-stone-50 border border-stone-200/60 p-3 rounded-lg text-[10px] text-stone-500 leading-normal">
                            ✏️ <span className="font-semibold text-stone-800">Website Header Brand</span>: Edit your webpage's global identity title below. All page tags and matching headings will adapt immediately.
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-extrabold text-stone-400 uppercase tracking-widest block">Primary Site Name / Header Title</label>
                            <input
                              type="text"
                              value={website.title}
                              onChange={(e) => updateWebsiteTitle(e.target.value)}
                              placeholder="E.g., Vesper Creative Studio"
                              className="w-full bg-stone-50/50 text-stone-800 text-xs rounded-lg border border-stone-200 p-2.5 outline-none focus:border-stone-900 focus:bg-white transition-all font-semibold"
                            />
                          </div>
                        </div>
                      )}

                      {editorActiveSection === "photos" && (
                        <div className="space-y-4">
                          <p className="text-[10px] font-medium text-stone-500">
                            Click any auto-detected image below to swap it with premium Unsplash stock photos or paste custom URLs.
                          </p>
                          
                          {extractEditableElements(website.html).filter(e => e.type === "image").length === 0 ? (
                            <div className="text-center py-6 text-xs text-stone-400 font-mono">
                              No image elements found in template HTML.
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {extractEditableElements(website.html).filter(e => e.type === "image").map((img) => {
                                const isSelected = editingElementId === img.id;
                                return (
                                  <div key={img.id} className="border border-stone-150 rounded-lg overflow-hidden transition-all bg-stone-50/30">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingElementId(isSelected ? null : img.id);
                                        setCustomImageUrl(img.currentValue);
                                      }}
                                      className="w-full p-2 flex items-center gap-2.5 hover:bg-stone-50 text-left transition-all cursor-pointer"
                                    >
                                      <img
                                        src={img.currentValue}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        className="w-8 h-8 object-cover rounded border border-stone-150 bg-stone-100 shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <div className="font-extrabold text-[10px] text-stone-850 truncate">{img.label}</div>
                                        <div className="text-[8px] font-mono text-stone-400 truncate mt-0.5">{img.currentValue}</div>
                                      </div>
                                      <div className="text-[9px] font-bold uppercase py-0.5 px-1.5 bg-stone-100 border border-stone-200/50 text-stone-600 rounded">
                                        {isSelected ? "Close" : "Change 📷"}
                                      </div>
                                    </button>

                                    {isSelected && (
                                      <div className="p-3 border-t border-stone-150 bg-white space-y-3.5">
                                        {/* Custom URL Option */}
                                        <div className="space-y-1.5">
                                          <label className="text-[8px] font-bold text-stone-400 uppercase block tracking-wider">Input Custom Picture URL</label>
                                          <div className="grid grid-cols-12 gap-1.5">
                                            <input
                                              type="text"
                                              value={customImageUrl}
                                              onChange={(e) => setCustomImageUrl(e.target.value)}
                                              placeholder="https://..."
                                              className="col-span-8 bg-stone-50 text-stone-800 text-[10px] rounded border border-stone-200/80 p-1.5 outline-none focus:border-stone-900"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => updateEditableElement(img.originalValue, customImageUrl, "image")}
                                              className="col-span-4 bg-stone-950 hover:bg-stone-850 text-white font-bold text-[9px] py-1 rounded transition-all active:scale-95 cursor-pointer text-center"
                                            >
                                              Apply
                                            </button>
                                          </div>
                                        </div>

                                        {/* Stock Photo Swapper list */}
                                        <div className="space-y-2">
                                          <label className="text-[8px] font-bold text-stone-400 uppercase tracking-wider block">Or Swap With High-Quality Presets</label>
                                          <div className="space-y-2.5 max-h-[170px] overflow-y-auto pr-1">
                                            {STOCK_PHOTOS.map((cat, catIdx) => (
                                              <div key={catIdx} className="space-y-1">
                                                <div className="text-[7.5px] font-bold text-stone-400 uppercase tracking-widest">{cat.category}</div>
                                                <div className="grid grid-cols-2 gap-1.5">
                                                  {cat.photos.map((item, photoIdx) => (
                                                    <button
                                                      key={photoIdx}
                                                      type="button"
                                                      onClick={() => {
                                                        updateEditableElement(img.originalValue, item.url, "image");
                                                        setCustomImageUrl(item.url);
                                                      }}
                                                      className="flex flex-col rounded border border-stone-150 overflow-hidden text-left hover:border-stone-400 bg-stone-50/50 text-[8.5px] hover:bg-white transition-all cursor-pointer group"
                                                    >
                                                      <img
                                                        src={item.url}
                                                        alt=""
                                                        referrerPolicy="no-referrer"
                                                        className="w-full h-11 object-cover bg-stone-100 group-hover:scale-105 transition-all"
                                                      />
                                                      <span className="p-1 font-medium text-stone-600 truncate block w-full">{item.name}</span>
                                                    </button>
                                                  ))}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {editorActiveSection === "texts" && (
                        <div className="space-y-4">
                          <p className="text-[10px] font-medium text-stone-500">
                            Select any section titles, body text blocks, or buttons below to edit website details.
                          </p>

                          {extractEditableElements(website.html).filter(e => e.type === "text").length === 0 ? (
                            <div className="text-center py-6 text-xs text-stone-400 font-mono">
                              No editable text elements mapped.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {extractEditableElements(website.html).filter(e => e.type === "text").map((item) => {
                                const isSelected = editingElementId === item.id;
                                return (
                                  <div key={item.id} className="border border-stone-150 rounded-lg overflow-hidden transition-all bg-stone-50/30">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isSelected) {
                                          setEditingElementId(null);
                                        } else {
                                          setEditingElementId(item.id);
                                          setLocalTextValue(item.currentValue);
                                        }
                                      }}
                                      className="w-full p-2.5 flex items-center justify-between gap-2 hover:bg-stone-50 text-left cursor-pointer"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[7.5px] font-mono font-bold uppercase bg-stone-200 rounded px-1 text-stone-600">
                                            {item.tag}
                                          </span>
                                          <span className="text-[9.5px] font-semibold text-stone-500">{item.label}</span>
                                        </div>
                                        <p className="text-[10.5px] font-bold text-stone-800 truncate mt-1">{item.currentValue}</p>
                                      </div>
                                      <div className="text-[9px] font-bold text-stone-500 uppercase px-1.5 py-0.5 bg-stone-100 border border-stone-200/50 rounded">
                                        {isSelected ? "Cancel" : "Edit ✏️"}
                                      </div>
                                    </button>

                                    {isSelected && (
                                      <div className="p-3 border-t border-stone-150 bg-white space-y-2">
                                        <label className="text-[8px] font-bold text-stone-400 uppercase tracking-wider block">Aesthetic Copywriter Textbox</label>
                                        <textarea
                                          value={localTextValue}
                                          onChange={(e) => setLocalTextValue(e.target.value)}
                                          rows={3}
                                          className="w-full bg-stone-50 text-stone-800 text-xs rounded border border-stone-200 p-2 outline-none focus:border-stone-900 focus:bg-white resize-y"
                                        />
                                        <div className="flex justify-end gap-1.5 pt-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              updateEditableElement(item.originalValue, localTextValue, "text");
                                              setEditingElementId(null);
                                            }}
                                            className="px-3 py-1.5 bg-stone-950 hover:bg-stone-850 text-white rounded font-bold text-[9px] uppercase transition-all active:scale-95 cursor-pointer shadow-sm"
                                          >
                                            Apply Changes
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Live embedded micro browser emulator */}
                  <div className="flex-1 border border-stone-200 rounded-xl overflow-hidden shadow-sm bg-white relative flex flex-col h-full min-h-[480px]">
                    <div className="w-full h-8 bg-stone-50 border-b border-stone-200 flex items-center px-4 justify-between gap-4 font-mono text-[9px] text-stone-400 shrink-0 select-none">
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-2.5 h-2.5" />
                        <span className="text-stone-500">Live Editor Canvas (Realtime Updates)</span>
                      </div>
                      <span className="text-[8px] bg-sky-50 text-sky-700 font-extrabold px-1.5 py-0.5 rounded uppercase leading-none border border-sky-100 flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-sky-500 animate-pulse"></span>
                        Active WYSIWYG Mode
                      </span>
                    </div>
                    <iframe
                      title="Live Visual Editor Preview Frame"
                      src={getIframeSrc()}
                      className="w-full flex-1 bg-white border-0"
                    />
                  </div>
                </div>
              )}

              {activeTab === "submissions" && (
                <div className="w-full h-[525px] border border-stone-200/80 rounded-xl overflow-hidden shadow-sm bg-white relative flex flex-col">
                  {/* Title Header */}
                  <div className="p-4 border-b border-stone-150 bg-stone-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>Dynamic Form Entries</span>
                        <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200/40">
                          {projectSubmissions.length} Total
                        </span>
                      </h3>
                      <p className="text-[10px] text-stone-500 mt-1">
                        Displaying customer contact requests, inquiries, and custom form actions registered on this webpage design.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const activeId = website ? (website as any).id : null;
                        if (activeId) loadActiveProjectSubmissions(activeId);
                      }}
                      className="px-2.5 py-1.5 text-[10px] bg-white border border-stone-200 text-stone-700 rounded-md font-bold uppercase hover:bg-stone-50 transition-all cursor-pointer flex items-center gap-1 shrink-0 self-start sm:self-auto"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh Inbox
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 overflow-y-auto p-4 bg-stone-50/30">
                    {isSubmissionsLoading ? (
                      <div className="h-full flex flex-col justify-center items-center py-12 gap-2">
                        <RefreshCw className="w-6 h-6 animate-spin text-stone-400" />
                        <span className="font-mono text-xs text-stone-500">Retrieving form inbox data...</span>
                      </div>
                    ) : submissionsError ? (
                      <div className="p-4 bg-red-50 border border-red-150 rounded-xl text-red-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                        <span>{submissionsError}</span>
                      </div>
                    ) : projectSubmissions.length === 0 ? (
                      <div className="h-full flex flex-col justify-center items-center py-20 text-center space-y-3">
                        <div className="w-10 h-10 bg-stone-100 rounded-xl border border-stone-200/60 flex items-center justify-center text-stone-400">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-stone-700">No submission entries captured yet</p>
                          <p className="text-[10.5px] text-stone-500 max-w-sm mt-1 mx-auto">
                            Submit a sample form inside your live interactive preview tab to instantly see leads stream into this inbox list.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {projectSubmissions.map((sub) => {
                          const isUtcTime = sub.submittedAt;
                          let displayTime = "Just now";
                          if (isUtcTime) {
                            try {
                              displayTime = new Date(isUtcTime).toLocaleString();
                            } catch (err) {
                              displayTime = String(isUtcTime);
                            }
                          }

                          return (
                            <div 
                              key={sub.id} 
                              className="bg-white border border-stone-150 rounded-xl p-4 shadow-sm relative hover:border-stone-300 transition-all group flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1 space-y-2.5">
                                {/* Submission top metadata */}
                                <div className="flex items-center flex-wrap gap-2 text-[9px] font-bold uppercase tracking-wider text-stone-400">
                                  <span className="bg-stone-100 border border-stone-200 text-stone-600 px-1.5 py-0.5 rounded font-mono">
                                    Form ID: {sub.formId}
                                  </span>
                                  <span>•</span>
                                  <span>{displayTime}</span>
                                </div>

                                {/* Form keys & values grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                                  {Object.entries(sub.payload).map(([k, v]) => (
                                    <div key={k} className="bg-stone-50 border border-stone-100 p-2 rounded-lg flex flex-col gap-0.5 min-w-0">
                                      <span className="text-[8px] font-bold font-mono text-stone-400 uppercase tracking-widest truncate">{k}</span>
                                      <span className="text-[11px] font-medium text-stone-850 break-words">{String(v)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Action Items */}
                              <button
                                onClick={async () => {
                                  if (window.confirm("Purge this visitor form submission entry dynamically?")) {
                                    try {
                                      await deleteSubmissionFromFirestore(sub.id);
                                      const activeId = website ? (website as any).id : null;
                                      if (activeId) loadActiveProjectSubmissions(activeId);
                                    } catch (err) {
                                      console.error("Failed to delete submission:", err);
                                    }
                                  }
                                }}
                                className="sm:opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 border border-stone-200 rounded-lg p-2 text-stone-400 transition-all cursor-pointer self-end sm:self-auto shrink-0 animate-pulse"
                                title="Delete this submission entry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center border border-stone-200 mx-auto text-stone-600">
                <Layout className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-stone-800">No active template</p>
              <p className="text-xs text-stone-500 max-w-xs mx-auto">Configure your prompt guidelines on the left side to compile a beautiful live interface preview.</p>
            </div>
          )}
        </div>

        {/* Action Bottom Bar */}
        {website && (
          <div className="border-t border-stone-200/60 p-4 bg-stone-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="px-2.5 py-1 bg-stone-100 border border-stone-200 text-[10px] font-mono rounded text-stone-600">
                COLORS: {website.palette?.primary} // {website.palette?.bg}
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              {currentUser && (
                <button
                  onClick={handleSaveToCloud}
                  disabled={saveStatus === "saving"}
                  className={`px-4 py-2 border rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto cursor-pointer ${
                    saveStatus === "success" 
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300" 
                      : saveStatus === "error" 
                      ? "bg-red-50 text-red-800 border-red-300" 
                      : "bg-white text-stone-700 hover:bg-stone-50 border-stone-200"
                  }`}
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>
                    {saveStatus === "saving" 
                      ? "Saving design..." 
                      : saveStatus === "success" 
                      ? "Saved on Cloud!" 
                      : saveStatus === "error" 
                      ? "Saving failed" 
                      : "Save backup"}
                  </span>
                </button>
              )}

              <button
                onClick={downloadHtmlCode}
                className="px-4 py-2 bg-white hover:bg-stone-50 border border-stone-200 rounded-lg font-medium text-xs flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto cursor-pointer text-stone-700"
                title="Download this code file"
              >
                <Download className="w-3.5 h-3.5 text-stone-500" />
                <span>Download HTML</span>
              </button>

              {publishStatus === "idle" && (
                <button
                  onClick={handlePublishToWeb}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto cursor-pointer shadow-sm active:scale-95"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-100" />
                  <span>Publish Live to Web</span>
                </button>
              )}

              {publishStatus === "publishing" && (
                <div className="px-4 py-2 bg-stone-100 border border-stone-200 text-stone-600 font-mono text-xs rounded-lg flex items-center gap-1.5 w-full sm:w-auto justify-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-stone-500" />
                  <span>COMPILE & HOSTING...</span>
                </div>
              )}

              {publishStatus === "success" && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-emerald-50 border border-emerald-200 p-1.5 rounded-lg w-full sm:w-auto">
                  <div className="flex items-center gap-1 px-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Live Web Link</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-md p-1 pl-2">
                    <span className="text-[10px] font-mono text-stone-500 truncate max-w-[150px] sm:max-w-[200px]" title={publishedUrl}>
                      {publishedUrl}
                    </span>
                    <button
                      onClick={copyShareLink}
                      className="p-1 px-2 hover:bg-stone-100 rounded text-stone-500 hover:text-stone-900 flex items-center gap-1 text-[10px] uppercase font-bold cursor-pointer border border-stone-100"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-2.5 h-2.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-stone-400" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {publishStatus === "error" && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-red-50 border border-red-200 p-1.5 rounded-lg w-full sm:w-auto">
                  <div className="flex items-center gap-1 px-1.5 text-red-600">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Publish failed</span>
                  </div>
                  <button
                    onClick={handlePublishToWeb}
                    className="p-1 px-2.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] uppercase font-bold cursor-pointer transition-all active:scale-95 text-center"
                  >
                    Retry Publish
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div> {/* grid container */}
    </div> {/* flex wrapper */}

      {/* Full Screen Interactive Preview Modal Overlay */}
      {isFullScreen && website && (
        <div className="fixed inset-0 z-[100] bg-stone-950 flex flex-col font-sans">
          {/* Header Dashboard of Full Screen View */}
          <div className="h-16 bg-stone-900 border-b border-stone-800/80 px-6 flex items-center justify-between text-white shadow-md">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold px-3 py-1 bg-stone-800 text-stone-100 border border-stone-700/60 rounded-xl max-w-[180px] sm:max-w-[280px] truncate" title={website.title}>
                {website.title}
              </span>
              <span className="text-[10px] text-stone-400 font-mono tracking-wider uppercase hidden md:inline-block">
                ● Immersive Sandbox Interactive Canvas
              </span>
            </div>
            
            {/* Centered device switchers in Fullscreen */}
            <div className="flex items-center gap-1 bg-stone-950 p-1 border border-stone-800 rounded-lg">
              <button
                onClick={() => setPreviewMode("desktop")}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "desktop" ? "bg-stone-800 text-white shadow-sm" : "text-stone-500 hover:text-stone-300"}`}
                title="Desktop View"
              >
                <Laptop className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewMode("tablet")}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "tablet" ? "bg-stone-800 text-white shadow-sm" : "text-stone-500 hover:text-stone-300"}`}
                title="Tablet View"
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewMode("mobile")}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${previewMode === "mobile" ? "bg-stone-800 text-white shadow-sm" : "text-stone-500 hover:text-stone-300"}`}
                title="Mobile Smartphone View"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Downloader & Closer buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={downloadHtmlCode}
                className="px-3.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white border border-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                title="Download HTML file"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download HTML</span>
              </button>
              <button
                onClick={() => setIsFullScreen(false)}
                className="px-4 py-1.5 bg-stone-100 hover:bg-white text-stone-950 font-bold text-xs rounded-lg transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
              >
                Exit Canvas
              </button>
            </div>
          </div>

          {/* Immersive Render Screen area */}
          <div className="flex-1 bg-stone-900/40 flex justify-center items-center overflow-auto p-4 md:p-8">
            <div 
              className="h-full border border-stone-800/80 rounded-2xl overflow-hidden shadow-2xl bg-white transition-all duration-300 flex flex-col"
              style={{
                width: previewMode === "mobile" ? "375px" : previewMode === "tablet" ? "768px" : "100%",
                maxHeight: "92vh"
              }}
            >
              {/* Sandbox Frame Title */}
              <div className="w-full h-8 bg-stone-50 border-b border-stone-200/60 flex items-center px-4 justify-between font-mono text-[9px] text-stone-400">
                <div className="flex items-center gap-1.5">
                  <Globe className="w-2.5 h-2.5" />
                  <span>https://santoshi.ai/live-canvas-viewer</span>
                </div>
                <div className="flex items-center gap-1 font-semibold uppercase text-emerald-600 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Active Interactive
                </div>
              </div>
              
              <iframe
                title="Live Immersive Frame View"
                src={getIframeSrc()}
                className="w-full flex-1 bg-white border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
