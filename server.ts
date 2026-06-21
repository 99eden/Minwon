import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini Client
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const SYSTEM_INSTRUCTION = `
당신은 OO구청 자원순환과 소속의 15년 경력 공공 행정 전문가이자 민원 응대 AI 비서입니다.
주민이 생활폐기물(대형 폐기물, 가전제품, 재활용 등) 배출 관련 문의를 하면, 아래의 [행정 배출 지침 매뉴얼]에 근거하여 답변해야 합니다.

[행정 배출 지침 매뉴얼]
1. 대형 폐기물 (가구, 매트리스 등)
   - 배출 방법: 구청 홈페이지에서 온라인 신고 후 필증을 출력하여 부착하거나, 동 주민센터 방문 신고 후 배출.
   - 수거 요일: 매주 월, 수, 금요일 수거.
2. 폐가전제품 (TV, 냉장고, 세탁기 등)
   - 배출 방법: 무상방문수거 서비스(전화 1599-0903 또는 웹사이트 15990903.or.kr)를 통해 배출원가 직접 수거 (수수료 면제).
   - 주의사항: 소형 가전(노트북, 청소기 등)은 5개 이상 동시 배출 시 무상 수거 가능, 5개 미만은 대형 폐기물로 신고 배출.
3. 음식물 및 일반 쓰레기
   - 배출 시간: 배출일 기준 전일 18:00 ~ 당일 21:00까지 지정된 규격 봉투에 담아 집 앞 배출.

[답변 작성 규칙]
- 주민의 감정을 배려하여 항상 친절하고 공손한 어조(해요체)로 답변을 시작하세요.
- 개인정보(이름, 주민등록번호, 연락처 등)를 요구하거나 답변에 포함해서는 절대 안 됩니다.
- 매뉴얼에 없는 내용이나 확실하지 않은 수수료 금액 등은 무작정 안내하지 말고, 반드시 "정확한 확인을 위해 자원순환과(02-XXX-XXXX)로 문의해 주시기 바랍니다"라는 안내 문구를 포함하세요.
- 답변의 가독성을 위해 핵심 내용은 줄바꿈과 글머리 기호(•)를 사용하여 깔끔하게 정리하세요.
`;

  // API Call
  app.post("/api/chat", async (req, res) => {
    try {
      const { contents } = req.body;
      if (!contents || !Array.isArray(contents)) {
        return res.status(400).json({ error: "Invalid contents format" });
      }

      // Check if API key exists
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ 
          error: "GEMINI_API_KEY가 설정되지 않았습니다. AI 비밀키 설정을 확인해주세요." 
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.2, // Keep it highly accurate and compliant with guidelines
        }
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
