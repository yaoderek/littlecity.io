// (Neighbours 04) A survivor town's change of stance, told once in a line: warmer, cooler, a friend, wary. Nine
// languages. A town's name is a proper name, never translated.
import { defineLines } from '@/i18n/content';

export default defineLines('trade', {
  en: { 'trade.friend': '{town} is your friend now', 'trade.warmer': '{town} likes you better now', 'trade.cooler': '{town} likes you a bit less', 'trade.wary': '{town} doesn’t trust you now' },
  zh: { 'trade.friend': '{town}现在是你的朋友了', 'trade.warmer': '{town}更喜欢你了', 'trade.cooler': '{town}没那么喜欢你了', 'trade.wary': '{town}不信任你了' },
  es: { 'trade.friend': '{town} ya es tu amiga', 'trade.warmer': 'A {town} le caes mejor', 'trade.cooler': 'A {town} le caes un poco peor', 'trade.wary': '{town} ya no se fía de ti' },
  fr: { 'trade.friend': '{town} est ton amie maintenant', 'trade.warmer': '{town} t’aime mieux qu’avant', 'trade.cooler': '{town} t’aime un peu moins', 'trade.wary': '{town} ne te fait plus confiance' },
  pt: { 'trade.friend': '{town} agora é sua amiga', 'trade.warmer': '{town} gosta mais de você agora', 'trade.cooler': '{town} gosta um pouco menos de você', 'trade.wary': '{town} não confia mais em você' },
  ja: { 'trade.friend': '{town}と友だちになった', 'trade.warmer': '{town}に前より好かれた', 'trade.cooler': '{town}に少しきらわれた', 'trade.wary': '{town}に信用されなくなった' },
  ko: { 'trade.friend': '{town}이(가) 이제 친구예요', 'trade.warmer': '{town}이(가) 당신을 더 좋아해요', 'trade.cooler': '{town}이(가) 당신을 조금 덜 좋아해요', 'trade.wary': '{town}이(가) 이제 당신을 믿지 않아요' },
  de: { 'trade.friend': '{town} ist jetzt dein Freund', 'trade.warmer': '{town} mag dich jetzt lieber', 'trade.cooler': '{town} mag dich etwas weniger', 'trade.wary': '{town} traut dir nicht mehr' },
  tr: { 'trade.friend': '{town} artık dostun', 'trade.warmer': '{town} seni artık daha çok seviyor', 'trade.cooler': '{town} seni biraz daha az seviyor', 'trade.wary': '{town} artık sana güvenmiyor' },
});
