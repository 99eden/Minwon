import { useState, useEffect, useRef } from "react";
import { 
  Send, 
  Trash2, 
  RotateCcw, 
  Sparkles, 
  HelpCircle, 
  Phone, 
  Clock, 
  CheckCircle, 
  ChevronRight, 
  Bot, 
  User, 
  AlertCircle, 
  Info, 
  Tv, 
  Flame,
  Search,
  ExternalLink,
  BookOpen,
  Mail,
  Building,
  Menu,
  X,
  FileText,
  Recycle
} from "lucide-react";
import { ChatMessage, QuickInquiry } from "./types";
import { motion, AnimatePresence } from "motion/react";

const QUICK_INQUIRIES: QuickInquiry[] = [
  {
    id: "furniture",
    title: "가구/매트리스 대형 폐기물 배출",
    query: "가구(장롱, 소파)나 매트리스 같은 대형 폐기물은 어떻게 배출하나요?",
    category: "bulky",
    description: "홈페이지 또는 동 주민센터 접수"
  },
  {
    id: "tv-refrigerator",
    title: "TV/냉장고 폐가전 배출",
    query: "TV, 냉장고, 세탁기 같은 대형 가전제품의 무상수거 신청 방법을 알려주세요.",
    category: "appliance",
    description: "무상 방문 수거 서비스 (수수료 면제)"
  },
  {
    id: "small-appliances",
    title: "노트북/소형 가전 배출 기준",
    query: "노트북, 청소기 같은 소형 가전 배출 기준은 어떻게 되나요?",
    category: "appliance",
    description: "5개 이상 무료 / 5개 미만 대형 폐기물 신고"
  },
  {
    id: "food-waste",
    title: "음식물/일반 쓰레기 배출 시간",
    query: "음식물 쓰레기와 일반 쓰레기는 구체적으로 언제 어디에 배출하나요?",
    category: "general",
    description: "전일 18:00 ~ 당일 21:00 집 앞 배출"
  },
  {
    id: "recycle-guide",
    title: "재활용품 분리수거 및 라벨 제거",
    query: "플라스틱, 페트병 및 비닐류의 올바른 분리수거 방법을 설명해 주세요.",
    category: "general",
    description: "라벨 제거 및 깨끗이 비우고 압착"
  },
  {
    id: "disposal-fee",
    title: "가구 버릴 때 드는 폐기물 수수료",
    query: "책상이나 침대를 버릴 때 드는 대형폐기물 수수료는 얼마인가요?",
    category: "etc",
    description: "수수료 규정 및 확인 방법 안내"
  },
  {
    id: "broken-ceramics",
    title: "깨진 유리나 화분 버리기",
    query: "깨진 그릇, 화분, 거울은 어떤 봉투나 방식으로 배출해야 하나요?",
    category: "etc",
    description: "특수 규격 자루(불연성) 배출 방식"
  }
];

const DEFAULT_WELCOME = `반갑습니다, 주민 여러분! 💚

OO구청 자원순환과에서 15년째 대민 행정 지원을 맡고 있는 공공 행정 전문가이자 민원 응대 AI 비서입니다.

맑고 깨끗한 우리 구를 만들기 위해 일상생활에서 배출하시는 생활폐기물(가구, 매트리스, 폐가전제품, 음식물 쓰레기, 재활용 등) 지침을 성심껏 안내해 드려요. 

언제든지 배출과 관련된 궁금한 사항을 편안하게 질문해 주시면, 15년 행정 경험에 기반하여 따뜻하고 공손하게 안내해 드리겠습니다.

• **대형 폐기물**: 침대, 소파 등 침구·가구류 필증 부착 배출 방법
• **폐가전제품**: 대형 가전 무상방문수거 및 소형가전 5개 기준 규정
• **음식물 및 일반 쓰레기**: 지정된 규격 봉투 배출 시간 안내
• **기타 불연성/재활용**: 깨진 유리 배출법 및 플라스틱 라벨 제거 규칙`;

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("recycle_civil_chat_history_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
      } catch (e) {
        // Fallback to default
      }
    }
    return [
      {
        id: "welcome",
        sender: "bot",
        text: DEFAULT_WELCOME,
        timestamp: new Date()
      }
    ];
  });

  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Mobile UI controls
  const [activeTab, setActiveTab] = useState<"chat" | "manual">("chat");

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Persist chat history
  useEffect(() => {
    localStorage.setItem("recycle_civil_chat_history_v1", JSON.stringify(messages));
  }, [messages]);

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    // Create unique ID for user massage
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);
    setErrorMsg(null);

    try {
      // Map chat messages to GenAI contents structure safely on backend proxy
      const apiContents = [...messages, userMsg].map(m => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }]
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ contents: apiContents })
      });

      if (!res.ok) {
        const errDetail = await res.json();
        throw new Error(errDetail.error || "답변 전송 중 오류가 발생했습니다.");
      }

      const responseData = await res.json();
      
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: responseData.text || "민원 내용을 분석하는 과정에서 공공 데이터 수신이 원활하지 않았습니다. 다시 한번 입력해 주시기 바랍니다.",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e.message || "서버 통신 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    if (window.confirm("민원 비서와의 상담 내역을 모두 초기화하고 처음 단계로 돌아가시겠습니까?")) {
      setMessages([
        {
          id: "welcome",
          sender: "bot",
          text: DEFAULT_WELCOME,
          timestamp: new Date()
        }
      ]);
      setErrorMsg(null);
      localStorage.removeItem("recycle_civil_chat_history_v1");
    }
  };

  const filteredInquiries = QUICK_INQUIRIES.filter(inq => 
    inq.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inq.query.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inq.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderFormattedMessageText = (rawText: string) => {
    const lines = rawText.split("\n");
    return (
      <div className="space-y-2 text-slate-700 leading-relaxed text-sm break-words select-text">
        {lines.map((line, index) => {
          const trimmed = line.trim();
          
          // Check for bullet point
          if (trimmed.startsWith("•") || trimmed.startsWith("-") || trimmed.startsWith("*")) {
            const cleanContent = trimmed.replace(/^[•\-*]\s*/, "");
            return (
              <div key={index} className="flex items-start gap-2 pl-1.5 my-1">
                <span className="text-emerald-500 font-bold mt-1 text-sm">•</span>
                <span className="flex-1 font-normal text-slate-800">{cleanContent}</span>
              </div>
            );
          }

          // Check if it is a major header
          if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            return (
              <h4 key={index} className="font-bold text-slate-900 border-l-4 border-emerald-500 pl-2 py-0.5 mt-4 mb-2">
                {trimmed}
              </h4>
            );
          }

          // Render empty space for double breaks
          if (trimmed === "") {
            return <div key={index} className="h-2" />;
          }

          // Handle simple bold tags if they are found
          return (
            <p key={index} className="font-normal text-slate-800">
              {line}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col selection:bg-emerald-100 selection:text-emerald-800">
      
      {/* Top Banner & Header */}
      <header className="bg-white border-b border-slate-200 shadow-xs sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 text-white p-2.5 rounded-2xl flex items-center justify-center shadow-xs">
              <Recycle className="h-6 w-6 stroke-[1.8]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                  행정 지원 포털
                </span>
                <span className="bg-emerald-50 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-100">
                  자원순환과 15년 차 경력 설계
                </span>
              </div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                OO구청 자원순환 민원 AI 비서
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 font-mono hidden md:inline-flex items-center gap-1.5 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              주민 종합 서비스 상시 보급 중
            </span>
            <button
              onClick={handleResetChat}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-slate-200 transition-colors"
              title="상담 이력 초기화"
              id="reset_chat_btn"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              대화 초기화
            </button>
          </div>
        </div>
      </header>

      {/* Tabs for Mobile Interface */}
      <div className="bg-white border-b border-slate-200 flex sm:hidden sticky top-[73px] z-30">
        <button
          onClick={() => setActiveTab("chat")}
          className={`flex-1 py-3 text-center text-sm font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === "chat" 
              ? "border-emerald-500 text-emerald-600 bg-emerald-50/20" 
              : "border-transparent text-slate-500"
          }`}
          id="tab_chat"
        >
          <Bot className="h-4 w-4" />
          AI 민원 챗봇
        </button>
        <button
          onClick={() => setActiveTab("manual")}
          className={`flex-1 py-3 text-center text-sm font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === "manual" 
              ? "border-emerald-500 text-emerald-600 bg-emerald-50/20" 
              : "border-transparent text-slate-500"
          }`}
          id="tab_manual"
        >
          <BookOpen className="h-4 w-4" />
          대민 가이드
        </button>
      </div>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 md:py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-hidden">
        
        {/* LEFT COLUMN: Administrative Summary Manual & Quick preset FAQs */}
        <section className={`lg:col-span-5 flex flex-col gap-4 ${activeTab === "manual" ? "block" : "hidden lg:flex"}`}>
          
          {/* Official Administrative Waste Discharge Sheet */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-emerald-50 p-2 rounded-xl text-emerald-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">행정 배출 지침 매뉴얼</h3>
                <p className="text-slate-500 text-xs">자원순환과 정식 공공 배출 기준요령</p>
              </div>
            </div>

            <div className="space-y-4">
              
              {/* Bulky Waste */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex gap-3">
                <span className="text-xl">🛏️</span>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">1. 대형 폐기물 (가구, 매트리스 등)</h4>
                  <ul className="text-slate-600 text-xs space-y-1 pl-1">
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>배출 방법:</strong> 구청 홈페이지 온라인 신고 후 필증 출력 부착, 또는 동 주민센터 방문 신고 후 배출</span>
                    </li>
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>수거 요일:</strong> 매주 <strong>월, 수, 금요일</strong> 정기 수거</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Home Appliance */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex gap-3">
                <span className="text-xl">📺</span>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">2. 폐가전제품 (TV, 냉장고, 세탁기 등)</h4>
                  <ul className="text-slate-600 text-xs space-y-1 pl-1">
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>수거 방법:</strong> 무상방문수거 서비스 접수 (수수료 면제)
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-slate-500">전화: 1599-0903</span>
                          <span className="text-[10px] text-zinc-300">|</span>
                          <a href="https://15990903.or.kr" target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 underline flex items-center gap-0.5">
                            웹사이트 이동 <ExternalLink className="h-2 w-2" />
                          </a>
                        </div>
                      </span>
                    </li>
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>소형 가전:</strong> 노트북, 청소기 등 <strong>5개 이상</strong> 동시 배출 시 무상수거, 5개 미만은 일반 대형 폐기물로 신고하고 수수료 납부 필요</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* General & Food Waste */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex gap-3">
                <span className="text-xl">🗑️</span>
                <div className="space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">3. 음식물 및 일반 쓰레기</h4>
                  <ul className="text-slate-600 text-xs space-y-1 pl-1">
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>배출 시간:</strong> 배출일 기준 <strong>전일 18:00 ~ 당일 21:00</strong>까지 엄수</span>
                    </li>
                    <li className="flex items-start gap-1">
                      <span className="text-emerald-500">•</span>
                      <span><strong>준수 요령:</strong> 동별 지정 규격 봉투(음식물/일반 전용)에 담아 집 앞 지정지 배출</span>
                    </li>
                  </ul>
                </div>
              </div>

            </div>
          </div>

          {/* Quick FAQ / Presets search block */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden min-h-[300px]">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-50 p-2 rounded-xl text-emerald-600">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">자주 묻는 생활 민원 (FAQ)</h3>
              </div>
              <span className="text-[10px] hover:underline cursor-pointer text-slate-500" onClick={() => setSearchQuery("")}>전체보기</span>
            </div>

            {/* Smart Preset search */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="가전, 가구, 매트리스, 요일 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 hover:bg-slate-150 focus:bg-white text-xs border border-slate-200 focus:border-emerald-500 rounded-xl focus:outline-hidden transition-all text-slate-800 placeholder-slate-400"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Presets List scrollable */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {filteredInquiries.length > 0 ? (
                filteredInquiries.map((inq) => (
                  <button
                    key={inq.id}
                    onClick={() => {
                      setInputText(inq.query);
                      setActiveTab("chat");
                    }}
                    className="w-full text-left p-3 rounded-2xl hover:bg-emerald-50/50 border border-slate-100 hover:border-emerald-200 transition-all flex items-center justify-between group cursor-pointer bg-slate-50/40"
                  >
                    <div className="space-y-0.5 max-w-[90%]">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm ${
                          inq.category === "bulky" ? "bg-amber-100 text-amber-800" :
                          inq.category === "appliance" ? "bg-blue-100 text-blue-800" :
                          inq.category === "general" ? "bg-green-100 text-green-800" :
                          "bg-purple-100 text-purple-800"
                        }`}>
                          {inq.category === "bulky" ? "대형가구" :
                           inq.category === "appliance" ? "폐가전" :
                           inq.category === "general" ? "일반/음식물" :
                           "기타배출"}
                        </span>
                        <span className="text-slate-800 text-xs font-bold truncate">{inq.title}</span>
                      </div>
                      <p className="text-slate-500 text-[11px] truncate">{inq.description}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                  <AlertCircle className="h-8 w-8 text-slate-350" />
                  <p className="text-xs">일치하는 배출 항목이 없습니다.</p>
                  <button 
                    onClick={() => setSearchQuery("")} 
                    className="text-emerald-600 text-xs underline font-semibold mt-1"
                  >
                    검색어 지우기
                  </button>
                </div>
              )}
            </div>

            {/* Official division desk detail card */}
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-3 bg-emerald-50/30 p-3 rounded-2xl border border-emerald-100/50">
              <div className="bg-emerald-500 text-white p-2 rounded-xl">
                <Phone className="h-4 w-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  자원순환과 민원 상담실
                  <span className="text-[10px] text-emerald-600 font-normal">02-XXX-XXXX</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-tight">행정지침 매뉴얼에 명시되지 않은 폐기물 수수료 등은 부서로 문의하시면 상냥하게 안내 및 접수해 드립니다.</p>
              </div>
            </div>

          </div>

        </section>

        {/* RIGHT COLUMN: Chatbot Area */}
        <section className={`lg:col-span-7 flex flex-col bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden ${activeTab === "chat" ? "flex" : "hidden lg:flex"}`} style={{ height: "calc(100vh - 120px - 40px)" }}>
          
          {/* Chat Assistant Status Title Bar */}
          <div className="bg-slate-50/60 border-b border-slate-100 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="bg-emerald-100 p-2.5 rounded-2xl text-emerald-600 flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <span className="absolute bottom-[-1px] right-[-1px] block h-3 w-3 rounded-full bg-emerald-500 border-2 border-white"></span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-bold text-slate-900 text-sm">공공행정 전문 민원 비서</h2>
                  <span className="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                    15년 경력
                  </span>
                </div>
                <p className="text-slate-500 text-[11px] flex items-center gap-1">
                  <span>자원순환과 주민 전용 응대 시스템</span>
                </p>
              </div>
            </div>

            <span className="text-xs text-slate-600 bg-white border border-slate-150 px-3 py-1 rounded-full shadow-2xs font-medium">
              맑고 밝은 우리 구 주민 비서
            </span>
          </div>

          {/* Privacy Protection Announcement */}
          <div className="bg-amber-50 text-amber-800 border-b border-amber-105/50 px-5 py-2.5 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>주민 개인정보 보호 주의:</strong> 대화를 통한 민원 진행 과정에서 안전을 장담할 수 없는 
              개인정보<strong>(이름, 주민등록번호, 개인 연락처 등)</strong>를 요구하거나 입력하지 않도록 각별히 유의해 주시기 바랍니다.
            </div>
          </div>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-slate-50/30">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] md:max-w-[80%] ${
                  msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {/* Avatar Icon */}
                <div className={`p-2 rounded-2xl h-9 w-9 flex items-center justify-center shrink-0 shadow-3xs ${
                  msg.sender === "user" 
                    ? "bg-slate-700 text-white" 
                    : "bg-emerald-500 text-white"
                }`}>
                  {msg.sender === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                {/* Bubble */}
                <div className="space-y-1">
                  <div className={`flex items-center gap-1.5 text-[10px] text-slate-400 ${
                    msg.sender === "user" ? "justify-end text-right" : ""
                  }`}>
                    <span className="font-bold text-slate-600">
                      {msg.sender === "user" ? "구민" : "행정 AI 비서 (자원순환과)"}
                    </span>
                    <span>•</span>
                    <span>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className={`px-4 py-3.5 rounded-3xl text-sm shadow-3xs border ${
                    msg.sender === "user"
                      ? "bg-slate-800 text-white border-slate-700 rounded-tr-xs"
                      : "bg-white text-slate-800 border-slate-200/80 rounded-tl-xs"
                  }`}>
                    {msg.sender === "user" ? (
                      <p className="whitespace-pre-wrap leading-relaxed select-text font-normal">{msg.text}</p>
                    ) : (
                      renderFormattedMessageText(msg.text)
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* API Loading Animation */}
            {isLoading && (
              <div className="flex gap-3 max-w-[70%] mr-auto items-center">
                <div className="p-2 rounded-2xl h-9 w-9 bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400">민원 안내 시스템 처리 중...</span>
                  <div className="bg-white px-4 py-3 border border-slate-200 rounded-2xl rounded-tl-xs shadow-3xs flex items-center justify-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0ms" }}></span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "150ms" }}></span>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "300ms" }}></span>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message banner */}
            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-2.5 max-w-[90%] mx-auto text-rose-800">
                <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="text-xs font-bold leading-none">오류 지침 발생</p>
                  <p className="text-[11px] leading-normal">{errorMsg}</p>
                  <button 
                    onClick={() => {
                      if (messages.length > 1) {
                        const lastUser = [...messages].reverse().find(m => m.sender === "user");
                        if (lastUser) {
                          handleSendMessage(lastUser.text);
                        }
                      }
                    }} 
                    className="text-[11px] text-rose-600 font-bold underline block mt-1 hover:text-rose-800"
                  >
                    마지막 질문으로 재시도하기
                  </button>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick prompt assistant inline badges helper */}
          {messages.length < 3 && (
            <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100">
              <span className="text-[10px] text-slate-500 block mb-1.5 font-bold flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-emerald-500" />
                추천 배출 질문 퀵 버튼
              </span>
              <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full custom-scrollbar-h">
                <button 
                  onClick={() => handleSendMessage("장롱을 버리려고 하는데 수수료 결제나 배출 신고 절차가 어떻게 되나요?")}
                  className="bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-medium px-3 py-1.5 text-xs rounded-full border border-slate-200 hover:border-emerald-250 cursor-pointer shrink-0 transition-colors"
                >
                  🚪 장롱 배출 신고방법은?
                </button>
                <button 
                  onClick={() => handleSendMessage("냉장고 무상수거 예약은 주말에도 대민 처리가 가능한가요?")}
                  className="bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-medium px-3 py-1.5 text-xs rounded-full border border-slate-200 hover:border-emerald-250 cursor-pointer shrink-0 transition-colors"
                >
                  ❄️ 냉장고 무상수거 신청방법은?
                </button>
                <button 
                  onClick={() => handleSendMessage("포장 배달 용기 비닐이 이물질이 있는데 그대로 비닐류로 분리배출해도 됩니까?")}
                  className="bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-medium px-3 py-1.5 text-xs rounded-full border border-slate-200 hover:border-emerald-250 cursor-pointer shrink-0 transition-colors"
                >
                  🍱 배달 용기 분리수거 방법은?
                </button>
              </div>
            </div>
          )}

          {/* Chat Submission Form */}
          <div className="p-4 bg-white border-t border-slate-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="대형 가구, TV/가전제품 등 배출 관련 궁금한 점을 적어주세요..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isLoading}
                className="flex-1 px-4 py-3 bg-slate-50 focus:bg-white text-xs border border-slate-200 focus:border-emerald-500 rounded-2xl focus:outline-hidden transition-all text-slate-800 placeholder-slate-400 font-normal"
                id="message_input"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className={`p-3 rounded-2xl flex items-center justify-center transition-all ${
                  isLoading || !inputText.trim()
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm hover:shadow-md cursor-pointer active:scale-95"
                }`}
                id="submit_message_btn"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 px-1">
              <span className="flex items-center gap-1">
                <Info className="h-3 w-3 text-slate-400" />
                확실하지 않은 정보는 자원순환과(02-XXX-XXXX)로 안내해 드립니다.
              </span>
              <span>배출 지침 매뉴얼 버전을 준수합니다.</span>
            </div>
          </div>

        </section>

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-6 px-4 shrink-0 text-center text-xs mt-auto">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="font-semibold text-slate-300">
            OO구청 자원순환과 민원 응대 시스템
          </p>
          <p className="text-slate-500 leading-relaxed max-w-xl mx-auto">
            본 시스템은 15년 차 자원순환 행정 지침 매뉴얼을 준수하는 공공 보급형 챗봇입니다. 
            주민 여러분의 생활폐기물 배출 편의를 돕기 위해 최선을 다하고 있습니다.
          </p>
          <div className="text-slate-600 text-[11px] pt-2 border-t border-slate-800 flex flex-wrap justify-center gap-3">
            <span>자원순환과: 02-XXX-XXXX</span>
            <span>|</span>
            <span>대형 폐가전 무상수거: 1599-0953 또는 1599-0903</span>
            <span>|</span>
            <span>© 2026 OO District Office. All Rights Reserved.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
