import React, { useEffect } from 'react';
import { AnimatePresence, motion, PanInfo } from 'motion/react';
import { X } from 'lucide-react';

/**
 * 共用毛玻璃基礎樣式：去生硬實線框格，以半透明羽化＋暖棕投影自然融入場景，並維持長輩友善高對比文字。
 */
export const GLASS_SURFACE_CLASS =
  'bg-[#FFFDF9]/78 backdrop-blur-md shadow-[0_8px_28px_-6px_rgba(92,50,24,0.18)] text-[#2C211B]';

interface GlassPillProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  asButton?: boolean;
}

export function GlassPill({
  children,
  className = '',
  onClick,
  ariaLabel,
  asButton = false,
}: GlassPillProps) {
  if (asButton || onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={`inline-flex min-h-[48px] items-center rounded-full px-3.5 py-2 transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${GLASS_SURFACE_CLASS} ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      className={`inline-flex min-h-[48px] items-center rounded-full px-3.5 py-2 ${GLASS_SURFACE_CLASS} ${className}`}
    >
      {children}
    </div>
  );
}

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * 底部滑出毛玻璃抽屜（支援向下拖曳關閉、點擊外部關閉與 Esc 關閉）
 * 層級：z-40（位於 HUD/Dock z-30 之上，系統通知橫幅 z-50 與成就 Toast z-60 之下）
 */
export function GlassSheet({ open, onClose, title, subtitle, children }: GlassSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 85 || info.velocity.y > 420) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          {/* 柔和半透明遮罩，點擊外部即可關閉 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-[#2C211B]/28 backdrop-blur-[2px]"
          />

          {/* 可下滑關閉之毛玻璃 Bottom Sheet */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title ?? '操作抽屜'}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.35 }}
            onDragEnd={handleDragEnd}
            className="relative z-10 flex max-h-[82dvh] w-full max-w-xl flex-col rounded-t-[32px] bg-[#FFFDF9]/90 text-[#2C211B] shadow-[0_-12px_40px_-8px_rgba(68,36,16,0.24)] backdrop-blur-xl"
          >
            {/* 下滑拖曳把柄 */}
            <div className="flex shrink-0 justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
              <span className="h-1.5 w-12 rounded-full bg-[#CBB8A6]/80" aria-hidden="true" />
            </div>

            {(title || subtitle) && (
              <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-1 pb-3">
                <div className="min-w-0">
                  {title && (
                    <h2 className="text-[20px] font-bold leading-snug text-[#2C211B]">{title}</h2>
                  )}
                  {subtitle && (
                    <p className="mt-0.5 text-sm font-medium text-[#6B574B]">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="關閉視窗"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] transition-colors hover:bg-[#EAD7C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="overflow-y-auto px-5 pt-1 pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * 中央毛玻璃彈出視窗（供右上角「？」規則說明與飼料罐照護紀錄小窗共用）
 * 層級：z-40
 */
export function GlassModal({ open, onClose, title, subtitle, children }: GlassModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-[#2C211B]/32 backdrop-blur-[3px]"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] bg-[#FFFDF9]/92 text-[#2C211B] shadow-[0_18px_48px_-12px_rgba(68,36,16,0.28)] backdrop-blur-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5 pb-3">
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold leading-snug text-[#2C211B]">{title}</h2>
                {subtitle && (
                  <p className="mt-0.5 text-sm font-medium text-[#6B574B]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="關閉視窗"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#5A4437] transition-colors hover:bg-[#EAD7C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 pt-1 pb-5">{children}</div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
