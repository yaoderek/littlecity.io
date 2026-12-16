// The helm's Missions (./helm-missions.show.ts), in all nine languages: its title (the Missions card's own word) and
// what its tuck button says to a screen reader, put away and brought back.
import { defineLines } from '@/i18n/content';

export default defineLines('helm-missions', {
  en: { 'helm-missions.title': 'Missions', 'helm-missions.tuck': 'Put the missions away', 'helm-missions.open': 'Show the missions' },
  zh: { 'helm-missions.title': '任务', 'helm-missions.tuck': '收起任务', 'helm-missions.open': '显示任务' },
  es: { 'helm-missions.title': 'Misiones', 'helm-missions.tuck': 'Guardar las misiones', 'helm-missions.open': 'Mostrar las misiones' },
  fr: { 'helm-missions.title': 'Missions', 'helm-missions.tuck': 'Ranger les missions', 'helm-missions.open': 'Afficher les missions' },
  pt: { 'helm-missions.title': 'Missões', 'helm-missions.tuck': 'Guardar as missões', 'helm-missions.open': 'Mostrar as missões' },
  ja: { 'helm-missions.title': 'ミッション', 'helm-missions.tuck': 'ミッションをしまう', 'helm-missions.open': 'ミッションを表示' },
  ko: { 'helm-missions.title': '임무', 'helm-missions.tuck': '임무 접기', 'helm-missions.open': '임무 보기' },
  de: { 'helm-missions.title': 'Aufträge', 'helm-missions.tuck': 'Aufträge wegräumen', 'helm-missions.open': 'Aufträge zeigen' },
  tr: { 'helm-missions.title': 'Görevler', 'helm-missions.tuck': 'Görevleri kaldır', 'helm-missions.open': 'Görevleri göster' },
});
