// The ruins' words (Home 35), in all nine languages: what each was, what it lacks, what mending it gave.
import { defineLines } from '@/i18n/content';

export default defineLines('ruins', {
  en: { 'ruins.observatory': 'The Observatory', 'ruins.old': '{name}, in ruins', 'ruins.dark': 'Bring a light near to mend it', 'ruins.blocks': 'Mending it takes {n} Blocks', 'ruins.mend': 'Mend it: {n} Blocks', 'ruins.observatory-gift': '+{gold} gold, and the map opens a long way round' },
  zh: { 'ruins.observatory': '天文台', 'ruins.old': '{name}（废墟）', 'ruins.dark': '把光带到附近才能修复', 'ruins.blocks': '修复需要 {n} 个方块', 'ruins.mend': '修复：{n} 个方块', 'ruins.observatory-gift': '+{gold} 金币，周围一大片地图也看得见了' },
  es: { 'ruins.observatory': 'El Observatorio', 'ruins.old': '{name}, en ruinas', 'ruins.dark': 'Acerca una luz para repararlo', 'ruins.blocks': 'Repararlo cuesta {n} bloques', 'ruins.mend': 'Repararlo: {n} bloques', 'ruins.observatory-gift': '+{gold} de oro, y el mapa se abre a lo lejos' },
  fr: { 'ruins.observatory': "L'Observatoire", 'ruins.old': '{name}, en ruine', 'ruins.dark': 'Approchez une lumière pour réparer', 'ruins.blocks': 'Il faut {n} blocs pour réparer', 'ruins.mend': 'Réparer : {n} blocs', 'ruins.observatory-gift': "+{gold} or, et la carte s'ouvre loin à la ronde" },
  pt: { 'ruins.observatory': 'O Observatório', 'ruins.old': '{name}, em ruínas', 'ruins.dark': 'Traga uma luz para perto para consertar', 'ruins.blocks': 'Consertar custa {n} blocos', 'ruins.mend': 'Consertar: {n} blocos', 'ruins.observatory-gift': '+{gold} de ouro, e o mapa se abre ao redor' },
  ja: { 'ruins.observatory': '天文台', 'ruins.old': '{name}の廃墟', 'ruins.dark': '近くに明かりがあれば直せる', 'ruins.blocks': '直すにはブロックが{n}個いる', 'ruins.mend': '直す：ブロック{n}個', 'ruins.observatory-gift': '+{gold}ゴールド。まわりの地図が大きく開けた' },
  ko: { 'ruins.observatory': '천문대', 'ruins.old': '폐허가 된 {name}', 'ruins.dark': '가까이에 불빛이 있어야 고칠 수 있어요', 'ruins.blocks': '고치려면 블록 {n}개가 필요해요', 'ruins.mend': '고치기: 블록 {n}개', 'ruins.observatory-gift': '+금화 {gold}, 주변 지도가 넓게 열렸어요' },
  de: { 'ruins.observatory': 'Die Sternwarte', 'ruins.old': '{name}, verfallen', 'ruins.dark': 'Bring ein Licht in die Nähe', 'ruins.blocks': 'Das Reparieren kostet {n} Blöcke', 'ruins.mend': 'Reparieren: {n} Blöcke', 'ruins.observatory-gift': '+{gold} Gold, und die Karte öffnet sich weit umher' },
  tr: { 'ruins.observatory': 'Gözlemevi', 'ruins.old': '{name}, yıkık', 'ruins.dark': 'Onarmak için yakına bir ışık getir', 'ruins.blocks': 'Onarmak {n} blok ister', 'ruins.mend': 'Onar: {n} blok', 'ruins.observatory-gift': '+{gold} altın, harita da çevrede genişçe açıldı' },
});
