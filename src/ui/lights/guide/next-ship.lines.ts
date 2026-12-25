// The next goal's words (Home 33, ./next-ship.ts), in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('next-ship', {
  en: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'ready to build',
    'next-ship.to-unlock': '{missing} to unlock',
    'next-ship.ready-unlock': 'ready to unlock',
  },
  zh: {
    'next-ship.goal': '{ship}：{missing}',
    'next-ship.and': '，',
    'next-ship.ready': '可以建造了',
    'next-ship.to-unlock': '解锁{missing}',
    'next-ship.ready-unlock': '可以解锁了',
  },
  es: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'lista para construir',
    'next-ship.to-unlock': '{missing} para desbloquearlo',
    'next-ship.ready-unlock': 'listo para desbloquear',
  },
  fr: {
    'next-ship.goal': '{ship} : {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'prêt à construire',
    'next-ship.to-unlock': '{missing} pour le débloquer',
    'next-ship.ready-unlock': 'prêt à débloquer',
  },
  pt: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'pode construir',
    'next-ship.to-unlock': '{missing} para desbloquear',
    'next-ship.ready-unlock': 'pronto para desbloquear',
  },
  ja: {
    'next-ship.goal': '{ship}：{missing}',
    'next-ship.and': '、',
    'next-ship.ready': '建造できる',
    'next-ship.to-unlock': '解放まで{missing}',
    'next-ship.ready-unlock': '解放できる',
  },
  ko: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': '지을 수 있음',
    'next-ship.to-unlock': '해금까지 {missing}',
    'next-ship.ready-unlock': '해금할 수 있음',
  },
  de: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'kann gebaut werden',
    'next-ship.to-unlock': '{missing} zum Freischalten',
    'next-ship.ready-unlock': 'kann freigeschaltet werden',
  },
  tr: {
    'next-ship.goal': '{ship}: {missing}',
    'next-ship.and': ', ',
    'next-ship.ready': 'yapılabilir',
    'next-ship.to-unlock': 'kilidi için {missing}',
    'next-ship.ready-unlock': 'kilidi açılabilir',
  },
});
