// Where the chart lies (sea/chart.ts, shaders/sea.ts): the whole sea and a margin of paper round it, in columns.
import { SEA } from '@/empire/api';

/** Columns of paper round the sea on the chart (the border is ruled at the sea's edge; serpents live out here). */
export const CHART_MARGIN = 96;
/** Columns the chart covers, a side. */
export const CHART_COLS = SEA + 2 * CHART_MARGIN;
