import { z } from "zod";
import type { GiFilters } from "./filter";

const text = z.string().trim().max(80).optional();

export function parseGiSearch(params: Record<string, string | string[] | undefined>): GiFilters {
  const query = text.safeParse(params.q);
  const state = text.safeParse(params.state);

  return {
    query: query.success ? query.data : undefined,
    state: state.success ? state.data : undefined,
  };
}
