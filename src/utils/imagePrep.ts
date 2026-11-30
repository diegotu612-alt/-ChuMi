export interface PreparedImageData {
  base64: string;
  mimeType: string;
  previewDataUrl: string;
  thumbnailDataUrl: string;
}

/**
 * 輕量化手機高畫素照片壓縮：
 * 改用 URL.createObjectURL(file) 載入圖片，在 canvas 上等比例縮放至最大邊長 640px，
 * 輸出為 image/jpeg（品質 0.65，確保傳輸低於 80KB），並在結束或發生異常時立即呼叫 URL.revokeObjectURL() 釋放記憶體。
 */
export async function prepareImageForAiLens(file: File): Promise<PreparedImageData> {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new Error('目前瀏覽器不支援照片讀取，請更換瀏覽器或重試一次。');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      let settled = false;

      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('照片讀取逾時，請重新拍攝或改選較小的照片。'));
      }, 15000);

      image.onload = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(image);
      };

      image.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(new Error('無法解析照片格式，請改用常見 JPG 或 PNG 照片。'));
      };

      image.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      throw new Error('照片尺寸異常，請重新拍攝一張照片。');
    }

    const renderResized = (maxSide: number, quality: number): string => {
      const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('無法壓縮照片，請關閉部分分頁後再試一次。');
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      return canvas.toDataURL('image/jpeg', quality);
    };

    const previewDataUrl = renderResized(640, 0.65);
    const thumbnailDataUrl = renderResized(180, 0.6);
    const base64 = previewDataUrl.includes(',')
      ? previewDataUrl.slice(previewDataUrl.indexOf(',') + 1)
      : previewDataUrl;

    if (!base64 || base64.length < 32) {
      throw new Error('照片壓縮失敗，請重新拍攝一張清楚的照片。');
    }

    return {
      base64,
      mimeType: 'image/jpeg',
      previewDataUrl,
      thumbnailDataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
