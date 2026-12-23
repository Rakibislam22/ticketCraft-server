export interface PaginationResult {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(
  pageInput = 1,
  limitInput = 10,
  maxLimit = 50,
): PaginationResult {
  const page = Math.max(1, Math.floor(pageInput));
  const limit = Math.max(1, Math.min(maxLimit, Math.floor(limitInput)));
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
