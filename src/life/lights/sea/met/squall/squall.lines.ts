// The squall's lines, on the sea's paper pill: as it comes, and as the spar it left is picked up: in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('squall', {
  en: { 'squall.coming': 'A squall ahead: steer round it', 'squall.spar': { one: 'A spar from the squall: {n} block', other: 'A spar from the squall: {n} blocks' } },
  zh: { 'squall.coming': '前方有暴风：绕开它', 'squall.spar': { other: '暴风雨冲来的桅木：{n}个方块' } },
  es: { 'squall.coming': 'Un chubasco al frente: rodéalo', 'squall.spar': { one: 'Un palo del chubasco: {n} bloque', other: 'Un palo del chubasco: {n} bloques' } },
  fr: { 'squall.coming': 'Un grain droit devant : contourne-le', 'squall.spar': { one: 'Un espar du grain : {n} bloc', other: 'Un espar du grain : {n} blocs' } },
  pt: { 'squall.coming': 'Uma borrasca à frente: contorne-a', 'squall.spar': { one: 'Um mastro da borrasca: {n} bloco', other: 'Um mastro da borrasca: {n} blocos' } },
  ja: { 'squall.coming': '前方にスコール：よけて進んで', 'squall.spar': { other: 'スコールの残した帆桁：ブロック{n}個' } },
  ko: { 'squall.coming': '앞에 돌풍이 있어요: 돌아가세요', 'squall.spar': { other: '돌풍이 남긴 돛대 조각: 블록 {n}개' } },
  de: { 'squall.coming': 'Eine Bö voraus: umfahre sie', 'squall.spar': { one: 'Eine Spiere aus der Bö: {n} Block', other: 'Eine Spiere aus der Bö: {n} Blöcke' } },
  tr: { 'squall.coming': 'İleride sağanak var: etrafından dolaş', 'squall.spar': { other: 'Sağanaktan kalan direk: {n} blok' } },
});
