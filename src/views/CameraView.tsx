import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Fish,
  HelpCircle,
  ImagePlus,
  Loader2,
  Menu,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  AiLensLogRecord,
  AiLensRewardOutcome,
  AiLensRiskCategory,
  DAILY_AI_LENS_DROP_CAP,
  DAILY_AI_LENS_SCAN_CAP,
  enforceAiLensSafetyText,
  formatRelativeTimeZh,
  MEDICINE_SAFETY_WARNING,
  useMockDb,
  WILD_FOOD_SAFETY_WARNING,
} from '../store/mockDb';
import { prepareImageForAiLens, PreparedImageData } from '../utils/imagePrep';
import { classifyImageLocally } from '../utils/localVision';
import {
  isSpeechSupported,
  pauseSpeaking,
  resumeSpeaking,
  speakZhTw,
  SpeechState,
  stopSpeaking,
} from '../utils/speech';

const DEFAULT_QUESTION = '這是什麼？怎麼使用？';

const QUICK_QUESTIONS = [
  '這是什麼？怎麼使用？',
  '這可以吃嗎？要注意什麼？',
  '這個按鍵要怎麼按？',
];

type CameraStreamStatus = 'initializing' | 'live' | 'fallback';

const SCAN_SPARKLES = [
  { top: '24%', left: '28%', delay: '0s', size: 8 },
  { top: '38%', left: '66%', delay: '0.45s', size: 10 },
  { top: '54%', left: '36%', delay: '0.9s', size: 7 },
  { top: '62%', left: '68%', delay: '0.25s', size: 9 },
  { top: '31%', left: '48%', delay: '1.15s', size: 6 },
  { top: '70%', left: '46%', delay: '0.7s', size: 8 },
];

function generateClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function captureVideoFrame(video: HTMLVideoElement): PreparedImageData | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const renderResized = (maxSide: number, quality: number): string => {
    const scale = Math.min(1, maxSide / Math.max(vw, vh));
    const targetW = Math.max(1, Math.round(vw * scale));
    const targetH = Math.max(1, Math.round(vh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(video, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  };

  const previewDataUrl = renderResized(640, 0.65);
  if (!previewDataUrl) return null;
  const thumbnailDataUrl = renderResized(180, 0.6) || previewDataUrl;
  const base64 = previewDataUrl.includes(',')
    ? previewDataUrl.slice(previewDataUrl.indexOf(',') + 1)
    : previewDataUrl;

  return {
    base64,
    mimeType: 'image/jpeg',
    previewDataUrl,
    thumbnailDataUrl,
  };
}

function normalizeImageInput(
  input: PreparedImageData | string,
  thumbnailOverride?: string
): PreparedImageData {
  if (typeof input !== 'string') {
    return input;
  }
  const hasPrefix = input.startsWith('data:');
  const previewDataUrl = hasPrefix ? input : `data:image/jpeg;base64,${input}`;
  const mimeMatch = previewDataUrl.match(/^data:([^;]+);base64,/);
  const mimeType = mimeMatch?.[1] || 'image/jpeg';
  const base64 = previewDataUrl.includes(',')
    ? previewDataUrl.slice(previewDataUrl.indexOf(',') + 1)
    : previewDataUrl;

  return {
    base64,
    mimeType,
    previewDataUrl,
    thumbnailDataUrl: thumbnailOverride || previewDataUrl,
  };
}

function getRiskBannerInfo(riskCategory: AiLensRiskCategory): {
  title: string;
  warningText: string;
  toneClass: string;
} | null {
  if (riskCategory === 'medicine') {
    return {
      title: '用藥安全提醒',
      warningText: MEDICINE_SAFETY_WARNING,
      toneClass: 'border-[#D97A54] bg-[#FFF0E8] text-[#7D2B14]',
    };
  }
  if (riskCategory === 'wild_food') {
    return {
      title: '野外植物與菇類安全提醒',
      warningText: WILD_FOOD_SAFETY_WARNING,
      toneClass: 'border-[#C98A32] bg-[#FFF6E5] text-[#6E4409]',
    };
  }
  if (riskCategory === 'other_sensitive') {
    return {
      title: '生活安全小叮嚀',
      warningText: '這項物品使用時請多留意安全，有疑問先請家人一起確認喔。',
      toneClass: 'border-[#C98A32] bg-[#FFF6E5] text-[#6E4409]',
    };
  }
  return null;
}

function getRiskLabel(riskCategory: AiLensRiskCategory): string {
  switch (riskCategory) {
    case 'medicine':
      return '藥品安全提醒';
    case 'wild_food':
      return '野外植物警示';
    case 'other_sensitive':
      return '安全留意';
    default:
      return '日常物品';
  }
}

interface CameraViewProps {
  onOpenMenu?: () => void;
}

export function CameraView({ onOpenMenu }: CameraViewProps) {
  const {
    db,
    currentFamily,
    currentMember,
    pendingMembers,
    simulatedNow,
    simulatedDateKey,
    currentMemberDailyQuota,
    reserveAiLensScanSlot,
    refundAiLensScanSlot,
    recordAiLensSuccess,
  } = useMockDb();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestTimeoutRef = useRef<number | null>(null);
  const activeRequestTokenRef = useRef(0);

  const [cameraStatus, setCameraStatus] = useState<CameraStreamStatus>('initializing');
  const [cameraHint, setCameraHint] = useState<string | null>(null);
  const [preparedImage, setPreparedImage] = useState<PreparedImageData | null>(null);
  const [historyPreviewUrl, setHistoryPreviewUrl] = useState<string | null>(null);
  const [question, setQuestion] = useState<string>('');
  const questionRef = useRef(question);
  questionRef.current = question;

  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<'cloud' | 'local'>('cloud');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeResult, setActiveResult] = useState<AiLensLogRecord | null>(null);
  const [localFallbackLogIds, setLocalFallbackLogIds] = useState<string[]>([]);
  const [isResultSheetOpen, setIsResultSheetOpen] = useState(false);
  const [lastReward, setLastReward] = useState<AiLensRewardOutcome | null>(null);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');

  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const speechAvailable = isSpeechSupported();

  const mountedRef = useRef(true);

  // 啟動即時鏡頭串流：先以較寬鬆的後鏡頭參數請求，失敗時自動降級嘗試 { video: true, audio: false }
  const startLiveCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      if (mountedRef.current) {
        setCameraStatus('fallback');
        setCameraHint('此瀏覽器或預覽環境不支援即時串流，請點下方「手機拍照」或「相簿」');
      }
      return;
    }

    if (mountedRef.current) {
      setCameraStatus('initializing');
      setCameraHint(null);
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    let stream: MediaStream | null = null;
    let lastError: unknown = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
    } catch (primaryErr) {
      lastError = primaryErr;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      } catch (fallbackErr) {
        lastError = fallbackErr;
      }
    }

    if (!mountedRef.current) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      return;
    }

    if (!stream) {
      setCameraStatus('fallback');
      const errName =
        lastError && typeof lastError === 'object' && 'name' in lastError
          ? String((lastError as { name: string }).name)
          : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraHint('尚未允許相機權限，可點上方重試或直接用手機拍照');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraHint('偵測不到即時鏡頭，請直接點「手機拍照」或從相簿選照');
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setCameraHint('鏡頭可能被其他程式佔用，可點上方重試或改用手機拍照');
      } else {
        setCameraHint('目前環境不支援即時預覽，請點「手機拍照」或從相簿選照');
      }
      return;
    }

    streamRef.current = stream;
    setCameraHint(null);
    setCameraStatus('live');

    if (videoRef.current) {
      const videoEl = videoRef.current;
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.srcObject = stream;
      void videoEl.play().catch(() => {
        // 手機瀏覽器若延遲播放，由 autoPlay + playsInline + muted 接手
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void startLiveCamera();

    return () => {
      mountedRef.current = false;
      activeRequestTokenRef.current += 1;
      if (requestTimeoutRef.current !== null) {
        window.clearTimeout(requestTimeoutRef.current);
        requestTimeoutRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort('unmount');
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      stopSpeaking();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [startLiveCamera]);

  // 當清除已選照片返回即時相機時，確保視訊串流持續播放
  const displayPhotoUrl = preparedImage?.previewDataUrl ?? historyPreviewUrl;

  useEffect(() => {
    if (!displayPhotoUrl && cameraStatus === 'live' && videoRef.current && streamRef.current) {
      const videoEl = videoRef.current;
      videoEl.muted = true;
      videoEl.playsInline = true;
      if (videoEl.srcObject !== streamRef.current) {
        videoEl.srcObject = streamRef.current;
      }
      void videoEl.play().catch(() => {});
    }
  }, [displayPhotoUrl, cameraStatus]);

  const readResultAloud = (log: AiLensLogRecord) => {
    const safeSummary = enforceAiLensSafetyText(log.risk_category, log.ai_summary_text);
    const fullText = `這是${log.detected_item_name}。${safeSummary}`;
    speakZhTw(fullText, {
      onStart: () => setSpeechState('speaking'),
      onEnd: () => setSpeechState('idle'),
      onError: () => setSpeechState('idle'),
    });
  };

  const handleTogglePauseResume = () => {
    if (!activeResult) return;
    if (speechState === 'speaking') {
      pauseSpeaking();
      setSpeechState('paused');
    } else if (speechState === 'paused') {
      resumeSpeaking();
      setSpeechState('speaking');
    } else {
      readResultAloud(activeResult);
    }
  };

  const runAiAnalysis = async (
    targetImageInput: PreparedImageData | string,
    thumbnailDataUrl?: string
  ) => {
    if (inFlightRef.current) return;

    const targetImage = normalizeImageInput(targetImageInput, thumbnailDataUrl);
    if (!targetImage.base64 || targetImage.base64.length < 32) {
      setErrorMsg('照片內容異常，請重新拍攝或選擇一張清楚的照片。');
      return;
    }

    setErrorMsg(null);

    // 1. 檢查並預扣每日掃描額度（達 30 次上限不呼叫 API）
    const reservation = reserveAiLensScanSlot();
    if (!reservation.ok) {
      const capMessage = reservation.message ?? '今天探索得夠多了，明天再來吧';
      setErrorMsg(capMessage);
      speakZhTw(capMessage);
      return;
    }

    const requestToken = ++activeRequestTokenRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let didTimeout = false;
    let slotSettled = false;

    const safeRefundSlot = () => {
      if (slotSettled) return;
      slotSettled = true;
      refundAiLensScanSlot(reservation.memberId, reservation.dateKey);
    };

    if (requestTimeoutRef.current !== null) {
      window.clearTimeout(requestTimeoutRef.current);
      requestTimeoutRef.current = null;
    }

    inFlightRef.current = true;
    setIsAnalyzing(true);
    setAnalysisStage('cloud');
    setLastReward(null);
    setIsResultSheetOpen(false);
    setShowQuestionModal(false);
    setShowHistoryDrawer(false);

    // 2. 產生冪等鍵，並立即以語音降低等待體感
    const clientRequestId = generateClientRequestId();
    const finalQuestion = questionRef.current.trim() || DEFAULT_QUESTION;

    speakZhTw('我看一下喔，馬上跟您說', {
      onStart: () => setSpeechState('speaking'),
      onEnd: () => setSpeechState('idle'),
      onError: () => setSpeechState('idle'),
    });

    try {
      let detectedItemName = '';
      let riskCategory: AiLensRiskCategory = 'general';
      let aiSummaryText = '';
      let usedLocalFallback = false;

      // 第一層：嘗試雲端 Gemini API（10 秒超時，不讓長輩久等）
      try {
        const timeoutPromise = new Promise<never>((_, reject) => {
          requestTimeoutRef.current = window.setTimeout(() => {
            didTimeout = true;
            controller.abort('timeout');
            reject(new Error('AI_LENS_TIMEOUT'));
          }, 10000);
        });

        const fetchAndParse = (async () => {
          const response = await fetch('/api/ai-lens', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              imageBase64: targetImage.base64,
              mimeType: targetImage.mimeType,
              question: finalQuestion,
              clientRequestId,
            }),
          });

          const rawText = await response.text().catch(() => '');
          let data: Record<string, unknown> = {};
          if (rawText) {
            try {
              data = JSON.parse(rawText) as Record<string, unknown>;
            } catch {
              data = {};
            }
          }
          return { response, data };
        })();

        const { response, data } = await Promise.race([fetchAndParse, timeoutPromise]);

        if (requestTimeoutRef.current !== null) {
          window.clearTimeout(requestTimeoutRef.current);
          requestTimeoutRef.current = null;
        }

        // 若等待期間使用者已點擊「取消重拍」，退還額度並直接退出
        if (!mountedRef.current || activeRequestTokenRef.current !== requestToken) {
          safeRefundSlot();
          return;
        }

        if (!response.ok) {
          throw new Error(`HTTP_${response.status}`);
        }

        riskCategory =
          data.riskCategory === 'medicine' ||
          data.riskCategory === 'wild_food' ||
          data.riskCategory === 'other_sensitive'
            ? data.riskCategory
            : 'general';

        detectedItemName =
          typeof data.detectedItemName === 'string' && data.detectedItemName.trim()
            ? data.detectedItemName.trim()
            : '生活中的小物品';

        aiSummaryText = enforceAiLensSafetyText(
          riskCategory,
          typeof data.aiSummaryText === 'string' ? data.aiSummaryText : ''
        );
      } catch (cloudErr) {
        if (requestTimeoutRef.current !== null) {
          window.clearTimeout(requestTimeoutRef.current);
          requestTimeoutRef.current = null;
        }

        const cancelledByUser =
          !mountedRef.current ||
          activeRequestTokenRef.current !== requestToken ||
          (controller.signal.aborted && controller.signal.reason === 'user_cancelled');

        if (cancelledByUser) {
          throw cloudErr;
        }

        // 第二層：只要後端 503/429/500/404 或超時/網路異常，立刻無縫切換至瀏覽器本機真實影像辨識（絕不跳紅字報錯）
        console.info(
          '[AiLens] Cloud unavailable or timed out, switching seamlessly to local vision:',
          didTimeout ? '10s timeout' : cloudErr
        );
        if (mountedRef.current) {
          setAnalysisStage('local');
        }

        const localResult = await classifyImageLocally(targetImage.previewDataUrl);

        if (!mountedRef.current || activeRequestTokenRef.current !== requestToken) {
          safeRefundSlot();
          return;
        }

        detectedItemName = localResult.detectedItemName;
        riskCategory = localResult.riskCategory;
        aiSummaryText = enforceAiLensSafetyText(riskCategory, localResult.aiSummaryText);
        usedLocalFallback = localResult.isLocalFallback;
      }

      // 3. 寫入 mockDb（飼料掉落 + feed_transactions + ai_lens_logs + family_last_active_at）
      slotSettled = true;
      const rewardOutcome = recordAiLensSuccess({
        clientRequestId,
        memberId: reservation.memberId,
        dateKey: reservation.dateKey,
        question: finalQuestion,
        detectedItemName,
        riskCategory,
        aiSummaryText,
        thumbnailDataUrl: targetImage.thumbnailDataUrl,
      });

      if (usedLocalFallback) {
        setLocalFallbackLogIds((prev) =>
          prev.includes(rewardOutcome.log.id) ? prev : [...prev, rewardOutcome.log.id]
        );
      }

      setErrorMsg(null);
      setActiveResult(rewardOutcome.log);
      setLastReward(rewardOutcome);
      setIsResultSheetOpen(true);

      // 4. 語音優先呈現：取得結果後自動以 zh-TW 朗讀
      readResultAloud(rewardOutcome.log);
    } catch (err) {
      // 僅在使用者主動取消時退還額度並靜默返回取景畫面
      safeRefundSlot();
      stopSpeaking();
      setSpeechState('idle');

      const cancelledByUser =
        activeRequestTokenRef.current !== requestToken ||
        (controller.signal.aborted && controller.signal.reason === 'user_cancelled');

      if (!cancelledByUser && mountedRef.current) {
        setErrorMsg(
          err instanceof Error && err.message.trim()
            ? err.message.trim()
            : '照片處理時發生異常，請再拍一次試試看喔。'
        );
      }
    } finally {
      if (requestTimeoutRef.current !== null) {
        window.clearTimeout(requestTimeoutRef.current);
        requestTimeoutRef.current = null;
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (activeRequestTokenRef.current === requestToken) {
        inFlightRef.current = false;
        setIsAnalyzing(false);
        setAnalysisStage('cloud');
      }
    }
  };

  // 一鍵取消辨識／壓縮並回到取景畫面
  const handleRetakeOrClear = () => {
    activeRequestTokenRef.current += 1;
    if (requestTimeoutRef.current !== null) {
      window.clearTimeout(requestTimeoutRef.current);
      requestTimeoutRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort('user_cancelled');
      abortControllerRef.current = null;
    }
    inFlightRef.current = false;
    setIsPreparingImage(false);
    setIsAnalyzing(false);
    stopSpeaking();
    setSpeechState('idle');
    setPreparedImage(null);
    setHistoryPreviewUrl(null);
    setErrorMsg(null);
    setActiveResult(null);
    setIsResultSheetOpen(false);
    setLastReward(null);
    if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';

    // 若手機切往原生相機後串流被系統中斷，返回取景時自動嘗試恢復即時鏡頭
    if (
      cameraStatus === 'live' &&
      (!streamRef.current ||
        streamRef.current.getTracks().every((track) => track.readyState === 'ended'))
    ) {
      void startLiveCamera();
    }
  };

  // 共用輕量壓縮與直接帶參執行辨識（完全避免讀到舊 React 狀態閉包）
  const processSelectedPhotoFile = async (file: File) => {
    if (inFlightRef.current || isPreparingImage) return;

    const prepToken = ++activeRequestTokenRef.current;
    setErrorMsg(null);
    stopSpeaking();
    setSpeechState('idle');
    setIsPreparingImage(true);

    try {
      const prepared = await prepareImageForAiLens(file);
      if (!mountedRef.current || activeRequestTokenRef.current !== prepToken) {
        return;
      }

      setPreparedImage(prepared);
      setHistoryPreviewUrl(null);
      setActiveResult(null);
      setIsResultSheetOpen(false);
      setLastReward(null);
      setIsPreparingImage(false);

      // 直接把壓縮好的 base64 Data URL 作為參數傳入，避免 stale state 閉包問題
      void runAiAnalysis(prepared.previewDataUrl, prepared.thumbnailDataUrl);
    } catch (err) {
      if (mountedRef.current && activeRequestTokenRef.current === prepToken) {
        setPreparedImage(null);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : '照片壓縮處理失敗，請重新拍攝或換一張照片試試看。'
        );
      }
    } finally {
      if (mountedRef.current && activeRequestTokenRef.current === prepToken) {
        setIsPreparingImage(false);
      }
    }
  };

  // 相簿選擇照片：壓縮後直接將 base64DataUrl 傳入辨識並清空 input value
  const handleGalleryFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await processSelectedPhotoFile(file);
  };

  // 手機原生相機雙保險：拍照返回後壓縮為最大邊長 800px JPEG，直接帶參啟動 AI 辨識
  const handleNativeCameraCapture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await processSelectedPhotoFile(file);
  };

  const handleShutterPress = () => {
    if (isPreparingImage || isAnalyzing || inFlightRef.current) return;

    if (isScanCapReached) {
      const capMessage = '今天探索得夠多了，明天再來吧';
      setErrorMsg(capMessage);
      speakZhTw(capMessage);
      return;
    }

    // 情況 1：已有照片在取景框中 → 直接將該照片 Data URL 傳入辨識
    if (preparedImage) {
      void runAiAnalysis(preparedImage.previewDataUrl, preparedImage.thumbnailDataUrl);
      return;
    }

    // 情況 2：即時後鏡頭串流已連線 → 直接擷取當前 <video> 畫面並傳入辨識
    if (cameraStatus === 'live' && videoRef.current) {
      const captured = captureVideoFrame(videoRef.current);
      if (captured) {
        setPreparedImage(captured);
        setHistoryPreviewUrl(null);
        void runAiAnalysis(captured.previewDataUrl, captured.thumbnailDataUrl);
        return;
      }
    }

    // 情況 3：沒有即時串流且尚未選照 → 喚起手機原生相機 App 拍照
    nativeCameraInputRef.current?.click();
  };

  const handleOpenHistoryLog = (log: AiLensLogRecord) => {
    setShowHistoryDrawer(false);
    setPreparedImage(null);
    setHistoryPreviewUrl(log.thumbnail_data_url || null);
    setActiveResult(log);
    setLastReward(null);
    setIsResultSheetOpen(true);
    readResultAloud(log);
  };

  const recentLogs = db.ai_lens_logs.slice(0, 10);
  const remainingScans = Math.max(
    0,
    DAILY_AI_LENS_SCAN_CAP - currentMemberDailyQuota.ai_lens_scan_count
  );
  const remainingDrops = Math.max(
    0,
    DAILY_AI_LENS_DROP_CAP - currentMemberDailyQuota.ai_lens_drop_count
  );
  const isScanCapReached = currentMemberDailyQuota.ai_lens_scan_count >= DAILY_AI_LENS_SCAN_CAP;
  const isBusy = isPreparingImage || isAnalyzing;
  const activeRiskBanner = activeResult ? getRiskBannerInfo(activeResult.risk_category) : null;
  const hasCustomQuestion = question.trim().length > 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#17120F] text-[#FFFDF9] select-none">
      {/* 隱藏的手機原生相機（capture="environment"）與相簿選擇器（不加 capture） */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleNativeCameraCapture}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleGalleryFileChange}
        className="hidden"
      />

      {/* ===== 1. 全螢幕取景畫布（即時相機 / 已選照片 / 柔和模擬取景） ===== */}
      <div className="absolute inset-0">
        {/* 保持 video 元素常駐掛載並具備 autoPlay playsInline muted，確保手機瀏覽器立即播放串流 */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            cameraStatus === 'live' && !displayPhotoUrl
              ? 'opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
        />

        {displayPhotoUrl ? (
          <>
            {/* 背景微模糊鋪底，確保各種比例照片都能滿版無黑邊 */}
            <img
              src={displayPhotoUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl"
            />
            <img
              src={displayPhotoUrl}
              alt="AI 鏡頭取景照片"
              className={`relative h-full w-full transition-all duration-300 ${
                isResultSheetOpen
                  ? 'object-cover object-top brightness-90'
                  : 'object-cover'
              }`}
            />
          </>
        ) : cameraStatus !== 'live' ? (
          /* 柔和微暗模擬取景背景（無生硬報錯框） */
          <div className="relative h-full w-full bg-[radial-gradient(circle_at_50%_38%,#342821_0%,#1D1612_58%,#120E0B_100%)]">
            {/* 極淡取景參考九宮格微光 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,244,230,0.8) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,244,230,0.8) 1px, transparent 1px)',
                backgroundSize: '33.333% 33.333%',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[40%] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E8A06E]/12 blur-3xl"
            />
          </div>
        ) : null}

        {/* 辨識中柔和暗化遮罩 */}
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            isBusy ? 'bg-[#140E0A]/42 opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* ===== 2. 畫面中央：Google 智慧鏡頭 L 型對齊角框與掃描光暈 ===== */}
      {!isResultSheetOpen && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] bottom-[29%] flex flex-col items-center justify-center px-6">
          <div
            className={`relative w-[min(74vw,310px)] transition-all duration-300 ${
              isBusy ? 'h-[min(50vw,250px)] max-h-[255px]' : 'h-[min(56vw,290px)] max-h-[300px]'
            }`}
          >
            {/* 柔和中心暖光暈 */}
            <div
              className={`absolute -inset-6 rounded-[44px] bg-[radial-gradient(circle,rgba(255,232,202,0.16)_0%,rgba(255,232,202,0)_72%)] transition-opacity duration-500 ${
                isBusy ? 'opacity-100' : 'opacity-65'
              }`}
            />

            {/* 4 個圓潤發光的白色／暖杏色 L 型角框 */}
            <div
              className={`relative h-full w-full ${
                isBusy ? '' : 'chumi-lens-reticle'
              }`}
            >
              <span className="absolute left-0 top-0 h-11 w-11 rounded-tl-[26px] border-l-[4px] border-t-[4px] border-[#FFF5E8]/95 shadow-[0_0_16px_rgba(255,228,196,0.55)]" />
              <span className="absolute right-0 top-0 h-11 w-11 rounded-tr-[26px] border-r-[4px] border-t-[4px] border-[#FFF5E8]/95 shadow-[0_0_16px_rgba(255,228,196,0.55)]" />
              <span className="absolute bottom-0 left-0 h-11 w-11 rounded-bl-[26px] border-b-[4px] border-l-[4px] border-[#FFF5E8]/95 shadow-[0_0_16px_rgba(255,228,196,0.55)]" />
              <span className="absolute bottom-0 right-0 h-11 w-11 rounded-br-[26px] border-b-[4px] border-r-[4px] border-[#FFF5E8]/95 shadow-[0_0_16px_rgba(255,228,196,0.55)]" />

              {/* 辨識中：柔和光束與光點掃描特效 */}
              {isBusy && (
                <div className="absolute inset-2 overflow-hidden rounded-[22px]">
                  <div className="chumi-lens-scan-beam h-16 w-full bg-gradient-to-b from-transparent via-[#FFE2C2]/45 to-transparent blur-[1px]" />
                  {SCAN_SPARKLES.map((dot, idx) => (
                    <span
                      key={idx}
                      className="chumi-lens-sparkle absolute rounded-full bg-[#FFF4E0] shadow-[0_0_12px_rgba(255,220,175,0.95)]"
                      style={{
                        top: dot.top,
                        left: dot.left,
                        width: dot.size,
                        height: dot.size,
                        animationDelay: dot.delay,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 即時相機尚未啟動時的中央互動引導（主動重試即時鏡頭 ＋ 原生相機／相簿雙保險） */}
            {!displayPhotoUrl && cameraStatus !== 'live' && !isBusy && (
              <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
                {cameraStatus === 'initializing' ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#1C1410]/65 px-4 py-2 text-[15px] font-medium text-[#FFF6EA] backdrop-blur-md ring-1 ring-white/25">
                    <Loader2 className="h-4 w-4 animate-spin text-[#F5B07E]" />
                    <span>正在連接相機鏡頭...</span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void startLiveCamera()}
                      className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#FFFDF9]/24 px-5 py-2.5 text-[16px] font-bold text-[#FFFDF9] shadow-[0_10px_28px_rgba(0,0,0,0.34)] backdrop-blur-md ring-1 ring-white/45 transition-all hover:bg-[#FFFDF9]/34 active:scale-[0.97] whitespace-nowrap"
                    >
                      <Camera className="h-5 w-5 text-[#FFD9B5]" />
                      <span>開啟即時鏡頭</span>
                    </button>

                    <p className="max-w-[260px] text-[13px] font-medium leading-snug text-[#FFEAD6]/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                      {cameraHint ?? '把想問的物品放進框框裡，也可直接點下方拍照'}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => nativeCameraInputRef.current?.click()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#D4653E]/90 px-4 py-2 text-[14px] font-bold text-[#FFFDF9] shadow-[0_8px_22px_rgba(181,79,44,0.38)] backdrop-blur-md ring-1 ring-[#FFD4B8]/40 transition-all hover:bg-[#D4653E] active:scale-[0.97] whitespace-nowrap"
                      >
                        <Camera className="h-4 w-4" />
                        <span>手機拍照</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FFFDF9]/16 px-4 py-2 text-[14px] font-semibold text-[#FFF8EE] shadow-[0_8px_22px_rgba(0,0,0,0.28)] backdrop-blur-md ring-1 ring-white/30 transition-all hover:bg-[#FFFDF9]/26 active:scale-[0.97] whitespace-nowrap"
                      >
                        <ImagePlus className="h-4 w-4 text-[#FFD7B3]" />
                        <span>選照片</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 辨識／處理中語音提示浮標 ＋ 明顯的「✕ 取消重拍」逃生按鈕 */}
          <AnimatePresence>
            {isBusy && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-auto mt-4 flex flex-col items-center gap-2.5"
              >
                <div className="inline-flex items-center gap-2.5 rounded-full bg-[#1C1410]/74 px-5 py-2.5 text-[16px] font-semibold text-[#FFF8EE] shadow-[0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur-md ring-1 ring-[#FFE3C4]/30 whitespace-nowrap">
                  <Loader2 className="h-5 w-5 animate-spin text-[#F5B07E]" />
                  <span>
                    {isPreparingImage
                      ? '正在整理照片，馬上好...'
                      : analysisStage === 'local'
                        ? '正在為您快速辨識中...'
                        : '我看一下喔，馬上跟您說...'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleRetakeOrClear}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full bg-[#1C1410]/76 px-6 py-2 text-[15px] font-bold text-[#FFFDF9] shadow-[0_8px_24px_rgba(0,0,0,0.36)] backdrop-blur-md ring-1 ring-white/42 transition-all hover:bg-[#1C1410]/90 active:scale-[0.96] whitespace-nowrap"
                >
                  <X className="h-4 w-4 text-[#FFD7B3]" />
                  <span>取消重拍</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ===== 3. 頂部透明漸層控制列 ===== */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/62 via-black/26 to-transparent px-4 pt-3.5 pb-8">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          {/* 左側：今日獎勵次數小徽章 */}
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            aria-label="查看今日獎勵與鏡頭說明"
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1C1410]/48 px-3.5 py-2 text-[15px] font-bold text-[#FFF7EC] shadow-[0_6px_20px_rgba(0,0,0,0.24)] backdrop-blur-md ring-1 ring-white/22 transition-all hover:bg-[#1C1410]/65 active:scale-[0.97] tabular-nums whitespace-nowrap"
          >
            <Fish
              className={`h-[18px] w-[18px] shrink-0 ${
                remainingDrops > 0 ? 'text-[#F8B67D]' : 'text-[#C6B5A8]'
              }`}
            />
            <span>
              {currentMemberDailyQuota.ai_lens_drop_count}/{DAILY_AI_LENS_DROP_CAP}
            </span>
          </button>

          {/* 中央（僅在已選照或看紀錄圖且未展開抽屜時）：返回取景／重選 */}
          {displayPhotoUrl && !isBusy && !isResultSheetOpen && (
            <button
              type="button"
              onClick={handleRetakeOrClear}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1C1410]/52 px-4 py-2 text-[14px] font-semibold text-[#FFF7EC] backdrop-blur-md ring-1 ring-white/25 transition-all hover:bg-[#1C1410]/70 active:scale-[0.97] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>重拍</span>
            </button>
          )}

          {/* 右側：最近探索紀錄 + ？說明 */}
          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowHistoryDrawer(true)}
              aria-label="最近探索紀錄"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#1C1410]/48 text-[#FFF7EC] shadow-[0_6px_20px_rgba(0,0,0,0.24)] backdrop-blur-md ring-1 ring-white/22 transition-all hover:bg-[#1C1410]/68 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E]"
            >
              <Clock className="h-5 w-5" />
              {db.ai_lens_logs.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D4653E] px-1 text-[11px] font-bold text-[#FFFDF9] tabular-nums shadow-sm">
                  {Math.min(db.ai_lens_logs.length, 99)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              aria-label="AI 鏡頭使用說明"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C1410]/48 text-[#FFF7EC] shadow-[0_6px_20px_rgba(0,0,0,0.24)] backdrop-blur-md ring-1 ring-white/22 transition-all hover:bg-[#1C1410]/68 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E]"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            {onOpenMenu && (
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label="開啟功能選單（成就與設定）"
                className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#1C1410]/55 text-[#FFF7EC] shadow-[0_6px_20px_rgba(0,0,0,0.26)] backdrop-blur-md ring-1 ring-white/26 transition-all hover:bg-[#1C1410]/75 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E]"
              >
                <Menu className="h-5 w-5" />
                {pendingMembers.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D4653E] px-1 text-[11px] font-bold text-[#FFFDF9] tabular-nums shadow-sm">
                    {pendingMembers.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ===== 4. 底部透明漸層操作區（位於懸浮 Dock 上方） ===== */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/82 via-black/44 to-transparent px-5 pt-10 pb-[calc(6.3rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3">
          {/* 輕量浮動狀態提示（錯誤／額度上限／已收合結果恢復條／自訂提問標籤） */}
          <AnimatePresence mode="popLayout">
            {errorMsg && (
              <motion.div
                key="error-pill"
                role="alert"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl bg-[#3B1B12]/90 px-4 py-3 text-[14px] font-medium text-[#FFEAE0] shadow-lg backdrop-blur-md ring-1 ring-[#F29D7A]/40"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F7A47E]" />
                <span className="flex-1 break-words leading-snug">{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label="關閉提示"
                  className="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#FFD6C2] hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}

            {!errorMsg && isScanCapReached && (
              <motion.div
                key="cap-pill"
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-auto rounded-2xl bg-[#2A1D15]/82 px-4 py-2 text-[15px] font-semibold text-[#FFEAD6] backdrop-blur-md ring-1 ring-white/20"
              >
                今天探索得夠多了，明天再來吧
              </motion.div>
            )}

            {!errorMsg && !isScanCapReached && activeResult && !isResultSheetOpen && (
              <motion.button
                key="reopen-result"
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                onClick={() => setIsResultSheetOpen(true)}
                className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FFFDF9]/90 px-4 py-2 text-[15px] font-bold text-[#2C211B] shadow-[0_10px_28px_rgba(0,0,0,0.3)] backdrop-blur-md transition-transform active:scale-[0.97]"
              >
                <ChevronUp className="h-4 w-4 text-[#D4653E]" />
                <span className="max-w-[200px] truncate">
                  查看結果：{activeResult.detected_item_name}
                </span>
              </motion.button>
            )}

            {!errorMsg && !isResultSheetOpen && hasCustomQuestion && (
              <motion.div
                key="question-preview"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-auto inline-flex max-w-[90%] items-center gap-2 rounded-full bg-[#1C1410]/62 px-3.5 py-1.5 text-[14px] text-[#FFEAD6] backdrop-blur-md ring-1 ring-[#F5B07E]/35"
              >
                <span className="truncate">提問：{question.trim()}</span>
                <button
                  type="button"
                  onClick={() => setQuestion('')}
                  aria-label="清除自訂提問"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#F5B07E] hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 懸浮操作列：左相簿、正中央智慧大快門、右側緊鄰「手機拍照」小鈕與自訂提問 */}
          <div className="pointer-events-auto grid w-full max-w-[360px] grid-cols-[1fr_auto_1fr] items-end">
            {/* 左區：相簿選照 */}
            <div className="flex items-end justify-end pr-3.5 sm:pr-5">
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => galleryInputRef.current?.click()}
                  aria-label="從相簿選擇照片"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFFDF9]/18 text-[#FFF8EE] shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md ring-1 ring-white/30 transition-all hover:bg-[#FFFDF9]/28 active:scale-[0.94] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E]"
                >
                  <ImagePlus className="h-5 w-5" />
                </button>
                <span className="text-[12px] font-medium text-[#FFF4E8]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] whitespace-nowrap">
                  相簿
                </span>
              </div>
            </div>

            {/* 中央：正中對齊智慧大快門鈕 */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy || isScanCapReached}
                onClick={handleShutterPress}
                aria-label={
                  preparedImage
                    ? '辨識這張照片'
                    : cameraStatus === 'live'
                      ? '拍下並智慧辨識'
                      : '開啟手機原生相機拍照'
                }
                className="group relative flex h-[76px] w-[76px] items-center justify-center rounded-full p-1.5 ring-[3.5px] ring-[#FFF4E6]/92 shadow-[0_0_32px_rgba(242,155,104,0.52),0_10px_28px_rgba(0,0,0,0.38)] transition-all hover:scale-[1.03] active:scale-[0.94] disabled:opacity-50 disabled:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5B07E]"
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#F29263] via-[#D4653E] to-[#B64825] text-[#FFFDF9] shadow-[inset_0_2px_6px_rgba(255,244,230,0.4)]">
                  {isBusy ? (
                    <Loader2 className="h-8 w-8 animate-spin" />
                  ) : preparedImage || cameraStatus === 'live' ? (
                    <ScanSearch className="h-8 w-8" strokeWidth={2.2} />
                  ) : (
                    <Camera className="h-8 w-8" strokeWidth={2.2} />
                  )}
                </span>
              </button>
              <span className="text-[13px] font-bold tracking-wide text-[#FFF8EE] drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)] whitespace-nowrap">
                {isPreparingImage
                  ? '整理照片中'
                  : isAnalyzing
                    ? '辨識中'
                    : preparedImage
                      ? '辨識照片'
                      : cameraStatus === 'live'
                        ? '拍下辨識'
                        : '拍照辨識'}
              </span>
            </div>

            {/* 右區：緊鄰快門旁的「手機拍照」雙保險小按鈕 ＋ 自訂提問 */}
            <div className="flex items-end justify-start gap-2.5 pl-2.5 sm:gap-3.5 sm:pl-4">
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy || isScanCapReached}
                  onClick={() => nativeCameraInputRef.current?.click()}
                  aria-label="喚起手機原生相機拍照"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFFDF9]/20 text-[#FFF8EE] shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md ring-1 ring-white/35 transition-all hover:bg-[#FFFDF9]/30 active:scale-[0.94] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E]"
                >
                  <Camera className="h-5 w-5 text-[#FFD7B3]" />
                </button>
                <span className="text-[12px] font-medium text-[#FFF4E8]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] whitespace-nowrap">
                  手機拍照
                </span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setShowQuestionModal(true)}
                  aria-label="自訂提問"
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition-all active:scale-[0.94] disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B07E] ${
                    hasCustomQuestion
                      ? 'bg-[#D4653E]/85 text-[#FFFDF9] ring-1 ring-[#FFD4B8]/60 hover:bg-[#D4653E]'
                      : 'bg-[#FFFDF9]/18 text-[#FFF8EE] ring-1 ring-white/30 hover:bg-[#FFFDF9]/28'
                  }`}
                >
                  <MessageSquareText className="h-5 w-5" />
                </button>
                <span className="text-[12px] font-medium text-[#FFF4E8]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] whitespace-nowrap">
                  自訂提問
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== 5. 辨識結果：高對比暖白毛玻璃底部抽屜（約佔 60%，可收合或重拍） ===== */}
      <AnimatePresence>
        {activeResult && isResultSheetOpen && (
          <motion.div
            key="result-sheet-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[45] flex flex-col justify-end"
          >
            {/* 點擊上方留白照片區可收合抽屜，細看原照片 */}
            <button
              type="button"
              aria-label="收合結果檢視原照片"
              onClick={() => setIsResultSheetOpen(false)}
              className="flex-1 w-full bg-gradient-to-b from-black/15 via-transparent to-black/25 cursor-pointer"
            />

            <motion.section
              role="dialog"
              aria-label="厝咪辨識結果"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 310 }}
              className="mx-auto flex max-h-[64dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[32px] bg-[#FFFDF9]/93 text-[#2C211B] shadow-[0_-18px_48px_rgba(24,14,8,0.34)] backdrop-blur-2xl ring-1 ring-white/80"
            >
              {/* 頂部手把列 */}
              <div className="shrink-0 px-6 pt-3 pb-2">
                <div className="mx-auto h-1.5 w-11 rounded-full bg-[#D9C7B6]" />
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[#7A675B]">
                      厝咪辨識結果
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {getRiskLabel(activeResult.risk_category)}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <h2 className="text-[26px] font-bold leading-snug text-[#2C211B]">
                        {activeResult.detected_item_name}
                      </h2>
                      {localFallbackLogIds.includes(activeResult.id) && (
                        <span className="inline-flex shrink-0 items-center rounded-md bg-[#EFE9E1] px-2 py-0.5 text-[11px] font-medium text-[#7B6E64]">
                          本機快速辨識
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${
                        speechState === 'speaking'
                          ? 'bg-[#FCECE4] text-[#D4653E]'
                          : 'bg-[#F5ECE1] text-[#9A8476]'
                      }`}
                    >
                      <Volume2 className="h-5 w-5" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsResultSheetOpen(false)}
                      aria-label="收合結果抽屜"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] transition-colors hover:bg-[#EAD9C5]"
                    >
                      <ChevronDown className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 可捲動主內容區 */}
              <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
                {/* 飼料掉落慶祝特效（含 5% 驚喜暴擊與上限提示） */}
                {lastReward && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative overflow-hidden rounded-2xl p-4 ${
                      lastReward.isCritical
                        ? 'bg-gradient-to-br from-[#FFF1DC] via-[#FCE8DC] to-[#FFF8EA] ring-1 ring-[#D4653E]/45'
                        : 'bg-[#FAF3EA] ring-1 ring-[#E7D8C7]/80'
                    }`}
                  >
                    {lastReward.isCritical && (
                      <motion.div
                        animate={{ rotate: [-10, 12, -10], scale: [1, 1.18, 1] }}
                        transition={{ duration: 1.1, repeat: 3 }}
                        className="pointer-events-none absolute right-3.5 top-3 text-[#D4653E]"
                      >
                        <Sparkles className="h-6 w-6" />
                      </motion.div>
                    )}

                    {lastReward.dropCapReached ? (
                      <div className="flex items-start gap-3">
                        <Fish className="mt-0.5 h-6 w-6 shrink-0 text-[#8C786B]" />
                        <div>
                          <p className="text-[17px] font-bold text-[#3B2C24]">
                            今日飼料已領滿，還是可以繼續問我喔
                          </p>
                          <p className="mt-0.5 text-[14px] text-[#66554A] tabular-nums">
                            每天前 {DAILY_AI_LENS_DROP_CAP} 次探索送小魚乾，目前家族共 {currentFamily.feed_balance} 份。
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <motion.div
                          animate={
                            lastReward.isCritical
                              ? { y: [0, -7, 0, -4, 0], rotate: [0, -8, 8, 0] }
                              : { scale: [0.92, 1.08, 1] }
                          }
                          transition={{ duration: 0.65 }}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            lastReward.isCritical
                              ? 'bg-[#D4653E] text-[#FFFDF9]'
                              : 'bg-[#FCECE4] text-[#C8532C]'
                          }`}
                        >
                          <Fish className="h-6 w-6" />
                        </motion.div>
                        <div className="min-w-0 flex-1 pr-6">
                          <p className="text-[18px] font-bold text-[#2C211B] tabular-nums">
                            {lastReward.isCritical
                              ? `驚喜暴擊！獲得 ${lastReward.feedAwarded} 份小魚乾`
                              : `獲得 ${lastReward.feedAwarded} 份家族小魚乾`}
                          </p>
                          <p className="mt-0.5 text-[14px] text-[#66554A] tabular-nums">
                            {lastReward.isCritical
                              ? `保底 ${lastReward.baseAmount} 份 ＋ 暴擊 +${lastReward.bonusAmount} 份（家族共 ${currentFamily.feed_balance} 份）`
                              : lastReward.bonusAmount > 0
                                ? `保底 ${lastReward.baseAmount} 份 ＋ 加碼 +${lastReward.bonusAmount} 份（家族共 ${currentFamily.feed_balance} 份）`
                                : `已存入家族飼料罐（目前共 ${currentFamily.feed_balance} 份）`}
                          </p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* v2.0 邏輯 A：藥品與野生植物醒目安全警示卡片 */}
                {activeRiskBanner && (
                  <div
                    role="alert"
                    className={`rounded-2xl border-2 p-4 ${activeRiskBanner.toneClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" />
                      <div>
                        <p className="text-[17px] font-bold">{activeRiskBanner.title}</p>
                        <p className="mt-1 text-[17px] font-semibold leading-relaxed">
                          {activeRiskBanner.warningText}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 樂齡大字體口語解說 */}
                <div className="rounded-2xl bg-[#FAF4EC] p-5">
                  <p className="text-[20px] font-medium leading-[1.78] text-[#2C211B]">
                    {enforceAiLensSafetyText(
                      activeResult.risk_category,
                      activeResult.ai_summary_text
                    )}
                  </p>
                </div>
              </div>

              {/* 底部固定操作區：重新唸一次 / 暫停語音 雙大按鈕 ＋ 重拍按鈕 */}
              <div className="shrink-0 border-t border-[#EFE3D4]/80 bg-[#FFFDF9]/95 px-6 pt-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-2.5">
                {speechAvailable ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => readResultAloud(activeResult)}
                      className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#D4653E] px-4 py-3 text-[18px] font-bold text-[#FFFDF9] shadow-[0_8px_20px_rgba(212,101,62,0.28)] transition-all hover:bg-[#BE5531] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                    >
                      <RotateCcw className="h-5 w-5 shrink-0" />
                      <span>重新唸一次</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePauseResume}
                      className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#F3E7D8] px-4 py-3 text-[18px] font-bold text-[#2C211B] transition-all hover:bg-[#EAD9C5] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                    >
                      {speechState === 'paused' ? (
                        <>
                          <Play className="h-5 w-5 shrink-0 text-[#B54F2C]" />
                          <span>繼續語音</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-5 w-5 shrink-0 text-[#B54F2C]" />
                          <span>暫停語音</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-sm text-[#7A675B]">
                    此裝置瀏覽器暫不支援語音朗讀，請直接閱讀上方大字體說明。
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleRetakeOrClear}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-semibold text-[#7A5B49] transition-colors hover:bg-[#F5ECE1] active:scale-[0.99] whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" />
                  <span>再拍下一張</span>
                </button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 6. 自訂提問彈窗（預設隱藏，點擊右側「自訂提問」開啟） ===== */}
      <AnimatePresence>
        {showQuestionModal && (
          <motion.div
            key="question-modal-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[45] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center"
            onClick={() => setShowQuestionModal(false)}
          >
            <motion.div
              role="dialog"
              aria-label="自訂想問的問題"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] bg-[#FFFDF9]/94 p-5 text-[#2C211B] shadow-[0_20px_50px_rgba(24,14,8,0.34)] backdrop-blur-2xl ring-1 ring-white/80 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold">想問厝咪什麼？</h2>
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  aria-label="關閉提問視窗"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] hover:bg-[#EAD9C5]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={DEFAULT_QUESTION}
                maxLength={120}
                autoFocus
                className="min-h-[54px] w-full rounded-2xl bg-[#FAF4EC] px-4 py-3 text-[18px] text-[#2C211B] placeholder:text-[#9A8678] ring-1 ring-[#DFCEBA] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#D4653E]"
              />

              <div className="flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((q) => {
                  const active = question === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuestion(q)}
                      className={`min-h-[44px] rounded-xl px-3.5 py-2 text-[15px] font-medium transition-colors ${
                        active
                          ? 'bg-[#FCECE4] text-[#B54F2C] ring-1 ring-[#D4653E]/50'
                          : 'bg-[#FAF4EC] text-[#5A4437] hover:bg-[#F3E7D8]'
                      }`}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                {hasCustomQuestion && (
                  <button
                    type="button"
                    onClick={() => setQuestion('')}
                    className="min-h-[48px] rounded-2xl px-4 py-2.5 text-[16px] font-semibold text-[#7A675B] hover:bg-[#F5ECE1] whitespace-nowrap"
                  >
                    恢復預設
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  className="min-h-[48px] rounded-2xl bg-[#D4653E] px-6 py-2.5 text-[17px] font-bold text-[#FFFDF9] hover:bg-[#BE5531] active:scale-[0.98] whitespace-nowrap"
                >
                  套用提問
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 7. 最近探索紀錄：半透明清單抽屜 ===== */}
      <AnimatePresence>
        {showHistoryDrawer && (
          <motion.div
            key="history-drawer-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[45] flex flex-col justify-end bg-black/45 backdrop-blur-[3px]"
            onClick={() => setShowHistoryDrawer(false)}
          >
            <motion.section
              role="dialog"
              aria-label="最近探索紀錄"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 310 }}
              onClick={(e) => e.stopPropagation()}
              className="mx-auto flex max-h-[72dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[32px] bg-[#FFFDF9]/92 text-[#2C211B] shadow-[0_-18px_48px_rgba(24,14,8,0.34)] backdrop-blur-2xl ring-1 ring-white/80"
            >
              <div className="shrink-0 px-6 pt-3 pb-3">
                <div className="mx-auto h-1.5 w-11 rounded-full bg-[#D9C7B6]" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[21px] font-bold">最近探索紀錄</h2>
                    <p className="text-[14px] text-[#7A675B] tabular-nums">
                      共 {db.ai_lens_logs.length} 筆 · 點任一筆可重新朗讀
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHistoryDrawer(false)}
                    aria-label="關閉探索紀錄"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] hover:bg-[#EAD9C5]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                {recentLogs.length === 0 ? (
                  <div className="py-10 text-center text-[17px] text-[#7A675B]">
                    目前還沒有探索紀錄，對準物品按快門問問厝咪吧。
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFE3D4]">
                    {recentLogs.map((log) => {
                      const member = db.family_members.find((m) => m.id === log.member_id);
                      const isSelected = activeResult?.id === log.id;
                      return (
                        <button
                          key={log.id}
                          type="button"
                          onClick={() => handleOpenHistoryLog(log)}
                          className={`flex w-full items-start gap-3.5 py-4 text-left transition-colors rounded-2xl px-2 -mx-2 hover:bg-[#FAF4EC] ${
                            isSelected ? 'bg-[#FAF4EC]' : ''
                          }`}
                        >
                          {log.thumbnail_data_url ? (
                            <img
                              src={log.thumbnail_data_url}
                              alt={log.detected_item_name}
                              className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-[#E7D8C7]"
                            />
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F3E7D8] text-[#9A6848]">
                              <Camera className="h-6 w-6" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-[18px] font-bold text-[#2C211B]">
                                {log.detected_item_name}
                              </p>
                              <span className="shrink-0 text-[13px] font-semibold text-[#B54F2C] tabular-nums">
                                {log.feed_awarded > 0
                                  ? log.is_critical
                                    ? `暴擊 +${log.feed_awarded}`
                                    : `+${log.feed_awarded} 份`
                                  : '免費探索'}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-[#57453A]">
                              {log.ai_summary_text}
                            </p>
                            <p className="mt-1 text-[13px] text-[#8C786B] tabular-nums">
                              {member?.display_name ?? '家人'}
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              {getRiskLabel(log.risk_category)}
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              {formatRelativeTimeZh(log.created_at, simulatedNow)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 8. 「？」半透明說明彈窗 ===== */}
      <AnimatePresence>
        {showHelpModal && (
          <motion.div
            key="help-modal-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[45] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
            onClick={() => setShowHelpModal(false)}
          >
            <motion.div
              role="dialog"
              aria-label="AI 鏡頭使用說明"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] bg-[#FFFDF9]/94 p-6 text-[#2C211B] shadow-[0_24px_56px_rgba(24,14,8,0.36)] backdrop-blur-2xl ring-1 ring-white/80 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[22px] font-bold">AI 語音生活鏡頭</h2>
                <button
                  type="button"
                  onClick={() => setShowHelpModal(false)}
                  aria-label="關閉說明"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] hover:bg-[#EAD9C5]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#FAF4EC] p-4 text-[15px] text-[#4E3B30] space-y-1.5 tabular-nums">
                <p className="font-bold text-[#2C211B]">
                  {currentMember.display_name} 今日狀態（{simulatedDateKey}）
                </p>
                <p>
                  小魚乾獎勵：{currentMemberDailyQuota.ai_lens_drop_count}/{DAILY_AI_LENS_DROP_CAP} 次（家族飼料共 {currentFamily.feed_balance} 份）
                </p>
                <p>
                  今日剩餘提問：{remainingScans}/{DAILY_AI_LENS_SCAN_CAP} 次
                </p>
              </div>

              <div className="space-y-2.5 text-[16px] leading-relaxed text-[#4E3B30]">
                <p>
                  <strong className="text-[#2C211B]">1. 對準即拍：</strong>
                  把藥袋、家電按鍵或花草對準框框，按下中央快門就會自動朗讀解說；也可從相簿選照片。
                </p>
                <p>
                  <strong className="text-[#2C211B]">2. 飼料獎勵與暴擊：</strong>
                  每天前 {DAILY_AI_LENS_DROP_CAP} 次辨識保底送小魚乾，還有 5% 機率觸發驚喜暴擊；領滿後仍可免費繼續問。
                </p>
                <p>
                  <strong className="text-[#2C211B]">3. 安全提醒：</strong>
                  若拍到藥品或野外菇類／植物，厝咪會特別跳出安全警示並提醒先向醫師或家人確認。
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#D4653E] text-[18px] font-bold text-[#FFFDF9] hover:bg-[#BE5531] active:scale-[0.98]"
              >
                我知道了
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
