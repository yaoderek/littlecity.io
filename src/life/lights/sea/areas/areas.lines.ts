// A new area's words (Sea 49): said as she discovers it, the count at the map's corner, and once to an older save.
import { defineLines } from '@/i18n/content';

export default defineLines('areas', {
  en: {
    'areas.new': 'New area discovered',
    'areas.gold': '+{n} gold',
    'areas.earns': 'Your town earns more: {a} → {b} a minute',
    'areas.count': '{n} of {of} areas',
    'areas.before': { one: '{n} area you had already sailed: +{gold} gold', other: '{n} areas you had already sailed: +{gold} gold' },
  },
  zh: {
    'areas.new': '发现新海域',
    'areas.gold': '+{n} 金币',
    'areas.earns': '你的城镇收入提高：每分钟 {a} → {b}',
    'areas.count': '海域 {n}/{of}',
    'areas.before': { one: '你已经去过 {n} 片海域：+{gold} 金币', other: '你已经去过 {n} 片海域：+{gold} 金币' },
  },
  es: {
    'areas.new': 'Nueva zona descubierta',
    'areas.gold': '+{n} de oro',
    'areas.earns': 'Tu ciudad gana más: {a} → {b} por minuto',
    'areas.count': '{n} de {of} zonas',
    'areas.before': { one: '{n} zona que ya habías navegado: +{gold} de oro', many: '{n} zonas que ya habías navegado: +{gold} de oro', other: '{n} zonas que ya habías navegado: +{gold} de oro' },
  },
  fr: {
    'areas.new': 'Nouvelle région découverte',
    'areas.gold': '+{n} or',
    'areas.earns': 'Votre ville gagne plus : {a} → {b} par minute',
    'areas.count': '{n} régions sur {of}',
    'areas.before': { one: '{n} région déjà parcourue : +{gold} or', many: '{n} régions déjà parcourues : +{gold} or', other: '{n} régions déjà parcourues : +{gold} or' },
  },
  pt: {
    'areas.new': 'Nova área descoberta',
    'areas.gold': '+{n} de ouro',
    'areas.earns': 'Sua cidade ganha mais: {a} → {b} por minuto',
    'areas.count': '{n} de {of} áreas',
    'areas.before': { one: '{n} área que você já tinha navegado: +{gold} de ouro', many: '{n} áreas que você já tinha navegado: +{gold} de ouro', other: '{n} áreas que você já tinha navegado: +{gold} de ouro' },
  },
  ja: {
    'areas.new': '新しい海域を発見',
    'areas.gold': '+{n} ゴールド',
    'areas.earns': '町の収入アップ：毎分 {a} → {b}',
    'areas.count': '海域 {n}/{of}',
    'areas.before': { one: 'すでに訪れた海域 {n}か所：+{gold} ゴールド', other: 'すでに訪れた海域 {n}か所：+{gold} ゴールド' },
  },
  ko: {
    'areas.new': '새로운 해역 발견',
    'areas.gold': '+{n} 골드',
    'areas.earns': '마을 수입 증가: 분당 {a} → {b}',
    'areas.count': '해역 {n}/{of}',
    'areas.before': { one: '이미 다녀온 해역 {n}곳: +{gold} 골드', other: '이미 다녀온 해역 {n}곳: +{gold} 골드' },
  },
  de: {
    'areas.new': 'Neues Gebiet entdeckt',
    'areas.gold': '+{n} Gold',
    'areas.earns': 'Deine Stadt verdient mehr: {a} → {b} pro Minute',
    'areas.count': '{n} von {of} Gebieten',
    'areas.before': { one: '{n} Gebiet, das du schon befahren hast: +{gold} Gold', other: '{n} Gebiete, die du schon befahren hast: +{gold} Gold' },
  },
  tr: {
    'areas.new': 'Yeni bölge keşfedildi',
    'areas.gold': '+{n} altın',
    'areas.earns': 'Kasaban daha çok kazanıyor: dakikada {a} → {b}',
    'areas.count': '{of} bölgeden {n} tanesi',
    'areas.before': { one: 'Daha önce gezdiğin {n} bölge: +{gold} altın', other: 'Daha önce gezdiğin {n} bölge: +{gold} altın' },
  },
});
