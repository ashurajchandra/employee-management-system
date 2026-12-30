export const total = (allocations) => allocations.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0);

/** Department colours stacked in proportion, as a CSS gradient. Unallocated time is grey. */
export function colorBand(allocations, direction = 'to bottom') {
  let at = 0;
  const stops = allocations.map((a) => {
    const from = at;
    at += Number(a.percentage) || 0;
    return `${a.department.color} ${from}% ${at}%`;
  });
  if (at < 100) stops.push(`#cfd9da ${at}% 100%`);
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}
