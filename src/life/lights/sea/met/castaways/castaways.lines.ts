// The castaways' lines: the act's word over the raft, and the sea's paper pill as they come ashore at the home
// pier. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('castaways', {
  en: { 'castaways.take': 'Take them aboard', 'castaways.ashore': { one: 'Castaways ashore: {n} new settler', other: 'Castaways ashore: {n} new settlers' } },
  zh: { 'castaways.take': '救他们上船', 'castaways.ashore': { other: '落难者上岸：{n}位新居民' } },
  es: { 'castaways.take': 'Subirlos a bordo', 'castaways.ashore': { one: 'Náufragos en tierra: {n} nuevo colono', other: 'Náufragos en tierra: {n} nuevos colonos' } },
  fr: { 'castaways.take': 'Les prendre à bord', 'castaways.ashore': { one: 'Naufragés à terre : {n} nouveau colon', other: 'Naufragés à terre : {n} nouveaux colons' } },
  pt: { 'castaways.take': 'Trazê-los a bordo', 'castaways.ashore': { one: 'Náufragos em terra: {n} novo colono', other: 'Náufragos em terra: {n} novos colonos' } },
  ja: { 'castaways.take': '船に引き上げる', 'castaways.ashore': { other: '遭難者が上陸：新しい住人{n}人' } },
  ko: { 'castaways.take': '배에 태우기', 'castaways.ashore': { other: '조난자 상륙: 새 정착민 {n}명' } },
  de: { 'castaways.take': 'An Bord nehmen', 'castaways.ashore': { one: 'Schiffbrüchige an Land: {n} neuer Siedler', other: 'Schiffbrüchige an Land: {n} neue Siedler' } },
  tr: { 'castaways.take': 'Gemiye al', 'castaways.ashore': { other: 'Kazazedeler karada: {n} yeni yerleşimci' } },
});
