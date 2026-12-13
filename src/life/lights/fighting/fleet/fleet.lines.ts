// Fleet command's lines (Fighting, order 06a): the pills and the hover words 06b draws. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('fleet', {
  en: { 'fleet.all': 'All ships', 'fleet.sail': 'Sail here', 'fleet.fire': 'Fire at her', 'fleet.land': 'Land here', 'fleet.ships': { one: '{n} ship', other: '{n} ships' } },
  zh: { 'fleet.all': '所有船只', 'fleet.sail': '驶往这里', 'fleet.fire': '向她开火', 'fleet.land': '在此登陆', 'fleet.ships': { other: '{n}艘船' } },
  es: { 'fleet.all': 'Todos los barcos', 'fleet.sail': 'Navegar aquí', 'fleet.fire': 'Fuego contra ella', 'fleet.land': 'Desembarcar aquí', 'fleet.ships': { one: '{n} barco', other: '{n} barcos' } },
  fr: { 'fleet.all': 'Tous les navires', 'fleet.sail': 'Naviguer ici', 'fleet.fire': 'Feu sur lui', 'fleet.land': 'Débarquer ici', 'fleet.ships': { one: '{n} navire', other: '{n} navires' } },
  pt: { 'fleet.all': 'Todos os navios', 'fleet.sail': 'Navegar até aqui', 'fleet.fire': 'Fogo contra ele', 'fleet.land': 'Desembarcar aqui', 'fleet.ships': { one: '{n} navio', other: '{n} navios' } },
  ja: { 'fleet.all': '全艦', 'fleet.sail': 'ここへ航行', 'fleet.fire': 'あの船を撃て', 'fleet.land': 'ここに上陸', 'fleet.ships': { other: '{n}隻' } },
  ko: { 'fleet.all': '모든 배', 'fleet.sail': '여기로 항해', 'fleet.fire': '저 배를 쏴라', 'fleet.land': '여기에 상륙', 'fleet.ships': { other: '배 {n}척' } },
  de: { 'fleet.all': 'Alle Schiffe', 'fleet.sail': 'Hierher segeln', 'fleet.fire': 'Feuer auf sie', 'fleet.land': 'Hier landen', 'fleet.ships': { one: '{n} Schiff', other: '{n} Schiffe' } },
  tr: { 'fleet.all': 'Tüm gemiler', 'fleet.sail': 'Buraya yelken aç', 'fleet.fire': 'Ona ateş et', 'fleet.land': 'Buraya çıkarma yap', 'fleet.ships': { other: '{n} gemi' } },
});
