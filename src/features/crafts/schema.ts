import { z } from "zod";

export const craftVerificationSchema = z.object({
  craftId: z.uuid("That craft reference was not valid."),
  status: z.enum(["unverified", "verified"]),
});

export type CraftActionState = {
  error: string | null;
  message: string | null;
};

export const initialCraftActionState: CraftActionState = {
  error: null,
  message: null,
};
