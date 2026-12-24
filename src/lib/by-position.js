/** Menu order. Items added from the "restaurant" project have no position: they come last, oldest first. */
export const byPosition = (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity) || new Date(a.createdAt) - new Date(b.createdAt);
