import { z } from "zod";

export const ERROR_CODE_SCHEMA = z.enum([
  "BAD_MESSAGE",
  "COLLECTION_EXISTS",
  "COLLECTION_NOT_FOUND",
  "NOT_FOUND",
  "INTERNAL",
]);

export const ERROR_BODY_SCHEMA = z.strictObject({
  code: ERROR_CODE_SCHEMA,
  message: z.string(),
}).readonly();

export type ErrorCode = z.infer<typeof ERROR_CODE_SCHEMA>;
export type ErrorBody = z.infer<typeof ERROR_BODY_SCHEMA>;
