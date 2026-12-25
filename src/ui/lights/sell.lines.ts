// (Home 32.6) Selling a ship, on her card. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('sell', {
  en: { 'sell.sell': 'Sell', 'sell.ask': 'Sell for', 'sell.keep': 'Keep her', 'sell.last': 'She is your last ship', 'sell.sea': 'Send her home first', 'sell.fight': 'Not in the middle of a fight', 'sell.sold': '{name} is sold. Her gear is in your store.' },
  zh: { 'sell.sell': '出售', 'sell.ask': '出售可得', 'sell.keep': '留下', 'sell.last': '这是你最后一艘船', 'sell.sea': '先派它回家', 'sell.fight': '战斗中不能出售', 'sell.sold': '{name}已售出，装备已放回仓库。' },
  es: { 'sell.sell': 'Vender', 'sell.ask': 'Vender por', 'sell.keep': 'Conservar', 'sell.last': 'Es tu último barco', 'sell.sea': 'Antes envíalo a casa', 'sell.fight': 'No en plena batalla', 'sell.sold': '{name}: vendido. Su equipo está en tu almacén.' },
  fr: { 'sell.sell': 'Vendre', 'sell.ask': 'Vendre pour', 'sell.keep': 'Garder', 'sell.last': 'C’est ton dernier navire', 'sell.sea': 'Renvoie-le d’abord au port', 'sell.fight': 'Pas en plein combat', 'sell.sold': '{name} : vendu. Son équipement est dans ta réserve.' },
  pt: { 'sell.sell': 'Vender', 'sell.ask': 'Vender por', 'sell.keep': 'Manter', 'sell.last': 'É o seu último navio', 'sell.sea': 'Mande-o para casa antes', 'sell.fight': 'Não no meio da batalha', 'sell.sold': '{name}: vendido. O equipamento está no seu estoque.' },
  ja: { 'sell.sell': '売る', 'sell.ask': '売値', 'sell.keep': '残す', 'sell.last': '最後の1隻です', 'sell.sea': '先に帰港させてください', 'sell.fight': '戦闘中はできません', 'sell.sold': '{name}を売りました。装備は倉庫に戻りました。' },
  ko: { 'sell.sell': '팔기', 'sell.ask': '판매가', 'sell.keep': '남겨 두기', 'sell.last': '마지막 배예요', 'sell.sea': '먼저 집으로 보내세요', 'sell.fight': '전투 중에는 안 돼요', 'sell.sold': '{name} 판매 완료. 장비는 창고에 있어요.' },
  de: { 'sell.sell': 'Verkaufen', 'sell.ask': 'Verkaufen für', 'sell.keep': 'Behalten', 'sell.last': 'Das ist dein letztes Schiff', 'sell.sea': 'Schick es erst heim', 'sell.fight': 'Nicht mitten im Kampf', 'sell.sold': '{name}: verkauft. Die Ausrüstung liegt in deinem Lager.' },
  tr: { 'sell.sell': 'Sat', 'sell.ask': 'Satış fiyatı', 'sell.keep': 'Kalsın', 'sell.last': 'Bu son gemin', 'sell.sea': 'Önce eve gönder', 'sell.fight': 'Savaşın ortasında olmaz', 'sell.sold': '{name} satıldı. Donanımı deponda.' },
});
