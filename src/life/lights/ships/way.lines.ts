// A ship's card's line when her route is built across from shore to shore (Sea 19c): no way round by open water
// anywhere on the sea, so she lies at her berth. Said by ./start.ts (`Ships.way`), shown by src/ui/lights/shipyard.ts.
import { defineLines } from '@/i18n/content';

export default defineLines('way', {
  en: { 'way.walled': 'Something you built blocks her way. She waits at her berth.' },
  zh: { 'way.walled': '你建的东西挡住了她的航路。她在泊位上等着。' },
  es: { 'way.walled': 'Algo que construiste le cierra el paso. Espera en el atracadero.' },
  fr: { 'way.walled': 'Une de vos constructions lui barre la route. Elle attend à son poste d’amarrage.' },
  pt: { 'way.walled': 'Algo que você construiu bloqueia o caminho dela. Ela espera no atracadouro.' },
  ja: { 'way.walled': 'あなたが建てたものが航路をふさいでいます。船は停泊地で待っています。' },
  ko: { 'way.walled': '당신이 지은 것이 배의 항로를 막고 있어요. 배는 정박지에서 기다립니다.' },
  de: { 'way.walled': 'Etwas, das du gebaut hast, versperrt ihr den Weg. Sie wartet an ihrem Liegeplatz.' },
  tr: { 'way.walled': 'Yaptığın bir şey yolunu kapatıyor. Yanaşma yerinde bekliyor.' },
});
