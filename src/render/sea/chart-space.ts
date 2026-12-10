// Where the chart lies (shaders/sea.ts): the whole sea and a margin of paper round it, in columns.
// (The retired lattice's sea was 25 regions of 48 columns a side.)
const SEA = 48 * 25;

/** Columns of paper round the sea on the chart. */
export const CHART_MARGIN = 96;
/** Columns the chart covers, a side. */
export const CHART_COLS = SEA + 2 * CHART_MARGIN;
