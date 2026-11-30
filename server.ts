import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type RiskCategory = 'general' | 'medicine' | 'wild_food' | 'other_sensitive';

interface AiLensResponsePayload {
  detectedItemName: string;
  riskCategory: RiskCategory;
  aiSummaryText: string;
  clientRequestId: string;
  cached?: boolean;
}

const MEDICINE_WARNING = '這看起來和藥品有關，請拿給藥師或醫師確認，不要自己判斷喔。';
const WILD_FOOD_WARNING = '野外的植物或菇類不確定能不能吃，請不要食用，先問問懂的人。';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

// Short-lived in-memory idempotency cache (prevents duplicate Gemini calls on rapid retries)
const idempotencyCache = new Map<string, { payload: AiLensResponsePayload; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCachedResult(clientRequestId: string): AiLensResponsePayload | null {
  const entry = idempotencyCache.get(clientRequestId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    idempotencyCache.delete(clientRequestId);
    return null;
  }
  return { ...entry.payload, cached: true };
}

function setCachedResult(clientRequestId: string, payload: AiLensResponsePayload): void {
  // Keep cache bounded
  if (idempotencyCache.size > 200) {
    const oldestKey = idempotencyCache.keys().next().value;
    if (oldestKey) idempotencyCache.delete(oldestKey);
  }
  idempotencyCache.set(clientRequestId, {
    payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function normalizeRiskCategory(value: unknown): RiskCategory {
  if (
    value === 'general' ||
    value === 'medicine' ||
    value === 'wild_food' ||
    value === 'other_sensitive'
  ) {
    return value;
  }
  return 'general';
}

function enforceSafetyPrefix(riskCategory: RiskCategory, summary: string): string {
  const cleanSummary = summary.trim();
  if (riskCategory === 'medicine') {
    if (cleanSummary.startsWith(MEDICINE_WARNING)) return cleanSummary;
    return `${MEDICINE_WARNING}${cleanSummary}`;
  }
  if (riskCategory === 'wild_food') {
    if (cleanSummary.startsWith(WILD_FOOD_WARNING)) return cleanSummary;
    return `${WILD_FOOD_WARNING}${cleanSummary}`;
  }
  return cleanSummary;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai-lens', async (req, res) => {
    try {
      const { imageBase64, mimeType, question, clientRequestId } = req.body ?? {};

      if (typeof clientRequestId !== 'string' || clientRequestId.trim().length < 4 || clientRequestId.length > 128) {
        res.status(400).json({ error: '缺少有效的請求識別碼（clientRequestId）。' });
        return;
      }

      const trimmedRequestId = clientRequestId.trim();
      const cached = getCachedResult(trimmedRequestId);
      if (cached) {
        res.json(cached);
        return;
      }

      if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 32) {
        res.status(400).json({ error: '請先拍攝或選擇一張清楚的照片。' });
        return;
      }

      const normalizedMime =
        typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
          ? mimeType.toLowerCase() === 'image/jpg'
            ? 'image/jpeg'
            : mimeType.toLowerCase()
          : 'image/jpeg';

      // 剝除 Data URL 前綴，只保留純 Base64 字串
      const pureBase64 = (imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64).trim();

      if (!pureBase64 || pureBase64.length < 32) {
        res.status(400).json({ error: '照片編碼格式無效，請重新拍攝或選擇一張照片。' });
        return;
      }

      if (pureBase64.length > 14 * 1024 * 1024) {
        res.status(413).json({ error: '照片檔案太大了，請重新拍攝或選擇較小的照片。' });
        return;
      }

      const userQuestion =
        typeof question === 'string' && question.trim().length > 0
          ? question.trim().slice(0, 200)
          : '這是什麼？怎麼使用？';

      const ai = getGeminiClient();

      const systemInstruction = [
        '你是《厝咪 ChuMi》裡的溫暖橘貓小幫手，專門陪伴台灣長輩與跨世代家人。',
        '請仔細觀察照片內容，並回傳符合 JSON Schema 的結構化結果。',
        '規則：',
        '1. detectedItemName：簡潔明確的繁體中文物品名稱（例如：除濕機控制面板、白鶴靈芝草、血壓計、感冒藥袋）。',
        '2. riskCategory：',
        '   - 若照片出現任何藥品、藥袋、藥錠、藥水、中藥包、貼布、醫療處方或保健食品劑量疑問，請分類為 "medicine"。',
        '   - 若照片出現野外植物、野生菇類、不明野果、路邊採集或戶外不確定能否食用的植物，請分類為 "wild_food"。',
        '   - 若涉及化學清潔劑混用、電器漏電或高溫燙傷等安全疑慮，請分類為 "other_sensitive"。',
        '   - 一般日常用品、居家家電、常見蔬果餐點與文具，分類為 "general"。',
        '3. aiSummaryText：給台灣長輩聽的溫暖、親切、口語化繁體中文解說，長度約 60 到 100 字。直接說明這是什麼、怎麼用或要注意什麼，避免生硬專業術語與條列符號，像家人站在旁邊輕聲解釋。',
        '   - 若為 medicine，不可自行開立劑量建議或判斷療效，請溫和提醒拿給藥師或醫師確認。',
        '   - 若為 wild_food，不可保證可以食用，請溫和提醒先不要吃。',
      ].join('\n');

      const retryDelaysMs = [1500, 3000];
      const isBusyOrRateLimited = (err: unknown): boolean => {
        const status =
          err && typeof err === 'object' && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : NaN;
        const msg = err instanceof Error ? err.message : String(err);
        return (
          status === 503 ||
          status === 429 ||
          msg.includes('503') ||
          msg.includes('429') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('RESOURCE_EXHAUSTED')
        );
      };

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastGenerateError: unknown = null;

      for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: pureBase64,
                  },
                },
                {
                  text: `家人拍下這張照片並問：「${userQuestion}」。請依規定用繁體中文 JSON 回覆。`,
                },
              ],
            },
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  detectedItemName: {
                    type: Type.STRING,
                    description: '辨識出的物品名稱（繁體中文）',
                  },
                  riskCategory: {
                    type: Type.STRING,
                    enum: ['general', 'medicine', 'wild_food', 'other_sensitive'],
                    description: '物品安全風險分類',
                  },
                  aiSummaryText: {
                    type: Type.STRING,
                    description: '給長輩聽的簡短、溫暖、口語化繁體中文解說（約 60～100 字）',
                  },
                },
                required: ['detectedItemName', 'riskCategory', 'aiSummaryText'],
              },
            },
          });
          break;
        } catch (err) {
          lastGenerateError = err;
          const canRetry = attempt < retryDelaysMs.length && isBusyOrRateLimited(err);
          if (!canRetry) {
            throw err;
          }
          const waitMs = retryDelaysMs[attempt];
          console.warn(`[api/ai-lens] transient busy error, retrying in ${waitMs}ms (attempt ${attempt + 1}/${retryDelaysMs.length})`);
          await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
      }

      if (!response) {
        throw lastGenerateError ?? new Error('UNAVAILABLE');
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: '厝咪剛剛沒有看清楚，請再拍一次試試看喔。' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: '辨識結果格式暫時異常，請稍後再試一次。' });
        return;
      }

      const detectedItemName =
        typeof parsed.detectedItemName === 'string' && parsed.detectedItemName.trim().length > 0
          ? parsed.detectedItemName.trim()
          : '生活中的小物品';
      const riskCategory = normalizeRiskCategory(parsed.riskCategory);
      const baseSummary =
        typeof parsed.aiSummaryText === 'string' && parsed.aiSummaryText.trim().length > 0
          ? parsed.aiSummaryText.trim()
          : '我看了一下這張照片，畫面有點模糊，可以換個光線亮一點的角度再拍給我看喔。';

      const payload: AiLensResponsePayload = {
        detectedItemName,
        riskCategory,
        aiSummaryText: enforceSafetyPrefix(riskCategory, baseSummary),
        clientRequestId: trimmedRequestId,
      };

      setCachedResult(trimmedRequestId, payload);
      res.json(payload);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const errStatus =
        error && typeof error === 'object' && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : NaN;
      console.error('[api/ai-lens] error:', errMsg);

      if (errMsg === 'MISSING_GEMINI_API_KEY') {
        res.status(500).json({
          error: '缺少 API Key：尚未設定 GEMINI_API_KEY，請在 Settings > Secrets 確認金鑰。',
        });
        return;
      }

      if (
        errStatus === 503 ||
        errMsg.includes('503') ||
        errMsg.includes('UNAVAILABLE')
      ) {
        res.status(503).json({
          code: 'MODEL_BUSY',
          error: '現在問厝咪的人有點多，稍微等個幾秒再按一次『辨識照片』喔！',
        });
        return;
      }

      if (errStatus === 429 || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          code: 'MODEL_BUSY',
          error: '現在問厝咪的人有點多，稍微等個幾秒再按一次『辨識照片』喔！',
        });
        return;
      }

      if (errMsg.includes('403') || errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: `Gemini API 金鑰權限驗證未通過（403）：${errMsg}`,
        });
        return;
      }

      if (errMsg.includes('404') || errMsg.includes('NOT_FOUND')) {
        res.status(404).json({
          error: `模型或端點不存在（404）：${errMsg}`,
        });
        return;
      }

      res.status(500).json({
        error: `辨識服務發生錯誤（500）：${errMsg}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChuMi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
