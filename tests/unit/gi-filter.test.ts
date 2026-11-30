import { describe, expect, it } from "vitest";
import { filterGiRecords, listGiStates } from "@/features/gi/filter";

const records = [
  {
    craftName: "Banarasi brocade",
    craftState: "Uttar Pradesh",
    craftDistrict: "Varanasi",
    giNumber: "123",
    goodsClass: "Textiles",
    applicant: "Banarasi Weavers Association",
    status: "Registered",
  },
  {
    craftName: "Jaipur blue pottery",
    craftState: "Rajasthan",
    craftDistrict: "Jaipur",
    giNumber: "456",
    goodsClass: "Ceramics",
    applicant: "Jaipur pottery group",
    status: "Registered",
  },
];

describe("GI filters", () => {
  it("matches a query across craft, place, number and applicant", () => {
    expect(filterGiRecords(records, { query: "varanasi" })).toHaveLength(1);
    expect(filterGiRecords(records, { query: "456" })[0]?.craftName).toBe("Jaipur blue pottery");
    expect(filterGiRecords(records, { query: "weavers" })[0]?.craftName).toBe("Banarasi brocade");
  });

  it("filters by state and combines it with a query", () => {
    expect(filterGiRecords(records, { state: "rajasthan" })).toHaveLength(1);
    expect(filterGiRecords(records, { state: "Rajasthan", query: "banarasi" })).toEqual([]);
  });

  it("returns every record when the filters are empty", () => {
    expect(filterGiRecords(records, {})).toEqual(records);
  });

  it("lists unique states in alphabetical order", () => {
    expect(listGiStates([...records, { ...records[0] }])).toEqual(["Rajasthan", "Uttar Pradesh"]);
  });
});
