// Her fleet's target (Fighting 17): the one line that teaches T, said once in a game the first time her ships fight
// beside her, and the helm's keys line with her fleet out (the gun's own line, ../../sea/acts/gun.lines.ts, with
// "T target" in it and "mouse aims" left out: the crosshair shows it; one line at 1024 × 700). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('target', {
  en: { 'target.teach': 'Press T over a ship: your fleet fires on it', 'target.keys': 'W sail · A/D steer · S leave · click fires · T target · Esc frees mouse' },
  zh: { 'target.teach': '把准星移到一艘船上按 T：你的船队会集中炮击它', 'target.keys': 'W 航行 · A/D 转舵 · S 离开 · 点击开炮 · T 选定目标 · Esc 释放鼠标' },
  es: { 'target.teach': 'Pulsa T sobre un barco: tu flota dispara contra él', 'target.keys': 'W navegar · A/D girar · S salir · clic: disparar · T: objetivo · Esc: soltar' },
  fr: { 'target.teach': 'Appuie sur T sur un navire : ta flotte tire dessus', 'target.keys': 'W naviguer · A/D barrer · S quitter · clic : tirer · T : cible · Échap : libérer' },
  pt: { 'target.teach': 'Aperte T sobre um navio: sua frota atira nele', 'target.keys': 'W navegar · A/D virar · S sair · clique: disparar · T: alvo · Esc: soltar' },
  ja: { 'target.teach': '船に照準を合わせてTを押すと、艦隊がその船を撃つ', 'target.keys': 'W 航行 · A/D 舵 · S 舵を離れる · クリック：撃つ · T：標的 · Escでマウス解放' },
  ko: { 'target.teach': '배에 조준하고 T를 누르면 함대가 그 배를 공격합니다', 'target.keys': 'W 항해 · A/D 조타 · S 나가기 · 클릭: 발사 · T: 표적 · Esc: 마우스 해제' },
  de: { 'target.teach': 'Drück T über einem Schiff: deine Flotte feuert darauf', 'target.keys': 'W segeln · A/D steuern · S verlassen · Klick: feuern · T: Ziel · Esc: Maus frei' },
  tr: { 'target.teach': 'Bir geminin üzerinde T’ye bas: filon ona ateş eder', 'target.keys': 'W yelken · A/D dümen · S ayrıl · tıkla: ateş · T: hedef · Esc fareyi bırakır' },
});
