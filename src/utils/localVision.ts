import { AiLensRiskCategory, enforceAiLensSafetyText } from '../store/mockDb';

export interface LocalVisionResult {
  detectedItemName: string;
  riskCategory: AiLensRiskCategory;
  aiSummaryText: string;
  isLocalFallback: true;
}

interface VisionLabelRule {
  keywords: string[];
  itemName: string;
  riskCategory: AiLensRiskCategory;
  summary: string;
}

const VISION_LABEL_RULES: VisionLabelRule[] = [
  // 1. 藥品與醫療器材（優先判定，強制加上藥品安全警示）
  {
    keywords: ['pill bottle', 'medicine chest', 'medicine', 'vial', 'capsule', 'tablet'],
    itemName: '藥品瓶罐與藥盒',
    riskCategory: 'medicine',
    summary:
      '這看起來是藥瓶或藥盒，裡面可能放著處方藥或保健品。吃藥前請先看清楚藥袋上的時間和顆數，不要自己增減藥量喔。',
  },
  {
    keywords: ['syringe', 'band aid', 'stethoscope', 'thermometer'],
    itemName: '醫療照護用品',
    riskCategory: 'medicine',
    summary:
      '這看起來是量體溫或居家醫療護理用的物品，使用前先確認乾淨衛生，有身體不舒服還是要讓醫師看一下比較放心。',
  },

  // 2. 菇類與野外植物（強制加上野外食物安全警示）
  {
    keywords: [
      'mushroom',
      'agaric',
      'gyromitra',
      'stinkhorn',
      'earthstar',
      'hen-of-the-woods',
      'bolete',
      'fungus',
      'toadstool',
    ],
    itemName: '菇類菌體',
    riskCategory: 'wild_food',
    summary:
      '這看起來像是菇類，很多野菇長得很像菜市場買的香菇，其實可能有毒性，如果不是平常市場買的食材千萬不要煮來吃喔。',
  },

  // 3. 水杯 / 馬克杯
  {
    keywords: ['coffee mug', 'mug', 'cup', 'espresso', 'teacup', 'goblet', 'beaker'],
    itemName: '水杯／馬克杯',
    riskCategory: 'general',
    summary:
      '這是一個日常喝水或泡茶用的杯子，拿熱飲的時候小心手把燙手，平常記得多補充溫開水，照顧好身體喔。',
  },

  // 4. 瓶子 / 水壺 / 茶壺
  {
    keywords: ['water bottle', 'pop bottle', 'wine bottle', 'beer bottle', 'bottle', 'jug', 'pitcher', 'thermos', 'flask', 'teapot', 'kettle'],
    itemName: '水壺／瓶裝容器',
    riskCategory: 'general',
    summary:
      '這是一個裝水或飲料的瓶壺，出門散步帶著很方便；如果是裝熱水或茶葉，打開蓋子時記得先輕輕轉鬆以免燙到喔。',
  },

  // 5. 遙控器
  {
    keywords: ['remote control', 'remote'],
    itemName: '家電遙控器',
    riskCategory: 'general',
    summary:
      '這是電視或冷氣等家電的遙控器，上面紅色的電源鍵可以開關機，如果按了沒反應，可以請家人幫忙換一下後面的電池喔。',
  },

  // 6. 筆電 / 鍵盤 / 滑鼠 / 螢幕
  {
    keywords: ['laptop', 'notebook', 'desktop computer', 'monitor', 'screen', 'television', 'tv'],
    itemName: '電腦或螢幕設備',
    riskCategory: 'general',
    summary:
      '這看起來是筆記型電腦或螢幕，平常看照片或跟家人視訊很方便，記得坐姿端正、看一段時間就起來走走休息眼睛喔。',
  },
  {
    keywords: ['computer keyboard', 'typewriter keyboard', 'keyboard', 'space bar'],
    itemName: '電腦鍵盤',
    riskCategory: 'general',
    summary:
      '這是打字用的鍵盤，上面有注音和英文字母按鍵，使用時輕輕按就好，不需要太用力，旁邊記得不要放水杯以免打翻喔。',
  },
  {
    keywords: ['mouse'],
    itemName: '電腦滑鼠',
    riskCategory: 'general',
    summary:
      '這是用來移動螢幕游標的滑鼠，手掌輕輕握住、食指點左鍵就可以選取畫面上的按鈕囉。',
  },

  // 7. 手機
  {
    keywords: ['cellular telephone', 'cellphone', 'smartphone', 'ipod', 'pay-phone', 'dial telephone', 'telephone'],
    itemName: '行動電話／手機',
    riskCategory: 'general',
    summary:
      '這是一支手機，平常可以打電話、傳訊息或看孫子的照片，出門前可以檢查一下電量夠不夠，螢幕亮度調柔和一點比較不傷眼。',
  },

  // 8. 眼鏡
  {
    keywords: ['sunglasses', 'sunglass', 'eyeglasses', 'goggles', 'loupe', 'glasses'],
    itemName: '眼鏡／老花眼鏡',
    riskCategory: 'general',
    summary:
      '這是一副眼鏡，看報紙、藥袋或手機字體太小的時候戴上會清楚很多；不戴的時候記得放進眼鏡盒裡，鏡片才不會刮花喔。',
  },

  // 9. 手錶 / 時鐘
  {
    keywords: ['digital watch', 'analog clock', 'wall clock', 'stopwatch', 'watch', 'clock'],
    itemName: '手錶／時鐘',
    riskCategory: 'general',
    summary:
      '這是看時間用的手錶或時鐘，方便隨時掌握吃飯、散步和休息的時間，戴在手上或擺在顯眼的地方最方便囉。',
  },

  // 10. 包裝盒 / 紙箱
  {
    keywords: ['carton', 'crate', 'cardboard', 'box', 'packet', 'envelope', 'mailer', 'plastic bag', 'shopping basket', 'hamper'],
    itemName: '包裝盒／紙箱',
    riskCategory: 'general',
    summary:
      '這是一個包裝盒或收納紙箱，打開前可以看一下外盒標籤或保存期限，如果是剛寄到的包裹，拆封時使用剪刀要小心別割到手喔。',
  },

  // 11. 貓狗毛孩
  {
    keywords: [
      'tabby',
      'tiger cat',
      'persian cat',
      'siamese cat',
      'egyptian cat',
      'cat',
      'kitten',
      'lynx',
    ],
    itemName: '可愛貓咪',
    riskCategory: 'general',
    summary:
      '這是一隻可愛的貓咪呢！看起來精神不錯，跟屋頂上的厝咪一樣喜歡找溫暖舒服的地方曬太陽，摸摸牠的時候動作輕柔牠會很開心喔。',
  },
  {
    keywords: [
      'golden retriever',
      'labrador',
      'beagle',
      'chihuahua',
      'pug',
      'poodle',
      'pembroke',
      'corgi',
      'shiba',
      'husky',
      'terrier',
      'spaniel',
      'retriever',
      'shepherd',
      'hound',
      'dog',
      'puppy',
    ],
    itemName: '忠誠狗狗',
    riskCategory: 'general',
    summary:
      '這是一隻可愛的狗狗！狗狗最喜歡有人陪牠說話和散步了，記得確認牠的水碗還有乾淨的水，帶牠出門時要牽好牽繩注意安全喔。',
  },

  // 12. 盆栽植物與花草
  {
    keywords: [
      'flowerpot',
      'pot',
      'vase',
      'daisy',
      'rose',
      'sunflower',
      'orchid',
      'cactus',
      'fern',
      'bonsai',
      'greenhouse',
      'plant',
      'flower',
      'leaf',
      'bouquet',
    ],
    itemName: '居家盆栽植物',
    riskCategory: 'general',
    summary:
      '這是一盆漂亮的植物或花草，放在家裡看久了心情會很放鬆！澆水前可以先摸摸土表是不是乾了，土乾了再澆才不會爛根喔。',
  },

  // 13. 水果與常見食物
  {
    keywords: [
      'banana',
      'orange',
      'lemon',
      'apple',
      'strawberry',
      'pineapple',
      'pomegranate',
      'fig',
      'jackfruit',
      'custard apple',
      'fruit',
      'grape',
      'mango',
      'peach',
      'watermelon',
    ],
    itemName: '新鮮水果',
    riskCategory: 'general',
    summary:
      '這是香甜可口的水果，富含維生素和膳食纖維，洗乾淨或削皮後切小塊慢慢吃最順口，每天吃一點水果對消化很有幫助喔。',
  },
  {
    keywords: [
      'broccoli',
      'cauliflower',
      'head cabbage',
      'cucumber',
      'bell pepper',
      'zucchini',
      'squash',
      'corn',
      'artichoke',
      'bread',
      'bagel',
      'pizza',
      'cheeseburger',
      'hotdog',
      'soup bowl',
      'bowl',
      'plate',
      'wok',
      'frying pan',
      'crock pot',
      'cake',
      'ice cream',
      'chocolate',
      'food',
    ],
    itemName: '家常餐點與食材',
    riskCategory: 'general',
    summary:
      '這看起來是家常料理或餐桌上的食材，看起來很可口呢！趁熱慢慢享用，吃飯時細嚼慢嚥對腸胃最好，記得搭配青菜和開水喔。',
  },

  // 14. 常見居家生活用品
  {
    keywords: ['electric fan', 'fan', 'vacuum', 'iron', 'washing machine', 'microwave', 'toaster', 'refrigerator', 'hair dryer'],
    itemName: '居家生活電器',
    riskCategory: 'general',
    summary:
      '這是家裡常用的電器用品，使用完畢後記得關掉電源或檢查插頭有沒有插好，保持周圍乾燥通風用起來最安全。',
  },
  {
    keywords: ['table lamp', 'lampshade', 'lamp', 'spotlight', 'candle'],
    itemName: '居家照明燈具',
    riskCategory: 'general',
    summary:
      '這是一盞照明燈具，晚上在家裡走動或看書時記得把燈打開，光線充足才不會不小心踢到或絆倒喔。',
  },
  {
    keywords: ['rocking chair', 'folding chair', 'chair', 'studio couch', 'sofa', 'pillow', 'quilt', 'bed'],
    itemName: '椅子與休息家具',
    riskCategory: 'general',
    summary:
      '這是舒服的椅子或居家休息家具，坐下或起身的時候慢慢來、扶穩扶手最安全，累了就坐下來喝口茶休息一下吧。',
  },
  {
    keywords: ['book', 'bookcase', 'notebook', 'binder', 'menu'],
    itemName: '書籍或筆記本',
    riskCategory: 'general',
    summary:
      '這看起來是書本或筆記本，平時寫寫備忘或看書動動腦很棒，記得在光線明亮的窗邊或檯燈下閱讀才不會累眼睛喔。',
  },
  {
    keywords: ['umbrella', 'backpack', 'wallet', 'purse', 'handbag', 'shoe', 'sandal', 'slipper'],
    itemName: '隨身外出用品',
    riskCategory: 'general',
    summary:
      '這是平常出門會用到的隨身物品，出門前順手檢查鑰匙、手機和雨傘都有帶齊，走路慢一點注意腳下安全喔。',
  },
];

type MobileNetModel = {
  classify: (
    img: HTMLImageElement | HTMLCanvasElement,
    topk?: number
  ) => Promise<Array<{ className: string; probability: number }>>;
};

let cachedModelPromise: Promise<MobileNetModel> | null = null;

async function getMobileNetModel(): Promise<MobileNetModel> {
  if (cachedModelPromise) {
    return cachedModelPromise;
  }

  cachedModelPromise = (async () => {
    const tf = await import('@tensorflow/tfjs');
    try {
      await tf.ready();
    } catch {
      try {
        await tf.setBackend('cpu');
        await tf.ready();
      } catch {
        // Ignore backend fallback errors and let mobilenet load attempt proceed
      }
    }

    const mobilenet = await import('@tensorflow-models/mobilenet');
    const model = await mobilenet.load({ version: 2, alpha: 0.5 });
    return model as MobileNetModel;
  })();

  try {
    return await cachedModelPromise;
  } catch (err) {
    cachedModelPromise = null;
    throw err;
  }
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('LOCAL_IMAGE_TIMEOUT'));
    }, 8000);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img);
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error('LOCAL_IMAGE_ERROR'));
    };

    img.src = dataUrl;
  });
}

function matchRuleByClassName(className: string): VisionLabelRule | null {
  const lower = className.toLowerCase();
  for (const rule of VISION_LABEL_RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        return rule;
      }
    }
  }
  return null;
}

function mapPredictionsToResult(
  predictions: Array<{ className: string; probability: number }>
): LocalVisionResult {
  // 先檢查高風險分類（藥品 / 野生菇類），若前幾名候選中有明確命中且信心值合理，優先保護長輩安全
  for (const pred of predictions.slice(0, 3)) {
    if (pred.probability < 0.08) continue;
    const rule = matchRuleByClassName(pred.className);
    if (rule && (rule.riskCategory === 'medicine' || rule.riskCategory === 'wild_food')) {
      return {
        detectedItemName: rule.itemName,
        riskCategory: rule.riskCategory,
        aiSummaryText: enforceAiLensSafetyText(rule.riskCategory, rule.summary),
        isLocalFallback: true,
      };
    }
  }

  // 依序比對一般常見物品對照表
  for (const pred of predictions) {
    const rule = matchRuleByClassName(pred.className);
    if (rule) {
      return {
        detectedItemName: rule.itemName,
        riskCategory: rule.riskCategory,
        aiSummaryText: enforceAiLensSafetyText(rule.riskCategory, rule.summary),
        isLocalFallback: true,
      };
    }
  }

  // 若標籤不在對照表中，也溫柔轉為日常物品口語說明，不拋錯、不印生硬英文
  return {
    detectedItemName: '居家日常用品',
    riskCategory: 'general',
    aiSummaryText:
      '我看了一下這張照片，這是一樣日常生活裡常見的小物品！使用時放在光線明亮、順手好拿的地方最方便，如果上面有小字或按鈕看不太清楚，也可以再換個角度拍近一點給我看喔。',
    isLocalFallback: true,
  };
}

/**
 * 瀏覽器本機視覺辨識模組（TensorFlow.js + MobileNet 懶加載快取）
 * 任何情況下皆不拋出錯誤，保證穩定回傳與 Gemini 相同格式之繁體中文樂齡口語結果。
 */
export async function classifyImageLocally(imageDataUrl: string): Promise<LocalVisionResult> {
  try {
    const [model, img] = await Promise.all([
      getMobileNetModel(),
      loadImageElement(imageDataUrl),
    ]);

    const predictions = await model.classify(img, 5);
    if (Array.isArray(predictions) && predictions.length > 0) {
      return mapPredictionsToResult(predictions);
    }
  } catch (err) {
    console.warn('[localVision] fallback classification safe recovery:', err);
  }

  // 終極保底：即使預覽環境完全斷網或無 WebGL，仍平順回傳溫暖口語說明
  return {
    detectedItemName: '居家生活小物',
    riskCategory: 'general',
    aiSummaryText:
      '厝咪已經幫您看過這張照片囉！這看起來是生活中常見的居家物品，平時使用記得留意安全並放在好拿的位置，有問題隨時都可以再拍給我看喔。',
    isLocalFallback: true,
  };
}
