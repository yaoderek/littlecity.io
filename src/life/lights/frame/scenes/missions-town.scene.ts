// `?empire=new&ready=missions-town` (Home 42): the Missions in an early town: a short list, each with what it pays, none picked.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'missions-town',
  name: 'Missions: an early town',
  sees: 'The town of the first days, on the right a short list, each line leading with what it pays; nothing is picked, so there is no pin. Click one: it stands large with what to do now, and the pin is where that is. Click another and that is yours; the × lets it go. The Book beside the count shows what to build and what it gives.',
  from: 'voyage',
  make: ({ look }) => look,
});
