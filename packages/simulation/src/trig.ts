// Browsers may give slightly different answers for Math.sin and Math.cos.
// Tiny differences grow over a lap, so a replay could end somewhere else.
// We build our own table using only + - * /, which are the same everywhere.

const FULL_TURN = Math.PI * 2;
const TABLE_SIZE = 4096;

/** Works out sin(x) by adding up x - x^3/3! + x^5/5! - ... (Taylor series). */
function calculateSin(x: number): number {
  let term = x;
  let sum = x;
  for (let n = 1; n <= 20; n++) {
    term = (term * -x * x) / (2 * n * (2 * n + 1));
    sum += term;
  }
  return sum;
}

// sin for 4096 angles around the circle, plus one extra entry so that
// the last angle also has a neighbour to blend with.
const sinTable: number[] = [];
for (let i = 0; i <= TABLE_SIZE; i++) {
  sinTable.push(calculateSin((i / TABLE_SIZE) * FULL_TURN));
}

/** sin of any angle in radians, read from the table. */
export function sin(angle: number): number {
  const turns = angle / FULL_TURN;
  const positionInTurn = turns - Math.floor(turns); // Always from 0 to 1.
  const position = positionInTurn * TABLE_SIZE;

  // The angle is usually between two entries, so blend them.
  const index = Math.min(Math.floor(position), TABLE_SIZE - 1);
  const fraction = position - index;
  return sinTable[index] * (1 - fraction) + sinTable[index + 1] * fraction;
}

/** cos is the same wave as sin, a quarter turn earlier. */
export function cos(angle: number): number {
  return sin(angle + FULL_TURN / 4);
}
