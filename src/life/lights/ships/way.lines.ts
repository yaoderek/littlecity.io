// A ship's card's line when her route is built across from shore to shore (Sea 19c): no way round by open water
// anywhere on the sea, so she lies at her berth. Said by ./start.ts (`Ships.way`), shown by src/ui/lights/shipyard.ts.
import { defineLines } from '@/i18n/content';

export default defineLines('way', {
  en: { 'way.walled': 'Something you built is in her way. Clear it and she can sail.' },
  zh: { 'way.walled': '你建的东西挡住了她。清掉它，她就能出海。' },
  es: { 'way.walled': 'Algo que construiste le tapa el paso. Quítalo y podrá zarpar.' },
  fr: { 'way.walled': 'Une de tes constructions lui barre la route. Enlève-la et il pourra partir.' },
  pt: { 'way.walled': 'Algo que você construiu está no caminho. Tire e ele poderá sair.' },
  ja: { 'way.walled': '建てたものが船の道をふさいでいる。どければ出航できるよ。' },
  ko: { 'way.walled': '지은 것이 배를 막고 있어요. 치우면 나갈 수 있어요.' },
  de: { 'way.walled': 'Etwas, das du gebaut hast, ist im Weg. Räum es weg, dann kann es auslaufen.' },
  tr: { 'way.walled': 'Yaptığın bir şey yolunu kapatıyor. Kaldırırsan açılabilir.' },
});
