export function extractBarDatumPayload<T extends object>(datum: unknown): T | undefined {
  if (!datum || typeof datum !== 'object') return undefined;
  if ('payload' in datum) {
    const inner = (datum as { payload?: unknown }).payload;
    if (inner && typeof inner === 'object') {
      return inner as T;
    }
  }
  return undefined;
}
