import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Bot, User, Trash2, Sparkles, Code } from "lucide-react";
import { ChatMessage } from "../types";

export default function AIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init",
      role: "assistant",
      content: "Welcome to Santoshi AI OS Chat Terminal. I am your advanced productivity pilot. Ask me anything about layouts design, Tailwind config code, or software architecture suggestions, or tap an automated prompt below.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMsg, setInputMsg] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(true);

  const endMsgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check key health
    fetch("/api/health")
      .then(res => {
        if (!res.ok) throw new Error("Not OK");
        return res.json();
      })
      .then(data => {
        setHasApiKey(data.hasApiKey);
      })
      .catch(() => {
        setHasApiKey(false);
      });
  }, []);

  useEffect(() => {
    endMsgRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMsg;
    if (!textToSend.trim()) return;

    if (!customText) setInputMsg("");

    const userMessage: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setIsSending(true);

    try {
      const response = await fetch("/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: "assistant",
        content: data.message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err: any) {
      console.warn("Offline chat cognitive sandbox broadcast fallback:", err.message);
      // Fallback
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: "assistant",
        content: `### 📡 Offline Cognitive Broadcast Sandbox
I am running inside your fallback protection sandbox directory.

Here is a structured recommendations analysis for **"${textToSend}"**:
1. **Layout Strategy**: Incorporate single-pane clean margins with 44px responsive click zones.
2. **Palette Harmony**: Blend deep space slates (\`#09090b\`) with neon green neon glows (\`#00ffcc\`).
3. **Database Layer**: Opt for lightweight local caching storage layouts or Supabase.

Please set up a genuine free **Gemini API Key** in Secrets configurations to enable full real-time intelligence queries.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsSending(false);
    }
  };

  const enhancePromptWithAI = () => {
    if (!inputMsg.trim()) return;
    setInputMsg(prev => `Create an ultra-premium visual layout with a hard-grid aesthetic, featuring microscopic mono typography details, neon glow boundaries, and a dark space matte vibe for this model: ${prev}`);
  };

  const handleClearThread = () => {
    setMessages([
      {
        id: "init",
        role: "assistant",
        content: "Thread storage wiped. Chat interface standing by for user instructions.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-140px)]">
      {/* Visual Memory Companion Panel - Left */}
      <div className="lg:col-span-4 flex flex-col gap-6 bg-white border border-stone-200/80 p-6 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900 tracking-tight uppercase mb-1">
            <Bot className="w-4 h-4 text-emerald-600" />
            <span>Interactive Chat</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight text-stone-900">AI Assistant</h2>
          <p className="text-xs text-stone-500 mt-1">Converse with the Santoshi engine to plan visual structures, generate code blocks, or brainstorm content copy.</p>
        </div>

        {/* Quick query pre-sets */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-stone-400 block uppercase tracking-wider">Suggested Actions</span>
          <div className="grid grid-cols-1 gap-2">
            <button
              onClick={() => handleSendMessage("Analyze best React optimization strategies for list components.")}
              className="p-3 text-left bg-stone-50 border border-stone-200 hover:border-stone-400 rounded-xl text-xs text-stone-700 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>React performance tips</span>
              <Code className="w-3.5 h-3.5 text-stone-400" />
            </button>
            <button
              onClick={() => handleSendMessage("Write custom CSS shadow layers for an elegant minimalist layout card.")}
              className="p-3 text-left bg-stone-50 border border-stone-200 hover:border-stone-400 rounded-xl text-xs text-stone-700 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>Minimal shadow design</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            </button>
            <button
              onClick={() => handleSendMessage("Suggest a clean homepage structure for a digital publication.")}
              className="p-3 text-left bg-stone-50 border border-stone-200 hover:border-stone-400 rounded-xl text-xs text-stone-700 flex items-center justify-between cursor-pointer transition-all"
            >
              <span>Landing page structure</span>
              <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
            </button>
          </div>
        </div>

        {/* Memory Logs indicators */}
        <div className="flex-1 border border-stone-100 rounded-xl p-4 bg-stone-50/50 text-[10px] text-stone-500 flex flex-col justify-between min-h-[140px]">
          <div className="space-y-1.5">
            <div className="text-stone-700 border-b border-stone-200 pb-1 flex justify-between items-center font-semibold mb-1">
              <span>CHAT INTEGRITY</span>
              <span className={hasApiKey ? "text-emerald-600 font-bold" : "text-amber-600 font-bold font-mono tracking-tighter"}>
                {hasApiKey ? "ONLINE" : "SANDBOX_OFFLINE"}
              </span>
            </div>
            <div>STATUS: Operational connection</div>
            <div>MESSAGES: {messages.length} nodes</div>
          </div>
          <button
            onClick={handleClearThread}
            className="text-[10px] text-red-600 hover:text-red-700 font-medium flex items-center gap-1.5 hover:underline cursor-pointer pt-4 mt-auto border-t border-stone-200/80"
          >
            <Trash2 className="w-3 h-3" /> Clear Conversation History
          </button>
        </div>
      </div>

      {/* Main Conversation Container - Right */}
      <div className="lg:col-span-8 flex flex-col bg-white border border-stone-200/80 rounded-2xl shadow-sm overflow-hidden justify-between h-[540px]">
        {/* Chat Upper banner */}
        <div className="border-b border-stone-105 p-4 bg-stone-50/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-semibold text-stone-700 uppercase tracking-tight">AI Co-Driver Active</span>
          </div>
        </div>

        {/* Message scroll thread */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-stone-50/20">
          {messages.map((m, idx) => (
            <div
              key={m.id || idx}
              className={`flex gap-3 max-w-[85%] ${m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
            >
              {/* Profile Bubble */}
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                m.role === "user" ? "bg-stone-900 border-stone-850 text-white" : "bg-white border-stone-200 text-stone-700"
              }`}>
                {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message text bubble */}
              <div className={`p-4 rounded-xl text-xs space-y-1.5 leading-relaxed ${
                m.role === "user" ? "bg-stone-50 text-stone-850 border border-stone-150" : "bg-white border border-stone-200/80 text-stone-750"
              }`}>
                <div className="whitespace-pre-wrap leading-relaxed font-sans">{m.content}</div>
                <div className="text-[9px] text-right font-mono opacity-50 mt-1">{m.timestamp}</div>
              </div>
            </div>
          ))}
          <div ref={endMsgRef} />
        </div>

        {/* Input prompt line container */}
        <div className="border-t border-stone-200/60 p-4 bg-stone-50/30 flex flex-col gap-2">
          <div className="flex gap-2">
            <textarea
              placeholder="Type your message, ask a query about web layout, or request writing revisions..."
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              rows={2}
              className="w-full bg-white border border-stone-200 rounded-xl p-3 text-xs text-stone-800 outline-none focus:border-stone-900 resize-none block placeholder-stone-400 font-sans shadow-inner"
            />
          </div>

          <div className="flex justify-between items-center text-xs mt-1">
            <button
              onClick={enhancePromptWithAI}
              className="px-2.5 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-[10px] text-stone-600 hover:text-stone-800 cursor-pointer flex items-center gap-1"
              title="Add professional design guidance parameters"
            >
              <Sparkles className="w-3 h-3 text-amber-500" /> Simplify with AI
            </button>

            <button
              onClick={() => handleSendMessage()}
              disabled={isSending || !inputMsg.trim()}
              className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <span>Send Message</span>
              <Send className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
