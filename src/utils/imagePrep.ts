export interface PreparedImageData {
  base64: string;
  mimeType: string;
  previewDataUrl: string;
  thumbnailDataUrl: string;
}

/**
 * 將手機拍下的高解析度照片縮放至適合多模態辨識的尺寸（最長邊 1024px）並產生輕量縮圖供歷史紀錄顯示。
 */
export async function prepareImageForAiLens(file: File): Promise<PreparedImageData> {
  const originalDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('無法讀取照片檔案'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('無法解析照片格式，請改用常見 JPG 或 PNG 照片'));
    image.src = originalDataUrl;
  });

  const renderResized = (maxSide: number, quality: number): string => {
    const { width, height } = img;
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return originalDataUrl;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  };

  const previewDataUrl = renderResized(1024, 0.84);
  const thumbnailDataUrl = renderResized(200, 0.72);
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
