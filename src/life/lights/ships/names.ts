// (Sea 34) Her name, by her id: one of twelve sea birds' (./names.lines.ts), a number after the twelfth (the 13th is the
// Gull 2). The first boat is the Hope (src/ui/lights/dock.ts `dockName`). Owner: Sea.
import lines from './names.lines';

export function herName(id: number): string {
  const i = Math.max(0, id - 1);
  const name = lines.line(`names.${i % 12}` as 'names.0');
  return i >= 12 ? `${name} ${Math.floor(i / 12) + 1}` : name;
}
