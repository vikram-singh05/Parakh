export type GiFilters = {
  query?: string;
  state?: string;
};

type FilterableGiRecord = {
  craftName: string;
  craftState: string | null;
  craftDistrict: string | null;
  giNumber: string | null;
  goodsClass: string | null;
  applicant: string | null;
  status: string | null;
};

function normalize(value: string | null | undefined) {
  return value?.trim().toLocaleLowerCase() ?? "";
}

export function filterGiRecords<T extends FilterableGiRecord>(
  records: T[],
  filters: GiFilters,
): T[] {
  const query = normalize(filters.query);
  const state = normalize(filters.state);

  return records.filter((record) => {
    if (state && normalize(record.craftState) !== state) {
      return false;
    }

    if (!query) {
      return true;
    }

    const haystack = [
      record.craftName,
      record.craftState,
      record.craftDistrict,
      record.giNumber,
      record.goodsClass,
      record.applicant,
      record.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();

    return haystack.includes(query);
  });
}

export function listGiStates(records: { craftState: string | null }[]): string[] {
  return [
    ...new Set(
      records.map((record) => record.craftState).filter((state): state is string => Boolean(state)),
    ),
  ].sort((a, b) => a.localeCompare(b));
}
