export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: Date;
}

export interface QuickInquiry {
  id: string;
  title: string;
  query: string;
  category: "bulky" | "appliance" | "general" | "etc";
  description: string;
}
