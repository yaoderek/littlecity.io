// The hulk's lines (Fighting, orders 02a, 02c): her name over her, the word as she sinks (her timber floats), and
// the word as her timber is taken aboard (its Blocks). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('hulk', {
  en: { 'hulk.name': 'A burnt longship, adrift', 'hulk.sunk': 'Sunk! Sail over the wood to pick it up.', 'hulk.aboard': { one: 'Wood aboard: {n} Block', other: 'Wood aboard: {n} Blocks' } },
  zh: { 'hulk.name': '一艘烧毁的长船，正在漂流', 'hulk.sunk': '击沉了！开过去把木头捞上来。', 'hulk.aboard': { other: '木头上船了：{n} 个方块' } },
  es: { 'hulk.name': 'Un barco vikingo quemado, a la deriva', 'hulk.sunk': '¡Hundido! Pasa por encima de la madera para recogerla.', 'hulk.aboard': { one: 'Madera a bordo: {n} Bloque', other: 'Madera a bordo: {n} Bloques' } },
  fr: { 'hulk.name': 'Un drakkar brûlé, à la dérive', 'hulk.sunk': 'Coulé ! Passe sur le bois pour le ramasser.', 'hulk.aboard': { one: 'Bois à bord : {n} Bloc', other: 'Bois à bord : {n} Blocs' } },
  pt: { 'hulk.name': 'Um barco viking queimado, à deriva', 'hulk.sunk': 'Afundou! Passe por cima da madeira para apanhá-la.', 'hulk.aboard': { one: 'Madeira a bordo: {n} Bloco', other: 'Madeira a bordo: {n} Blocos' } },
  ja: { 'hulk.name': '焼けた海賊船、漂流中', 'hulk.sunk': '沈めた！浮いた木材の上を通って拾おう。', 'hulk.aboard': { other: '木材を積んだ：ブロック{n}個' } },
  ko: { 'hulk.name': '불탄 롱십, 표류 중', 'hulk.sunk': '가라앉혔어요! 나무 위로 지나가며 주우세요.', 'hulk.aboard': { other: '나무를 실었어요: 블록 {n}개' } },
  de: { 'hulk.name': 'Ein verbranntes Drachenboot, treibend', 'hulk.sunk': 'Versenkt! Fahr über das Holz, um es einzusammeln.', 'hulk.aboard': { one: 'Holz an Bord: {n} Block', other: 'Holz an Bord: {n} Blöcke' } },
  tr: { 'hulk.name': 'Yanmış bir uzun gemi, sürükleniyor', 'hulk.sunk': 'Battı! Keresteyi toplamak için üstünden geç.', 'hulk.aboard': { other: 'Kereste gemide: {n} Blok' } },
});
