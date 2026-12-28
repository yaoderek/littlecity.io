// Less is to move (the player's setting): the view does not lean with her plane (Fighting 48). Owner: Fighting.
import { airNow } from '@/render/air';
export const DRIFT_CALM = (): boolean => airNow()?.calm !== false;
