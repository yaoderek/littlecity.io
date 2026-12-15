// The old fight's expedition forgotten (order Fighting 06d). Until 06d the Red Sails were also fought by "Send the
// fleet": the rules' expedition (`state.expedition`, src/empire/lights/fighting/rules.ts `sendFleet`) carried her
// fleet to a stand-in fort and the old fight's drawing played the sea fight and the landing. That drawing is gone,
// and nothing in the game sends a fleet any more, so an expedition in a save is one the old fight left: on load it
// comes home (`ctx.endExpedition`): its ships lie at home, whole and free to follow her again, its squads aboard
// their ships again (or ready, with no ship), none lost. A save in which the old fight beat the Red Sails keeps them
// beaten (`state.nations['red-sails'].beaten`: the Red Fort reads it as lit, ../../lighthouses/red-fort/).
//
// Its bag is empty: the expedition is the rules' own, and once home there is nothing to keep.

import { defineRules } from '@/empire/lights/shared/content';

export default defineRules<Record<string, never>>({
  name: 'old-fight',
  read: () => ({}),
  install({ ctx }) {
    if (ctx.s.expedition) {
      ctx.endExpedition();
      ctx.restaff();
    }
    return {};
  },
});
