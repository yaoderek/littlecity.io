// Apples' lines: her asking, said in her hail, and her thanks when the load is landed. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('apples', {
  en: { 'apples.asks': 'We have no orchard here. Could you bring us a load of apples?', 'apples.thanks': 'Apples! There will be pies in {town} tonight.' },
  zh: { 'apples.asks': '我们这里没有果园。能给我们运一船苹果来吗？', 'apples.thanks': '苹果！今晚{town}有馅饼吃了。' },
  es: { 'apples.asks': 'Aquí no tenemos huerto. ¿Podrías traernos una carga de manzanas?', 'apples.thanks': '¡Manzanas! Esta noche habrá tartas en {town}.' },
  fr: { 'apples.asks': 'Nous n’avons pas de verger ici. Pourriez-vous nous apporter une cargaison de pommes ?', 'apples.thanks': 'Des pommes ! Il y aura des tartes à {town} ce soir.' },
  pt: { 'apples.asks': 'Não temos pomar aqui. Podia trazer-nos uma carga de maçãs?', 'apples.thanks': 'Maçãs! Esta noite haverá tortas em {town}.' },
  ja: { 'apples.asks': 'ここには果樹園がないんです。リンゴをひと積み運んでもらえませんか？', 'apples.thanks': 'リンゴだ！今夜の{town}はパイですよ。' },
  ko: { 'apples.asks': '여기엔 과수원이 없어요. 사과 한 짐 실어다 줄 수 있나요?', 'apples.thanks': '사과다! 오늘 밤 {town}에는 파이가 있겠네요.' },
  de: { 'apples.asks': 'Wir haben hier keinen Obstgarten. Könnt ihr uns eine Ladung Äpfel bringen?', 'apples.thanks': 'Äpfel! Heute Abend gibt es in {town} Kuchen.' },
  tr: { 'apples.asks': 'Burada meyve bahçemiz yok. Bize bir yük elma getirebilir misin?', 'apples.thanks': 'Elmalar! Bu akşam {town} kasabasında turta var.' },
});
