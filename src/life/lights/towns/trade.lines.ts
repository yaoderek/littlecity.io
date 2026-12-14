// (Neighbours 04) A survivor town's change of stance, told once in a line: warmer, cooler, a friend, wary. Nine
// languages. A town's name is a proper name, never translated.
import { defineLines } from '@/i18n/content';

export default defineLines('trade', {
  en: { 'trade.friend': '{town} calls you friend', 'trade.warmer': '{town} trusts you more', 'trade.cooler': '{town} is cooler toward you', 'trade.wary': '{town} is wary of you' },
  zh: { 'trade.friend': '{town}视你为朋友', 'trade.warmer': '{town}更信任你了', 'trade.cooler': '{town}对你冷淡了些', 'trade.wary': '{town}对你有了戒心' },
  es: { 'trade.friend': '{town} te llama amigo', 'trade.warmer': '{town} confía más en ti', 'trade.cooler': '{town} se ha enfriado contigo', 'trade.wary': '{town} desconfía de ti' },
  fr: { 'trade.friend': '{town} te dit ami', 'trade.warmer': '{town} te fait davantage confiance', 'trade.cooler': '{town} se montre plus froide envers toi', 'trade.wary': '{town} se méfie de toi' },
  pt: { 'trade.friend': '{town} chama você de amigo', 'trade.warmer': '{town} confia mais em você', 'trade.cooler': '{town} está mais fria com você', 'trade.wary': '{town} desconfia de você' },
  ja: { 'trade.friend': '{town}があなたを友と呼んだ', 'trade.warmer': '{town}があなたをもっと信頼した', 'trade.cooler': '{town}があなたに冷たくなった', 'trade.wary': '{town}があなたを警戒している' },
  ko: { 'trade.friend': '{town}이(가) 당신을 친구라 불러요', 'trade.warmer': '{town}이(가) 당신을 더 믿어요', 'trade.cooler': '{town}이(가) 당신에게 차가워졌어요', 'trade.wary': '{town}이(가) 당신을 경계해요' },
  de: { 'trade.friend': '{town} nennt dich Freund', 'trade.warmer': '{town} vertraut dir mehr', 'trade.cooler': '{town} ist dir gegenüber kühler', 'trade.wary': '{town} ist dir gegenüber misstrauisch' },
  tr: { 'trade.friend': '{town} sana dost diyor', 'trade.warmer': '{town} sana daha çok güveniyor', 'trade.cooler': '{town} sana karşı soğudu', 'trade.wary': '{town} sana karşı temkinli' },
});
