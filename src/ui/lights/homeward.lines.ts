// (Home 32.5) "Send home", on a ship's card and row, and what leaving the helm does. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('homeward', {
  en: { 'homeward.send': 'Send home', 'homeward.all': 'Send all home', 'homeward.stay': 'Stop here', 'homeward.going': 'Sailing home', 'homeward.fight': 'Not in the middle of a fight', 'homeward.rule': 'Leave the helm and a ship stays where she is. Sent home, she sails back and moors by herself.' },
  zh: { 'homeward.send': '派回家', 'homeward.all': '全部派回家', 'homeward.stay': '停在这里', 'homeward.going': '正在返航', 'homeward.fight': '战斗中不能返航', 'homeward.rule': '离开舵轮后，船会停在原地。派回家的船会自己驶回并系泊。' },
  es: { 'homeward.send': 'Enviar a casa', 'homeward.all': 'Enviar todos a casa', 'homeward.stay': 'Parar aquí', 'homeward.going': 'Volviendo a casa', 'homeward.fight': 'No en plena batalla', 'homeward.rule': 'Si dejas el timón, el barco se queda donde está. Enviado a casa, vuelve y amarra solo.' },
  fr: { 'homeward.send': 'Renvoyer au port', 'homeward.all': 'Tous au port', 'homeward.stay': 'Arrêter ici', 'homeward.going': 'Rentre au port', 'homeward.fight': 'Pas en plein combat', 'homeward.rule': 'Si tu quittes la barre, le navire reste où il est. Renvoyé au port, il rentre et s’amarre tout seul.' },
  pt: { 'homeward.send': 'Mandar para casa', 'homeward.all': 'Mandar todos para casa', 'homeward.stay': 'Parar aqui', 'homeward.going': 'Voltando para casa', 'homeward.fight': 'Não no meio da batalha', 'homeward.rule': 'Ao deixar o leme, o navio fica onde está. Mandado para casa, ele volta e atraca sozinho.' },
  ja: { 'homeward.send': '帰港させる', 'homeward.all': '全船を帰港させる', 'homeward.stay': 'ここで止める', 'homeward.going': '帰港中', 'homeward.fight': '戦闘中はできません', 'homeward.rule': '舵を離れると船はその場にとどまります。帰港させると、自分で戻って係留します。' },
  ko: { 'homeward.send': '집으로 보내기', 'homeward.all': '모두 집으로 보내기', 'homeward.stay': '여기서 멈추기', 'homeward.going': '귀항 중', 'homeward.fight': '전투 중에는 안 돼요', 'homeward.rule': '키를 놓으면 배는 그 자리에 머물러요. 집으로 보내면 스스로 돌아와 정박해요.' },
  de: { 'homeward.send': 'Heimschicken', 'homeward.all': 'Alle heimschicken', 'homeward.stay': 'Hier anhalten', 'homeward.going': 'Auf dem Heimweg', 'homeward.fight': 'Nicht mitten im Kampf', 'homeward.rule': 'Verlässt du das Steuer, bleibt das Schiff, wo es ist. Heimgeschickt segelt es zurück und macht selbst fest.' },
  tr: { 'homeward.send': 'Eve gönder', 'homeward.all': 'Hepsini eve gönder', 'homeward.stay': 'Burada dur', 'homeward.going': 'Eve dönüyor', 'homeward.fight': 'Savaşın ortasında olmaz', 'homeward.rule': 'Dümeni bırakınca gemi olduğu yerde kalır. Eve gönderilen gemi kendi döner ve bağlanır.' },
});
