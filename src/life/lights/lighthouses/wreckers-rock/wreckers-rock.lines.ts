// Wreckers' Rock's lines, in all nine languages: its tag while their ship floats unbeaten (said over the tower as
// she nears it, ./wreckers-rock.show.ts), and its gift named once when it is relit (said by ../price.show.ts; the
// number is CHAIN.hoard's, held equal by the test). Its name in the chain is the chain's own line (chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('wreckers-rock', {
  en: { 'wreckers-rock.guarded': 'Their ship guards it', 'wreckers-rock.gift': 'Their hoard: 1,500 gold' },
  zh: { 'wreckers-rock.guarded': '他们的船守着这里', 'wreckers-rock.gift': '他们的宝藏：1,500 金币' },
  es: { 'wreckers-rock.guarded': 'Su barco lo vigila', 'wreckers-rock.gift': 'Su botín: 1.500 de oro' },
  fr: { 'wreckers-rock.guarded': 'Leur navire le garde', 'wreckers-rock.gift': 'Leur butin : 1 500 or' },
  pt: { 'wreckers-rock.guarded': 'O navio deles guarda-o', 'wreckers-rock.gift': 'O tesouro deles: 1.500 de ouro' },
  ja: { 'wreckers-rock.guarded': '彼らの船が守っている', 'wreckers-rock.gift': '彼らの財宝：1,500 ゴールド' },
  ko: { 'wreckers-rock.guarded': '그들의 배가 지키고 있다', 'wreckers-rock.gift': '그들의 보물: 1,500 골드' },
  de: { 'wreckers-rock.guarded': 'Ihr Schiff bewacht ihn', 'wreckers-rock.gift': 'Ihr Hort: 1.500 Gold' },
  tr: { 'wreckers-rock.guarded': 'Gemileri onu koruyor', 'wreckers-rock.gift': 'Hazineleri: 1.500 altın' },
});
