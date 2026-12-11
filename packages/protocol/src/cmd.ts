import { z } from "zod";
import { JSON_VALUE_SCHEMA } from "./json.js";

const COLLECTION_NAME_SCHEMA = z.string().min(1);
const KEY_SCHEMA = z.string().min(1);

export const DEFAULT_LIST_LIMIT = 100;
export const MAX_LIST_LIMIT = 1000;

export const KEY_CONDITION_SCHEMA = z.strictObject({
  beginsWith: z.string().optional(),
  lt: z.string().optional(),
  gt: z.string().optional(),
}).readonly();

export const LIST_ORDER_SCHEMA = z.enum(["asc", "desc"]);

export const PING_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("ping"),
}).readonly();

export const CREATE_COLLECTION_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("create-collection"),
  collectionName: COLLECTION_NAME_SCHEMA,
}).readonly();

export const DROP_COLLECTION_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("drop-collection"),
  collectionName: COLLECTION_NAME_SCHEMA,
}).readonly();

export const LIST_COLLECTIONS_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("list-collections"),
}).readonly();

export const GET_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("get"),
  collectionName: COLLECTION_NAME_SCHEMA,
  key: KEY_SCHEMA,
}).readonly();

export const PUT_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("put"),
  collectionName: COLLECTION_NAME_SCHEMA,
  key: KEY_SCHEMA,
  value: JSON_VALUE_SCHEMA,
}).readonly();

export const DELETE_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("delete"),
  collectionName: COLLECTION_NAME_SCHEMA,
  key: KEY_SCHEMA,
}).readonly();

export const LIST_CMD_PARAMS_SCHEMA = z.strictObject({
  name: z.literal("list"),
  collectionName: COLLECTION_NAME_SCHEMA,
  condition: KEY_CONDITION_SCHEMA.optional(),
  order: LIST_ORDER_SCHEMA.optional(),
  limit: z.int().min(1).max(MAX_LIST_LIMIT).optional(),
  lastEvaluatedKey: KEY_SCHEMA.optional(),
}).readonly();

export const CMD_PARAMS_SCHEMA = z.discriminatedUnion("name", [
  PING_CMD_PARAMS_SCHEMA,
  CREATE_COLLECTION_CMD_PARAMS_SCHEMA,
  DROP_COLLECTION_CMD_PARAMS_SCHEMA,
  LIST_COLLECTIONS_CMD_PARAMS_SCHEMA,
  GET_CMD_PARAMS_SCHEMA,
  PUT_CMD_PARAMS_SCHEMA,
  DELETE_CMD_PARAMS_SCHEMA,
  LIST_CMD_PARAMS_SCHEMA,
]);

export type KeyCondition = z.infer<typeof KEY_CONDITION_SCHEMA>;
export type ListOrder = z.infer<typeof LIST_ORDER_SCHEMA>;

export type PingCmdParams = z.infer<typeof PING_CMD_PARAMS_SCHEMA>;
export type CreateCollectionCmdParams = z.infer<typeof CREATE_COLLECTION_CMD_PARAMS_SCHEMA>;
export type DropCollectionCmdParams = z.infer<typeof DROP_COLLECTION_CMD_PARAMS_SCHEMA>;
export type ListCollectionsCmdParams = z.infer<typeof LIST_COLLECTIONS_CMD_PARAMS_SCHEMA>;
export type GetCmdParams = z.infer<typeof GET_CMD_PARAMS_SCHEMA>;
export type PutCmdParams = z.infer<typeof PUT_CMD_PARAMS_SCHEMA>;
export type DeleteCmdParams = z.infer<typeof DELETE_CMD_PARAMS_SCHEMA>;
export type ListCmdParams = z.infer<typeof LIST_CMD_PARAMS_SCHEMA>;

export type CmdParams = z.infer<typeof CMD_PARAMS_SCHEMA>;
export type CmdName = CmdParams["name"];

export const ITEM_SCHEMA = z.strictObject({
  key: KEY_SCHEMA,
  value: JSON_VALUE_SCHEMA,
}).readonly();

export const PING_CMD_RESULT_SCHEMA = z.literal("pong");
export const CREATE_COLLECTION_CMD_RESULT_SCHEMA = z.null();
export const DROP_COLLECTION_CMD_RESULT_SCHEMA = z.null();
export const LIST_COLLECTIONS_CMD_RESULT_SCHEMA = z.array(COLLECTION_NAME_SCHEMA).readonly().refine(
  names => names.every((name, index) => index === 0 || (names[index - 1] ?? "") < name),
  "Collection names are sorted ascending",
);
export const GET_CMD_RESULT_SCHEMA = JSON_VALUE_SCHEMA;
export const PUT_CMD_RESULT_SCHEMA = z.strictObject({
  created: z.boolean(),
}).readonly();
export const DELETE_CMD_RESULT_SCHEMA = z.null();
export const LIST_CMD_RESULT_SCHEMA = z.strictObject({
  items: z.array(ITEM_SCHEMA).readonly(),
  lastEvaluatedKey: KEY_SCHEMA.optional(),
}).readonly().refine(
  ({ items, lastEvaluatedKey }) => lastEvaluatedKey === undefined || lastEvaluatedKey === items.at(-1)?.key,
  "lastEvaluatedKey is the key of the last item",
);

export const CMD_RESULT_SCHEMAS = {
  ping: PING_CMD_RESULT_SCHEMA,
  "create-collection": CREATE_COLLECTION_CMD_RESULT_SCHEMA,
  "drop-collection": DROP_COLLECTION_CMD_RESULT_SCHEMA,
  "list-collections": LIST_COLLECTIONS_CMD_RESULT_SCHEMA,
  get: GET_CMD_RESULT_SCHEMA,
  put: PUT_CMD_RESULT_SCHEMA,
  delete: DELETE_CMD_RESULT_SCHEMA,
  list: LIST_CMD_RESULT_SCHEMA,
} as const satisfies { readonly [N in CmdName]: z.ZodType };

export type Item = z.infer<typeof ITEM_SCHEMA>;

export type PingCmdResult = z.infer<typeof PING_CMD_RESULT_SCHEMA>;
export type CreateCollectionCmdResult = z.infer<typeof CREATE_COLLECTION_CMD_RESULT_SCHEMA>;
export type DropCollectionCmdResult = z.infer<typeof DROP_COLLECTION_CMD_RESULT_SCHEMA>;
export type ListCollectionsCmdResult = z.infer<typeof LIST_COLLECTIONS_CMD_RESULT_SCHEMA>;
export type GetCmdResult = z.infer<typeof GET_CMD_RESULT_SCHEMA>;
export type PutCmdResult = z.infer<typeof PUT_CMD_RESULT_SCHEMA>;
export type DeleteCmdResult = z.infer<typeof DELETE_CMD_RESULT_SCHEMA>;
export type ListCmdResult = z.infer<typeof LIST_CMD_RESULT_SCHEMA>;

export type CmdResult<N extends CmdName = CmdName> = z.infer<(typeof CMD_RESULT_SCHEMAS)[N]>;
