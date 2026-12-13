// ============================================================================
// SIDE ECHO — общие небольшие вспомогательные функции
// ============================================================================

export const noop = () => {};
export const randomInt = (max) => Math.floor(Math.random() * max);
export const rnd = (items) => items[randomInt(items.length)];
export const setVisible = (items, visible) => {
  for (const item of items) item.isVisible = visible;
};