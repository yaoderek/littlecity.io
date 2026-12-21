// The mortar's lines at the helm (Sea 29), in all nine languages. (Fighting 23: C switches her weapon, guns or the
// mortar, and a click fires the one chosen; the right click and R are gone.)
import { defineLines } from '@/i18n/content';

export default defineLines('mortar', {
  en: { 'mortar.chosen': 'Mortar', 'mortar.guns': 'Guns', 'mortar.keys': 'C: guns or mortar', 'mortar.ready': 'Mortar · click', 'mortar.loading': 'The mortar is loading', 'mortar.near': 'Too close for the mortar' },
  zh: { 'mortar.chosen': '臼炮', 'mortar.guns': '火炮', 'mortar.keys': 'C：火炮或臼炮', 'mortar.ready': '臼炮 · 点击', 'mortar.loading': '臼炮正在装填', 'mortar.near': '太近了，臼炮打不了' },
  es: { 'mortar.chosen': 'Mortero', 'mortar.guns': 'Cañones', 'mortar.keys': 'C: cañones o mortero', 'mortar.ready': 'Mortero · clic', 'mortar.loading': 'El mortero se está cargando', 'mortar.near': 'Demasiado cerca para el mortero' },
  fr: { 'mortar.chosen': 'Mortier', 'mortar.guns': 'Canons', 'mortar.keys': 'C : canons ou mortier', 'mortar.ready': 'Mortier · clic', 'mortar.loading': 'Le mortier se recharge', 'mortar.near': 'Trop près pour le mortier' },
  pt: { 'mortar.chosen': 'Morteiro', 'mortar.guns': 'Canhões', 'mortar.keys': 'C: canhões ou morteiro', 'mortar.ready': 'Morteiro · clique', 'mortar.loading': 'O morteiro está carregando', 'mortar.near': 'Perto demais para o morteiro' },
  ja: { 'mortar.chosen': '臼砲', 'mortar.guns': '大砲', 'mortar.keys': 'C：大砲か臼砲', 'mortar.ready': '臼砲・クリック', 'mortar.loading': '臼砲を装填中', 'mortar.near': '近すぎて臼砲は撃てない' },
  ko: { 'mortar.chosen': '박격포', 'mortar.guns': '대포', 'mortar.keys': 'C: 대포나 박격포', 'mortar.ready': '박격포 · 클릭', 'mortar.loading': '박격포 장전 중', 'mortar.near': '너무 가까워 박격포를 쏠 수 없어요' },
  de: { 'mortar.chosen': 'Mörser', 'mortar.guns': 'Kanonen', 'mortar.keys': 'C: Kanonen oder Mörser', 'mortar.ready': 'Mörser · Klick', 'mortar.loading': 'Der Mörser wird geladen', 'mortar.near': 'Zu nah für den Mörser' },
  tr: { 'mortar.chosen': 'Havan', 'mortar.guns': 'Toplar', 'mortar.keys': 'C: toplar ya da havan', 'mortar.ready': 'Havan · tık', 'mortar.loading': 'Havan dolduruluyor', 'mortar.near': 'Havan için fazla yakın' },
});
