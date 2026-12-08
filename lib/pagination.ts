export function parsePageNumber(value: string | string[] | undefined) {
  const page = typeof value === "string" ? Number(value) : NaN;
  return Number.isInteger(page) && page > 0 && page <= 2_147_483_647 ? page : 1;
}
