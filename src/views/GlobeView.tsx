import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Flag,
  HelpCircle,
  ImagePlus,
  Menu,
  MessageCircle,
  Mic,
  Play,
  Plus,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DAILY_SNAPSHOT_DROP_CAP,
  FamilyMemberRecord,
  formatLocalTimeInZone,
  formatRelativeTimeZh,
  getMemberAvatarColors,
  getMemberAvatarLabel,
  SAMPLE_SNAPSHOT_PHOTOS,
  SNAPSHOT_DROP_FEED_REWARD,
  SnapshotInteractionRecord,
  useMockDb,
  WeatherCode,
} from '../store/mockDb';
import { InteractiveGlobe } from '../components/InteractiveGlobe';
import { prepareImageForAiLens } from '../utils/imagePrep';
import { isSpeechSupported, speakZhTw, stopSpeaking } from '../utils/speech';
import { formatAudioSeconds, playSimulatedVoiceChime } from '../utils/voiceAudio';

const MAX_VOICE_SECONDS = 60;

function getWeatherEmoji(code: WeatherCode): string {
  if (code === 'rainy') return '🌧️';
  if (code === 'cloudy') return '☁️';
  return '☀️';
}

function getMemberPronoun(member: Pick<FamilyMemberRecord, 'relation_label' | 'display_name'>): string {
  const text = `${member.relation_label}${member.display_name}`;
  if (/[嬤媽姨姊妹女姑婆奶]/.test(text)) return '她';
  if (/[公爸叔伯舅哥弟爺男]/.test(text)) return '他';
  return '他';
}

interface MemberAvatarProps {
  member: Pick<FamilyMemberRecord, 'id' | 'display_name' | 'relation_label' | 'avatar_url'>;
  failed: boolean;
  onError: () => void;
  textSizeClass?: string;
  imgClassName?: string;
}

/**
 * 通用家族頭像元件：
 * - 優先顯示 member.avatar_url
 * - 若 avatar_url 為空或載入失敗，自動退回該成員稱謂前 1–2 字的暖色圓形頭像，絕不空白或破圖
 */
function MemberAvatar({
  member,
  failed,
  onError,
  textSizeClass = 'text-[17px]',
  imgClassName = '',
}: MemberAvatarProps) {
  const palette = getMemberAvatarColors(member.id);
  const label = getMemberAvatarLabel(member);
  const showImage = Boolean(member.avatar_url) && !failed;

  if (showImage) {
    return (
      <img
        src={member.avatar_url!}
        alt={member.display_name}
        referrerPolicy="no-referrer"
        onError={onError}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full items-center justify-center font-bold text-[#FFFDF9] select-none ${textSizeClass}`}
      style={{
        background: `linear-gradient(135deg, ${palette.from} 0%, ${palette.to} 100%)`,
      }}
      aria-hidden="true"
    >
      {label}
    </div>
  );
}

/**
 * 地球儀分頁（羽化去框格風格）：
 * - 全幅無框互動地球儀 ＋ 頂部橫向滑動「仿 IG 限動頭像列」 ＋ 右上角「？」說明視窗
 * - 點擊頭像列或地球儀城市節點皆直接開啟「仿 IG 限動全螢幕快照檢視器（Story Modal）」
 * - 右下角羽化發光圓形「＋」鈕彈窗發布新快照（保留上傳／範例照與每日 +1 飼料掉落）
 * - 雙軌互動（嚴格僅提供錄製語音／3 秒模擬降級 ＋ 文字輸入框與「🔊 唸給我聽」，絕無罐頭語音）
 */
interface GlobeViewProps {
  onOpenMenu?: () => void;
}

export function GlobeView({ onOpenMenu }: GlobeViewProps) {
  const {
    db,
    activeMembers,
    pendingMembers,
    currentMember,
    currentPet,
    simulatedNow,
    currentMemberDailyQuota,
    familyIdleDays,
    recordGlobeViewActivity,
    postGlobeSnapshot,
    postSnapshotInteraction,
    reportAndHideContent,
    switchMember,
  } = useMockDb();

  // 地球儀目前焦點成員
  const [selectedMemberId, setSelectedMemberId] = useState<string>(currentMember.id);

  // 全螢幕 Story Modal 狀態
  const [storyMemberId, setStoryMemberId] = useState<string | null>(null);
  const [storyIndex, setStoryIndex] = useState<number>(0);
  const [commentsOpen, setCommentsOpen] = useState<boolean>(false);

  // 尚未發布快照的成員輕量友善提示卡片狀態
  const [emptyMemberPromptId, setEmptyMemberPromptId] = useState<string | null>(null);

  // 發布新快照彈窗 & 說明彈窗
  const [composerOpen, setComposerOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [draftImageUrl, setDraftImageUrl] = useState<string>(SAMPLE_SNAPSHOT_PHOTOS[0].imageUrl);
  const [draftCaption, setDraftCaption] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 雙軌互動狀態（文字 + 語音錄製）
  const [textDraft, setTextDraft] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSimulatedRecording, setIsSimulatedRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordingSnapshotId, setRecordingSnapshotId] = useState<string | null>(null);

  // 語音播放與文字朗讀狀態
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [speakingTextId, setSpeakingTextId] = useState<string | null>(null);

  // 輕量檢舉／隱藏行內確認（不使用 window.confirm）
  const [pendingReportKey, setPendingReportKey] = useState<string | null>(null);

  // 柔和浮動回饋提示
  const [feedback, setFeedback] = useState<{ text: string; tone: 'warm' | 'alert' } | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // MediaRecorder / Audio Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);
  const discardRecordingRef = useRef<boolean>(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const stopChimeRef = useRef<(() => void) | null>(null);
  const createdObjectUrlsRef = useRef<string[]>([]);

  const visibleSnapshots = useMemo(
    () => db.globe_snapshots.filter((s) => s.moderation_status === 'visible'),
    [db.globe_snapshots]
  );

  // 依成員分組可見快照（由最新到最舊）
  const snapshotsByMember = useMemo(() => {
    const map = new Map<string, typeof visibleSnapshots>();
    for (const snap of visibleSnapshots) {
      const list = map.get(snap.member_id) ?? [];
      list.push(snap);
      map.set(snap.member_id, list);
    }
    return map;
  }, [visibleSnapshots]);

  const membersWithSnapshots = useMemo(
    () => new Set(Array.from(snapshotsByMember.keys())),
    [snapshotsByMember]
  );

  const storyMember = useMemo(
    () => (storyMemberId ? activeMembers.find((m) => m.id === storyMemberId) ?? null : null),
    [activeMembers, storyMemberId]
  );

  const emptyPromptMember = useMemo(
    () =>
      emptyMemberPromptId
        ? activeMembers.find((m) => m.id === emptyMemberPromptId) ?? null
        : null,
    [activeMembers, emptyMemberPromptId]
  );

  const membersWithStoriesList = useMemo(
    () => activeMembers.filter((m) => membersWithSnapshots.has(m.id)),
    [activeMembers, membersWithSnapshots]
  );

  const storySnapshots = useMemo(
    () => (storyMember ? snapshotsByMember.get(storyMember.id) ?? [] : []),
    [storyMember, snapshotsByMember]
  );

  const safeStoryIndex =
    storySnapshots.length > 0 ? Math.min(storyIndex, storySnapshots.length - 1) : 0;
  const activeSnapshot = storySnapshots[safeStoryIndex] ?? null;

  const activeInteractions = useMemo(() => {
    if (!activeSnapshot) return [];
    return db.snapshot_interactions.filter(
      (i) => i.snapshot_id === activeSnapshot.id && i.moderation_status === 'visible'
    );
  }, [db.snapshot_interactions, activeSnapshot]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const stopAnyAudioPlayback = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (stopChimeRef.current) {
      stopChimeRef.current();
      stopChimeRef.current = null;
    }
    setPlayingVoiceId(null);
  };

  const cleanupRecordingHandles = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const cancelVoiceRecording = () => {
    discardRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    cleanupRecordingHandles();
    setIsRecording(false);
    setIsSimulatedRecording(false);
    setRecordingSec(0);
    setRecordingSnapshotId(null);
  };

  // 離開頁面時清理麥克風、語音與朗讀
  useEffect(() => {
    return () => {
      discardRecordingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupRecordingHandles();
      stopAnyAudioPlayback();
      stopSpeaking();
      createdObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const snapshotDropRemaining = Math.max(
    0,
    DAILY_SNAPSHOT_DROP_CAP - currentMemberDailyQuota.snapshot_drop_count
  );

  // 點擊頂部頭像列或地球儀城市節點：有快照者開全螢幕 Story Modal，尚未發布者顯示友善輕量提示卡片
  const openMemberStory = (memberId: string, initialSnapIdx = 0) => {
    stopAnyAudioPlayback();
    stopSpeaking();
    setSpeakingTextId(null);
    setPendingReportKey(null);
    setCommentsOpen(false);
    setSelectedMemberId(memberId);
    recordGlobeViewActivity();

    const memberSnaps = snapshotsByMember.get(memberId) ?? [];
    if (memberSnaps.length === 0) {
      setStoryMemberId(null);
      setEmptyMemberPromptId(memberId);
      return;
    }

    setEmptyMemberPromptId(null);
    setStoryMemberId(memberId);
    setStoryIndex(initialSnapIdx);
  };

  const closeStoryModal = () => {
    if (isRecording) cancelVoiceRecording();
    stopAnyAudioPlayback();
    stopSpeaking();
    setSpeakingTextId(null);
    setPendingReportKey(null);
    setCommentsOpen(false);
    setStoryMemberId(null);
  };

  // 切換上一則／下一則快照或順暢切換上／下一位有生活照的家族成員
  const handleStoryStep = (direction: 'prev' | 'next') => {
    if (!storyMember) return;
    stopAnyAudioPlayback();
    stopSpeaking();
    setSpeakingTextId(null);
    setPendingReportKey(null);

    const stepPool = membersWithStoriesList.length > 0 ? membersWithStoriesList : activeMembers;

    if (direction === 'next') {
      if (safeStoryIndex < storySnapshots.length - 1) {
        setStoryIndex(safeStoryIndex + 1);
        return;
      }
      const curIdx = stepPool.findIndex((m) => m.id === storyMember.id);
      if (curIdx >= 0 && curIdx < stepPool.length - 1) {
        const nextMember = stepPool[curIdx + 1];
        setSelectedMemberId(nextMember.id);
        setStoryMemberId(nextMember.id);
        setStoryIndex(0);
        setCommentsOpen(false);
      } else {
        closeStoryModal();
      }
      return;
    }

    if (safeStoryIndex > 0) {
      setStoryIndex(safeStoryIndex - 1);
      return;
    }
    const curIdx = stepPool.findIndex((m) => m.id === storyMember.id);
    if (curIdx > 0) {
      const prevMember = stepPool[curIdx - 1];
      const prevSnaps = snapshotsByMember.get(prevMember.id) ?? [];
      setSelectedMemberId(prevMember.id);
      setStoryMemberId(prevMember.id);
      setStoryIndex(Math.max(0, prevSnaps.length - 1));
      setCommentsOpen(false);
    }
  };

  // 旋轉地球儀：嚴格僅觸發輕度活動（recordGlobeViewActivity）
  const handleGlobeInteract = () => {
    recordGlobeViewActivity();
  };

  // 拍照／相簿選擇快照照片
  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const prepared = await prepareImageForAiLens(file);
      setDraftImageUrl(prepared.previewDataUrl);
      setFeedback({ text: '照片已載入完成，寫句簡短說明就能分享給家人喔！', tone: 'warm' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '照片讀取失敗，請改選其他照片。';
      setFeedback({ text: msg, tone: 'alert' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePickSamplePhoto = (sample: (typeof SAMPLE_SNAPSHOT_PHOTOS)[number]) => {
    setDraftImageUrl(sample.imageUrl);
    if (!draftCaption.trim()) {
      setDraftCaption(sample.defaultCaption);
    }
  };

  const handlePublishSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const res = postGlobeSnapshot({
      imageUrl: draftImageUrl,
      caption: draftCaption,
    });
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok && res.snapshot) {
      setDraftCaption('');
      setComposerOpen(false);
      setEmptyMemberPromptId(null);
      setSelectedMemberId(currentMember.id);
      setStoryMemberId(currentMember.id);
      setStoryIndex(0);
      setCommentsOpen(false);
    }
  };

  // 雙軌互動 A：送出標準文字留言
  const handleSendTextInteraction = (snapshotId: string, e: React.FormEvent) => {
    e.preventDefault();
    const res = postSnapshotInteraction({
      snapshotId,
      interactionType: 'text',
      textContent: textDraft,
    });
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok) {
      setTextDraft('');
      setCommentsOpen(true);
    }
  };

  // 雙軌互動 B：錄製真實語音（1～60 秒），無麥克風時自動降級為 3 秒模擬語音
  const finishSimulatedRecording = (snapshotId: string, durationSec: number) => {
    cleanupRecordingHandles();
    setIsRecording(false);
    setIsSimulatedRecording(false);
    setRecordingSec(0);
    setRecordingSnapshotId(null);

    const res = postSnapshotInteraction({
      snapshotId,
      interactionType: 'voice',
      audioUrl: null,
      audioDurationSec: Math.max(1, Math.min(MAX_VOICE_SECONDS, durationSec)),
      isSimulatedAudio: true,
    });
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok) setCommentsOpen(true);
  };

  const startVoiceRecording = async (snapshotId: string) => {
    if (isRecording) return;
    stopAnyAudioPlayback();
    stopSpeaking();
    setSpeakingTextId(null);

    discardRecordingRef.current = false;
    setRecordingSnapshotId(snapshotId);
    setRecordingSec(0);

    const canUseMediaRecorder =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    if (canUseMediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];

        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recordStartMsRef.current = Date.now();

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const elapsedSec = Math.max(
            1,
            Math.min(MAX_VOICE_SECONDS, Math.round((Date.now() - recordStartMsRef.current) / 1000))
          );
          const wasDiscarded = discardRecordingRef.current;
          const chunks = [...audioChunksRef.current];
          const mimeType = recorder.mimeType || 'audio/webm';

          cleanupRecordingHandles();
          setIsRecording(false);
          setIsSimulatedRecording(false);
          setRecordingSec(0);
          setRecordingSnapshotId(null);

          if (wasDiscarded) return;

          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: mimeType });
            const audioUrl = URL.createObjectURL(blob);
            createdObjectUrlsRef.current.push(audioUrl);
            const res = postSnapshotInteraction({
              snapshotId,
              interactionType: 'voice',
              audioUrl,
              audioDurationSec: elapsedSec,
              isSimulatedAudio: false,
            });
            setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
            if (res.ok) setCommentsOpen(true);
          } else {
            const res = postSnapshotInteraction({
              snapshotId,
              interactionType: 'voice',
              audioUrl: null,
              audioDurationSec: Math.max(1, elapsedSec),
              isSimulatedAudio: true,
            });
            setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
            if (res.ok) setCommentsOpen(true);
          }
        };

        recorder.start();
        setIsRecording(true);
        setIsSimulatedRecording(false);

        recordTimerRef.current = window.setInterval(() => {
          const secs = Math.floor((Date.now() - recordStartMsRef.current) / 1000);
          setRecordingSec(secs);
          if (secs >= MAX_VOICE_SECONDS) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
        }, 250);
        return;
      } catch {
        cleanupRecordingHandles();
      }
    }

    // 優雅降級：模擬 3 秒語音錄製
    setIsRecording(true);
    setIsSimulatedRecording(true);
    recordStartMsRef.current = Date.now();
    setFeedback({
      text: '無法開啟麥克風，已自動切換為「模擬 3 秒語音留言」模式。',
      tone: 'warm',
    });

    recordTimerRef.current = window.setInterval(() => {
      const secs = Math.floor((Date.now() - recordStartMsRef.current) / 1000);
      setRecordingSec(secs);
      if (secs >= 3) {
        finishSimulatedRecording(snapshotId, 3);
      }
    }, 250);
  };

  const stopAndSubmitRecording = () => {
    if (!isRecording || !recordingSnapshotId) return;
    if (isSimulatedRecording) {
      const elapsed = Math.max(1, Math.round((Date.now() - recordStartMsRef.current) / 1000));
      finishSimulatedRecording(recordingSnapshotId, elapsed);
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleToggleVoicePlayback = (item: SnapshotInteractionRecord) => {
    if (playingVoiceId === item.id) {
      stopAnyAudioPlayback();
      return;
    }
    stopAnyAudioPlayback();
    stopSpeaking();
    setSpeakingTextId(null);
    setPlayingVoiceId(item.id);

    if (item.audio_url && !item.is_simulated_audio) {
      const audio = new Audio(item.audio_url);
      activeAudioRef.current = audio;
      audio.onended = () => {
        activeAudioRef.current = null;
        setPlayingVoiceId(null);
      };
      audio.onerror = () => {
        activeAudioRef.current = null;
        stopChimeRef.current = playSimulatedVoiceChime(item.audio_duration_sec ?? 3, () => {
          stopChimeRef.current = null;
          setPlayingVoiceId(null);
        });
      };
      audio.play().catch(() => {
        activeAudioRef.current = null;
        stopChimeRef.current = playSimulatedVoiceChime(item.audio_duration_sec ?? 3, () => {
          stopChimeRef.current = null;
          setPlayingVoiceId(null);
        });
      });
    } else {
      stopChimeRef.current = playSimulatedVoiceChime(item.audio_duration_sec ?? 3, () => {
        stopChimeRef.current = null;
        setPlayingVoiceId(null);
      });
    }
  };

  const handleToggleSpeakText = (item: SnapshotInteractionRecord) => {
    const content = item.text_content?.trim();
    if (!content) return;

    if (speakingTextId === item.id) {
      stopSpeaking();
      setSpeakingTextId(null);
      return;
    }

    stopAnyAudioPlayback();
    if (!isSpeechSupported()) {
      setFeedback({ text: '此瀏覽器目前不支援語音朗讀功能。', tone: 'alert' });
      return;
    }

    const author = db.family_members.find((m) => m.id === item.member_id);
    const spokenLine = `${author ? `${author.display_name}說：` : ''}${content}`;
    setSpeakingTextId(item.id);
    speakZhTw(spokenLine, {
      onEnd: () => setSpeakingTextId(null),
      onError: () => setSpeakingTextId(null),
    });
  };

  const handleConfirmReport = (targetType: 'snapshot' | 'interaction', targetId: string) => {
    if (playingVoiceId === targetId) stopAnyAudioPlayback();
    if (speakingTextId === targetId) {
      stopSpeaking();
      setSpeakingTextId(null);
    }
    const res = reportAndHideContent({ targetType, targetId });
    setPendingReportKey(null);
    setFeedback({ text: res.message, tone: 'warm' });
  };

  const storyLocalTime = storyMember
    ? formatLocalTimeInZone(simulatedNow, storyMember.timezone_iana)
    : '';

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 54%, #FDF6EB 0%, #F7ECDC 56%, #ECDBC6 100%)',
      }}
    >
      {/* ===== 1. 全幅無框互動地球儀主視覺 ===== */}
      <div className="absolute inset-0 pt-[104px] pb-[78px]">
        <InteractiveGlobe
          members={activeMembers}
          selectedMemberId={selectedMemberId}
          membersWithSnapshots={membersWithSnapshots}
          onSelectMember={(memberId) => openMemberStory(memberId, 0)}
          onGlobeInteract={handleGlobeInteract}
        />
      </div>

      {/* ===== 2. 頂部橫向滑動「仿 IG 限動頭像列」 ＋ 右上角「？」說明鈕 ===== */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-[#FAF3E8]/92 via-[#FAF3E8]/68 to-transparent px-3 pt-3 pb-5">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-2">
          {/* 橫向捲動家族成員頭像列 */}
          <div
            role="list"
            aria-label="家族成員限時動態列"
            className="pointer-events-auto flex flex-1 items-start gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {activeMembers.map((member) => {
              const memberSnaps = snapshotsByMember.get(member.id) ?? [];
              const hasStory = memberSnaps.length > 0;
              const isSelected = member.id === selectedMemberId;

              return (
                <button
                  key={member.id}
                  type="button"
                  role="listitem"
                  onClick={() => openMemberStory(member.id, 0)}
                  aria-label={
                    hasStory
                      ? `查看${member.display_name}的生活快照與天氣`
                      : `查看${member.display_name}的近況與天氣`
                  }
                  className="group flex shrink-0 flex-col items-center gap-1.5 text-center transition-transform active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] rounded-2xl px-1 py-0.5"
                >
                  {/* 頭像圓環：有近期快照顯示溫暖陶橘漸層光環；尚未發布顯示柔和常態外框 */}
                  <div
                    className={`relative flex h-[62px] w-[62px] items-center justify-center rounded-full p-[3px] transition-shadow ${
                      hasStory
                        ? 'bg-gradient-to-tr from-[#C94B2B] via-[#E57C47] to-[#F7C278] shadow-[0_6px_18px_rgba(212,101,62,0.32)]'
                        : 'bg-[#D7C3AE]/90 shadow-[0_4px_12px_rgba(88,54,32,0.12)]'
                    } ${isSelected ? 'scale-[1.04]' : ''}`}
                  >
                    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full ring-2 ring-[#FAF3E8]">
                      <MemberAvatar
                        member={member}
                        failed={Boolean(brokenImages[`avatar_${member.id}`])}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [`avatar_${member.id}`]: true,
                          }))
                        }
                        textSizeClass="text-[18px]"
                        imgClassName="transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  </div>

                  {/* 極簡標籤：稱謂 ＋ 天氣溫度 */}
                  <span className="max-w-[92px] truncate text-[12px] font-bold text-[#3A2B22] tabular-nums whitespace-nowrap">
                    {member.display_name} {getWeatherEmoji(member.weather_code)}
                    {member.temperature_c}°
                  </span>
                </button>
              );
            })}
          </div>

          {/* 右上角圓形「？」說明鈕 ＋ 「☰」功能選單鈕 */}
          <div className="pointer-events-auto mt-1 flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setHelpModalOpen(true)}
              aria-label="查看家族地球儀說明"
              className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#FFFDF9]/78 text-[#7A5038] shadow-[0_8px_24px_rgba(88,54,32,0.12)] backdrop-blur-md ring-1 ring-white/65 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            {onOpenMenu && (
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label="開啟功能選單（成就與設定）"
                className="relative flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#FFFDF9]/82 text-[#4E3526] shadow-[0_8px_24px_rgba(88,54,32,0.14)] backdrop-blur-md ring-1 ring-white/70 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <Menu className="h-5 w-5" />
                {pendingMembers.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D4653E] px-1 text-[11px] font-bold text-[#FFFDF9] ring-2 ring-[#FFFDF9] tabular-nums">
                    {pendingMembers.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===== 3. 右下角羽化發光圓形「＋」發布快照按鈕 ===== */}
      <button
        type="button"
        onClick={() => setComposerOpen(true)}
        aria-label="發布新生活快照"
        className="fixed bottom-[98px] right-4 sm:right-6 z-30 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-gradient-to-tr from-[#C8532C] via-[#DC6A3F] to-[#EE8B5B] text-[#FFFDF9] shadow-[0_12px_32px_rgba(212,101,62,0.42),0_0_0_6px_rgba(255,228,196,0.52)] transition-transform hover:scale-[1.04] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2"
      >
        <Plus className="h-7 w-7" strokeWidth={2.6} />
      </button>

      {/* ===== 4. 柔和浮動互動回饋氣泡 ===== */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            key={feedback.text}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            role="status"
            className="pointer-events-none fixed inset-x-4 top-[116px] z-[58] mx-auto flex max-w-md justify-center"
          >
            <div
              className={`rounded-2xl px-4 py-2.5 text-center text-[15px] font-semibold leading-snug shadow-[0_12px_32px_rgba(40,22,12,0.24)] backdrop-blur-xl ring-1 ring-white/60 ${
                feedback.tone === 'alert'
                  ? 'bg-[#FFF0E8]/94 text-[#8E3519]'
                  : 'bg-[#FFFDF9]/92 text-[#5C3620]'
              }`}
            >
              {feedback.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 4.5 尚未發布快照成員之友善輕量提示卡片（如台南阿嬤、高雄表哥） ===== */}
      <AnimatePresence>
        {emptyPromptMember && !storyMember && (
          <motion.div
            key={`empty-prompt-${emptyPromptMember.id}`}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label={`${emptyPromptMember.display_name}尚未發布生活照提示`}
            className="fixed inset-x-4 bottom-[106px] z-40 mx-auto max-w-md"
          >
            <div className="rounded-[28px] bg-[#FFFDF9]/94 p-4 sm:p-5 text-[#2C211B] shadow-[0_20px_54px_rgba(72,40,20,0.22)] backdrop-blur-xl ring-1 ring-white/80 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-[#E8D7C3] shadow-sm">
                    <MemberAvatar
                      member={emptyPromptMember}
                      failed={Boolean(brokenImages[`avatar_${emptyPromptMember.id}`])}
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [`avatar_${emptyPromptMember.id}`]: true,
                        }))
                      }
                      textSizeClass="text-[16px]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[17px] font-bold text-[#2C211B]">
                      {emptyPromptMember.display_name}
                    </p>
                    <p className="truncate text-xs font-medium text-[#7A5E4D] tabular-nums">
                      {emptyPromptMember.city} · {getWeatherEmoji(emptyPromptMember.weather_code)}{' '}
                      {emptyPromptMember.weather_condition} {emptyPromptMember.temperature_c}°C ·{' '}
                      {formatLocalTimeInZone(simulatedNow, emptyPromptMember.timezone_iana)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEmptyMemberPromptId(null)}
                  aria-label="關閉提示卡片"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5ECE0] text-[#7A5E4D] hover:bg-[#EBDDCC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-[15px] font-medium leading-relaxed text-[#4A372C]">
                {emptyPromptMember.id === currentMember.id
                  ? `${emptyPromptMember.display_name}今天還沒分享生活照，現在就拍一張跟家人報平安吧！`
                  : `${emptyPromptMember.display_name}今天還沒分享生活照，切換成${getMemberPronoun(emptyPromptMember)}的身分拍一張吧！`}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = emptyPromptMember;
                    setEmptyMemberPromptId(null);
                    if (target.id !== currentMember.id) {
                      switchMember(target.id);
                      setFeedback({
                        text: `已切換為「${target.display_name}」，挑張照片分享今天的近況吧！`,
                        tone: 'warm',
                      });
                    }
                    setComposerOpen(true);
                  }}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D4653E] px-4 py-2 text-sm font-bold text-[#FFFDF9] shadow-[0_8px_20px_rgba(212,101,62,0.3)] transition-transform hover:bg-[#BF5631] active:scale-[0.97]"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  <span>
                    {emptyPromptMember.id === currentMember.id
                      ? '立即拍一張生活照'
                      : `切換成${emptyPromptMember.display_name}拍一張`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setEmptyMemberPromptId(null)}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#F3E9DC] px-4 py-2 text-sm font-bold text-[#6E4D3A] hover:bg-[#EAE0D2]"
                >
                  先逛逛
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 5. 仿 IG 限動全螢幕快照檢視器（Story Modal） ===== */}
      <AnimatePresence>
        {storyMember && (
          <motion.div
            key="story-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${storyMember.display_name}的生活快照`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[48] flex items-center justify-center bg-[#18120F]/95 backdrop-blur-xl"
          >
            <div className="relative flex h-full w-full max-w-[520px] flex-col overflow-hidden bg-[#1D1612] sm:my-4 sm:h-[calc(100dvh-32px)] sm:rounded-[32px] sm:shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
              {/* 背景滿版照片（或溫柔空狀態） */}
              {activeSnapshot ? (
                !brokenImages[activeSnapshot.id] ? (
                  <img
                    src={activeSnapshot.image_url}
                    alt={`${storyMember.display_name}在${activeSnapshot.city}分享的生活快照`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({
                        ...prev,
                        [activeSnapshot.id]: true,
                      }))
                    }
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#2B201A] text-[#E6D6C5]">
                    <Camera className="h-10 w-10 text-[#E58A5C]" />
                    <p className="text-base font-semibold">照片暫時無法顯示</p>
                  </div>
                )
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#3A2B23] to-[#231A15] px-8 text-center text-[#FFF6EB]">
                  <Camera className="h-11 w-11 text-[#F0A46C]" />
                  <p className="text-[20px] font-bold">
                    {storyMember.display_name}目前還沒有生活快照
                  </p>
                  <p className="text-sm text-[#DFCBB8] leading-relaxed">
                    {storyMember.city}現在 {getWeatherEmoji(storyMember.weather_code)}{' '}
                    {storyMember.weather_condition} {storyMember.temperature_c}°C · {storyLocalTime}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
                    {storyMember.id === currentMember.id && (
                      <button
                        type="button"
                        onClick={() => {
                          closeStoryModal();
                          setComposerOpen(true);
                        }}
                        className="min-h-[46px] rounded-full bg-[#D4653E] px-5 py-2 text-sm font-bold text-[#FFFDF9]"
                      >
                        分享第一張快照
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleStoryStep('next')}
                      className="min-h-[46px] rounded-full bg-white/15 px-5 py-2 text-sm font-bold text-white backdrop-blur-md hover:bg-white/25"
                    >
                      看下一位家人
                    </button>
                  </div>
                </div>
              )}

              {/* 上方柔和暗角漸層，確保白色進度條與作者資訊清晰可讀 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-black/70 via-black/28 to-transparent"
              />

              {/* 左右點擊切換區域（點左側上一則／上一位家人，點右側下一則／下一位家人） */}
              {activeSnapshot && !commentsOpen && (
                <div className="absolute inset-x-0 top-28 bottom-32 z-10 flex">
                  <button
                    type="button"
                    aria-label="上一則生活快照"
                    onClick={() => handleStoryStep('prev')}
                    className="group flex h-full w-[34%] items-center justify-start pl-2 text-transparent transition-colors hover:text-white/75 focus:outline-none"
                  >
                    <ChevronLeft className="h-8 w-8 drop-shadow" />
                  </button>
                  <button
                    type="button"
                    aria-label="下一則生活快照"
                    onClick={() => handleStoryStep('next')}
                    className="group flex h-full w-[66%] items-center justify-end pr-2 text-transparent transition-colors hover:text-white/75 focus:outline-none"
                  >
                    <ChevronRight className="h-8 w-8 drop-shadow" />
                  </button>
                </div>
              )}

              {/* Story 頂部：多則進度條、頭像、城市天氣時間、檢舉與關閉、寵物天氣連動微標籤 */}
              <div className="relative z-20 px-4 pt-3.5 space-y-2.5">
                {/* 進度條 */}
                <div className="flex items-center gap-1.5">
                  {(storySnapshots.length > 0 ? storySnapshots : [null]).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                    >
                      <div
                        className="h-full rounded-full bg-white transition-all duration-300"
                        style={{
                          width:
                            storySnapshots.length === 0
                              ? '100%'
                              : idx <= safeStoryIndex
                                ? '100%'
                                : '0%',
                        }}
                      />
                    </div>
                  ))}
                </div>

                {/* 成員資訊列 ＋ 檢舉與關閉鈕 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-white/75">
                      <MemberAvatar
                        member={storyMember}
                        failed={Boolean(brokenImages[`avatar_${storyMember.id}`])}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [`avatar_${storyMember.id}`]: true,
                          }))
                        }
                        textSizeClass="text-sm"
                      />
                    </div>
                    <div className="min-w-0 text-white">
                      <div className="flex items-baseline gap-2">
                        <p className="truncate text-[16px] font-bold leading-tight">
                          {storyMember.display_name}
                        </p>
                        {activeSnapshot && (
                          <span className="shrink-0 text-xs text-white/75 tabular-nums">
                            {formatRelativeTimeZh(activeSnapshot.created_at, simulatedNow)}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-white/85 tabular-nums">
                        {activeSnapshot?.city ?? storyMember.city} ·{' '}
                        {getWeatherEmoji(activeSnapshot?.weather_code ?? storyMember.weather_code)}{' '}
                        {activeSnapshot?.temperature_c ?? storyMember.temperature_c}°C · {storyLocalTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {activeSnapshot && (
                      pendingReportKey === `snapshot:${activeSnapshot.id}` ? (
                        <div className="flex items-center gap-1 rounded-full bg-[#3A2218]/90 px-2.5 py-1 text-xs text-white backdrop-blur-md">
                          <span className="font-semibold">隱藏？</span>
                          <button
                            type="button"
                            onClick={() => handleConfirmReport('snapshot', activeSnapshot.id)}
                            className="rounded-full bg-[#D4653E] px-2.5 py-0.5 font-bold text-white"
                          >
                            確認
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingReportKey(null)}
                            className="rounded-full px-1.5 py-0.5 text-white/80"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingReportKey(`snapshot:${activeSnapshot.id}`)}
                          aria-label="檢舉並隱藏這則生活快照"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/28 text-white/85 backdrop-blur-md transition-colors hover:bg-black/45"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={closeStoryModal}
                      aria-label="關閉生活快照檢視器"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-black/32 text-white backdrop-blur-md transition-colors hover:bg-black/50"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 底部深色柔和漸層羽化 ＋ 白色大字內文 ＋ 雙軌互動列 */}
              {activeSnapshot && (
                <div className="relative z-20 mt-auto bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 pt-16 pb-[max(18px,env(safe-area-inset-bottom))] space-y-3">
                  {/* 白色大字快照內文 */}
                  <p className="text-[20px] font-semibold leading-relaxed text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    {activeSnapshot.caption}
                  </p>

                  {/* 半透明歷史留言抽屜（點擊留言圖示展開） */}
                  <AnimatePresence>
                    {commentsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 18 }}
                        transition={{ duration: 0.22 }}
                        className="max-h-[42dvh] overflow-y-auto rounded-[24px] bg-[#1F1713]/82 p-3.5 text-white shadow-2xl backdrop-blur-xl ring-1 ring-white/15 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#FBE9D7] tabular-nums">
                            家人互動留言（{activeInteractions.length}）
                          </span>
                          <button
                            type="button"
                            onClick={() => setCommentsOpen(false)}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold text-white/75 hover:bg-white/10"
                          >
                            收合
                          </button>
                        </div>

                        {activeInteractions.length === 0 ? (
                          <p className="py-4 text-center text-sm text-white/70">
                            還沒有人留言，用下方語音或文字回應家人吧！
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {activeInteractions.map((item) => {
                              const author = db.family_members.find((m) => m.id === item.member_id);
                              const isPlaying = playingVoiceId === item.id;
                              const isSpeaking = speakingTextId === item.id;
                              const reportKey = `interaction:${item.id}`;
                              const isReporting = pendingReportKey === reportKey;

                              return (
                                <div
                                  key={item.id}
                                  className="rounded-2xl bg-white/10 p-3 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-baseline gap-2">
                                      <span className="text-sm font-bold text-[#FFF6EB]">
                                        {author?.display_name ?? '家人'}
                                      </span>
                                      <span className="text-[11px] text-white/65 tabular-nums">
                                        {formatRelativeTimeZh(item.created_at, simulatedNow)}
                                      </span>
                                    </div>

                                    {!isReporting ? (
                                      <button
                                        type="button"
                                        onClick={() => setPendingReportKey(reportKey)}
                                        aria-label="檢舉並隱藏此留言"
                                        className="flex h-7 w-7 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
                                      >
                                        <Flag className="h-3.5 w-3.5" />
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-1 text-[11px]">
                                        <button
                                          type="button"
                                          onClick={() => handleConfirmReport('interaction', item.id)}
                                          className="rounded-full bg-[#D4653E] px-2 py-0.5 font-bold text-white"
                                        >
                                          確認隱藏
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPendingReportKey(null)}
                                          className="rounded-full px-1.5 py-0.5 text-white/75"
                                        >
                                          取消
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {item.interaction_type === 'voice' ? (
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleVoicePlayback(item)}
                                        className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                                          isPlaying
                                            ? 'bg-[#D4653E] text-white'
                                            : 'bg-[#FFFDF9]/90 text-[#6E351B] hover:bg-white'
                                        }`}
                                      >
                                        {isPlaying ? (
                                          <Square className="h-3.5 w-3.5 fill-current" />
                                        ) : (
                                          <Play className="h-3.5 w-3.5 fill-current" />
                                        )}
                                        <span>{isPlaying ? '停止播放' : '播放語音'}</span>
                                        <span className="font-mono text-xs tabular-nums">
                                          {formatAudioSeconds(item.audio_duration_sec ?? 3)}
                                        </span>
                                      </button>
                                      <span className="text-[11px] text-white/65">
                                        {item.is_simulated_audio ? '模擬 3 秒語音' : '現場麥克風錄音'}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      <p className="text-[16px] leading-relaxed text-white">
                                        {item.text_content}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSpeakText(item)}
                                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                                          isSpeaking
                                            ? 'bg-[#D4653E] text-white'
                                            : 'bg-white/18 text-[#FFF5E8] hover:bg-white/28'
                                        }`}
                                      >
                                        {isSpeaking ? (
                                          <VolumeX className="h-3.5 w-3.5 shrink-0" />
                                        ) : (
                                          <Volume2 className="h-3.5 w-3.5 shrink-0" />
                                        )}
                                        <span>{isSpeaking ? '停止朗讀' : '🔊 唸給我聽'}</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* 底部雙軌輸入列：嚴格僅提供留言展開鈕 ＋ 錄製語音（無麥克風降級 3 秒模擬） ＋ 標準文字輸入框 */}
                  {isRecording && recordingSnapshotId === activeSnapshot.id ? (
                    <div className="flex items-center justify-between gap-2 rounded-full bg-[#3A2117]/92 px-4 py-2 text-white backdrop-blur-xl ring-1 ring-[#F4A27B]/50">
                      <div className="flex min-w-0 items-center gap-2 text-sm font-bold">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F05A3B] animate-pulse" />
                        <span className="truncate">
                          {isSimulatedRecording ? '模擬 3 秒錄音中' : '錄製語音中'}
                        </span>
                        <span className="font-mono text-xs text-[#FFD6BD] tabular-nums">
                          {formatAudioSeconds(recordingSec)}/
                          {formatAudioSeconds(isSimulatedRecording ? 3 : MAX_VOICE_SECONDS)}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={stopAndSubmitRecording}
                          className="min-h-[40px] rounded-full bg-[#D4653E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#BE5531] whitespace-nowrap"
                        >
                          送出語音
                        </button>
                        <button
                          type="button"
                          onClick={cancelVoiceRecording}
                          aria-label="取消錄音"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/14 text-white hover:bg-white/24"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => handleSendTextInteraction(activeSnapshot.id, e)}
                      className="flex items-center gap-2"
                    >
                      {/* 展開歷史留言抽屜按鈕 */}
                      <button
                        type="button"
                        onClick={() => setCommentsOpen((v) => !v)}
                        aria-label="展開或收合歷史留言"
                        className={`relative flex h-[48px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold backdrop-blur-md transition-colors ${
                          commentsOpen
                            ? 'bg-[#FFFDF9] text-[#B54F2C]'
                            : 'bg-white/20 text-white hover:bg-white/30'
                        }`}
                      >
                        <MessageCircle className="h-5 w-5 shrink-0" />
                        <span className="tabular-nums">{activeInteractions.length}</span>
                      </button>

                      {/* 軌道 1：錄製語音按鈕 */}
                      <button
                        type="button"
                        disabled={isRecording}
                        onClick={() => startVoiceRecording(activeSnapshot.id)}
                        aria-label="錄製語音留言"
                        className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#D4653E] text-white shadow-[0_6px_18px_rgba(212,101,62,0.4)] transition-transform hover:bg-[#BE5531] active:scale-[0.95] disabled:opacity-50"
                      >
                        <Mic className="h-5 w-5" />
                      </button>

                      {/* 軌道 2：標準文字輸入框 */}
                      <input
                        type="text"
                        value={textDraft}
                        onChange={(e) => setTextDraft(e.target.value)}
                        placeholder={`以${currentMember.relation_label}身分寫句話...`}
                        className="h-[48px] min-w-0 flex-1 rounded-full bg-white/20 px-4 text-[15px] text-white placeholder:text-white/70 backdrop-blur-md focus:bg-white/28 focus:outline-none focus:ring-2 focus:ring-[#F4A27B]"
                      />

                      <button
                        type="submit"
                        disabled={!textDraft.trim()}
                        aria-label="送出文字留言"
                        className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#FFFDF9] text-[#B54F2C] transition-transform hover:bg-white active:scale-[0.95] disabled:opacity-40"
                      >
                        <Send className="h-5 w-5" />
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 6. 發布新快照半透明彈窗（保留上傳／範例照與每日 +1 飼料） ===== */}
      <AnimatePresence>
        {composerOpen && (
          <div className="fixed inset-0 z-[46] flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setComposerOpen(false)}
              className="absolute inset-0 bg-[#2C1D14]/35 backdrop-blur-xs"
            />

            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="發布新生活快照"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 28 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-[#FFFDF9]/92 p-5 pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_24px_64px_rgba(68,40,22,0.24)] backdrop-blur-2xl ring-1 ring-white/75 sm:rounded-[32px]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[20px] font-bold text-[#2C211B]">分享今日生活快照</h2>
                  <p className="mt-0.5 text-xs text-[#7A675B] tabular-nums">
                    {currentMember.display_name} · {currentMember.city} {getWeatherEmoji(currentMember.weather_code)}
                    {currentMember.temperature_c}°C
                    {snapshotDropRemaining > 0
                      ? ` · 今日首發 +${SNAPSHOT_DROP_FEED_REWARD} 飼料`
                      : ` · 今日飼料獎勵已領滿（仍可分享）`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="關閉發布視窗"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#66554A] hover:bg-[#EBD8C3]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handlePublishSnapshot} className="mt-4 space-y-4">
                <div className="overflow-hidden rounded-2xl bg-[#F3E9DC]">
                  <img
                    src={draftImageUrl}
                    alt="待發布快照預覽"
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4E9DC] px-4 py-2.5 text-[15px] font-bold text-[#6E3B23] transition-colors hover:bg-[#EADACA]"
                >
                  <ImagePlus className="h-5 w-5 shrink-0" />
                  <span>{uploadingPhoto ? '正在讀取照片...' : '從相簿或相機上傳照片'}</span>
                </button>

                <div className="grid grid-cols-3 gap-2">
                  {SAMPLE_SNAPSHOT_PHOTOS.map((sample) => {
                    const active = draftImageUrl === sample.imageUrl;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handlePickSamplePhoto(sample)}
                        className={`overflow-hidden rounded-2xl text-left transition-all ${
                          active
                            ? 'ring-2 ring-[#D4653E] shadow-sm'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={sample.imageUrl}
                          alt={sample.label}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <p className="truncate bg-[#FAF3E8] px-1.5 py-1 text-center text-[11px] font-bold text-[#4A382E]">
                          {sample.label}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <textarea
                  rows={2}
                  value={draftCaption}
                  onChange={(e) => setDraftCaption(e.target.value)}
                  placeholder={`說說${currentMember.city}今天的日常小事...`}
                  className="w-full rounded-2xl bg-[#F6EDE1] px-4 py-3 text-[16px] leading-relaxed text-[#2C211B] placeholder:text-[#9A887B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#D4653E]"
                />

                {currentPet.species === 'dog' && (
                  <p className="text-xs font-semibold text-[#3D5C43]">
                    小柴犬當家中：發布後將順便打卡「{currentMember.city}」旅行城市足跡！
                  </p>
                )}

                <button
                  type="submit"
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D4653E] px-5 py-3 text-[17px] font-bold text-[#FFFDF9] shadow-[0_10px_24px_rgba(212,101,62,0.3)] transition-transform hover:bg-[#BE5531] active:scale-[0.98]"
                >
                  <Send className="h-5 w-5 shrink-0" />
                  <span>
                    發布生活快照{snapshotDropRemaining > 0 ? `（+${SNAPSHOT_DROP_FEED_REWARD} 飼料）` : ''}
                  </span>
                </button>
              </form>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      {/* ===== 7. 右上角「？」半透明地球儀說明視窗 ===== */}
      <AnimatePresence>
        {helpModalOpen && (
          <div className="fixed inset-0 z-[46] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpModalOpen(false)}
              className="absolute inset-0 bg-[#2C1D14]/35 backdrop-blur-xs"
            />

            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="家族地球儀說明"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md rounded-[30px] bg-[#FFFDF9]/90 p-5 shadow-[0_24px_60px_rgba(68,40,22,0.22)] backdrop-blur-2xl ring-1 ring-white/75 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[20px] font-bold text-[#2C211B]">家族地球儀小指南</h2>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  aria-label="關閉說明視窗"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#66554A] hover:bg-[#EBD8C3]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-[14px] leading-relaxed text-[#57453A]">
                <div>
                  <h3 className="font-bold text-[#2C211B]">1. 點頭像或地球儀城市看限動</h3>
                  <p>
                    上方頭像列外圈亮起陶橘光環代表有近期生活快照；點擊任一頭像或地球儀上的城市標記，即可全螢幕瀏覽照片、城市天氣與當地即時時間。
                  </p>
                </div>
                <div>
                  <h3 className="font-bold text-[#2C211B]">2. 隱私保護與輕度活動</h3>
                  <p>
                    底層僅保留粗略城市層級座標，不揭露精準住址與他人上線時間。旋轉地球儀或查看城市屬於輕度活動（目前家族閒置 {familyIdleDays} 天，不會重置屋內積灰計時）。
                  </p>
                </div>
                <div>
                  <h3 className="font-bold text-[#2C211B]">3. 發布快照與雙軌互動</h3>
                  <p>
                    點擊右下角「＋」可上傳照片或選用範例照（每人每日首發 +{SNAPSHOT_DROP_FEED_REWARD} 份家族飼料）；檢視快照時可用真實語音（無麥克風自動降級 3 秒模擬）或文字留言（支援「🔊 唸給我聽」）回覆家人。
                  </p>
                </div>
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
