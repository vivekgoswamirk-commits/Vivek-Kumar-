export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface GeneratedWebsite {
  title: string;
  explanation: string;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    bg: string;
    text: string;
  };
  html: string;
  seoTags: string;
  sections: string[];
}

export interface DesignSystemResult {
  tokens: any;
  css: string;
  colors: string[];
}
