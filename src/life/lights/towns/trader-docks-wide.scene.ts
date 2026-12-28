// `?empire=new&ready=trader-docks-wide` (Sea 53): `trader-docks` with the pier three wide.

import { defineScene } from '@/app/ready/scene';
import { layPier } from './trader-docks.scene';

export default defineScene({
  id: 'trader-docks-wide',
  name: 'The trader docks at a pier three wide',
  sees: 'The trader’s ship sails in and is made fast alongside a pier three Docks wide within ten seconds.',
  from: 'trader',
  make({ st, look }) {
    const end = layPier(st, 3, 6);
    return end ? { ...end, zoom: 2.2 } : look;
  },
});
