// The films' one word (Slice 06), in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('films', {
  en: { 'films.skip': 'Any key to skip', 'films.skip-tap': 'Tap to skip', 'films.almanac': 'Seen at sea' },
  zh: { 'films.skip': '按任意键跳过', 'films.skip-tap': '点按跳过', 'films.almanac': '海上所见' },
  es: { 'films.skip': 'Cualquier tecla para saltar', 'films.skip-tap': 'Toca para saltar', 'films.almanac': 'Visto en el mar' },
  fr: { 'films.skip': 'Une touche pour passer', 'films.skip-tap': 'Touchez pour passer', 'films.almanac': 'Vu en mer' },
  pt: { 'films.skip': 'Qualquer tecla para pular', 'films.skip-tap': 'Toque para pular', 'films.almanac': 'Visto no mar' },
  ja: { 'films.skip': 'どれかのキーでスキップ', 'films.skip-tap': 'タップでスキップ', 'films.almanac': '海で見たもの' },
  ko: { 'films.skip': '아무 키나 눌러 건너뛰기', 'films.skip-tap': '탭하여 건너뛰기', 'films.almanac': '바다에서 본 것' },
  de: { 'films.skip': 'Beliebige Taste: überspringen', 'films.skip-tap': 'Tippen: überspringen', 'films.almanac': 'Auf See gesehen' },
  tr: { 'films.skip': 'Geçmek için bir tuşa bas', 'films.skip-tap': 'Geçmek için dokun', 'films.almanac': 'Denizde görülenler' },
});
