export function pagination(page: number, pageSize: number) {
  const safePage = Math.max(1, Math.floor(page)); const safeSize = Math.min(100, Math.max(1, Math.floor(pageSize)));
  return { skip: (safePage - 1) * safeSize, take: safeSize, page: safePage, pageSize: safeSize };
}
