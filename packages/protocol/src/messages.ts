import { z } from "zod";
import type { CmdName } from "./cmd.js";
import { CMD_PARAMS_SCHEMA, CMD_RESULT_SCHEMAS } from "./cmd.js";
import { ERROR_BODY_SCHEMA } from "./errors.js";

const MESSAGE_ID_SCHEMA = z.string().min(1);

export const CMD_MESSAGE_SCHEMA = z.strictObject({
  type: z.literal("cmd"),
  id: MESSAGE_ID_SCHEMA,
  params: CMD_PARAMS_SCHEMA,
}).readonly();

export const CLIENT_MESSAGE_SCHEMA = z.discriminatedUnion("type", [CMD_MESSAGE_SCHEMA]);

const cmdResultMessageSchema = <N extends CmdName>(name: N) => z.discriminatedUnion("ok", [
  z.strictObject({
    type: z.literal("cmd-result"),
    id: MESSAGE_ID_SCHEMA,
    name: z.literal(name),
    ok: z.literal(true),
    result: CMD_RESULT_SCHEMAS[name],
  }).readonly(),
  z.strictObject({
    type: z.literal("cmd-result"),
    id: MESSAGE_ID_SCHEMA,
    name: z.literal(name),
    ok: z.literal(false),
    error: ERROR_BODY_SCHEMA,
  }).readonly(),
]);

export const CMD_RESULT_MESSAGE_SCHEMA = z.discriminatedUnion("name", [
  cmdResultMessageSchema("ping"),
  cmdResultMessageSchema("create-collection"),
  cmdResultMessageSchema("drop-collection"),
  cmdResultMessageSchema("list-collections"),
  cmdResultMessageSchema("get"),
  cmdResultMessageSchema("put"),
  cmdResultMessageSchema("delete"),
  cmdResultMessageSchema("list"),
]);

export const ERROR_MESSAGE_SCHEMA = z.strictObject({
  type: z.literal("error"),
  id: MESSAGE_ID_SCHEMA.nullable(),
  error: ERROR_BODY_SCHEMA,
}).readonly();

export const SERVER_MESSAGE_SCHEMA = z.discriminatedUnion("type", [CMD_RESULT_MESSAGE_SCHEMA, ERROR_MESSAGE_SCHEMA]);

export type CmdMessage = z.infer<typeof CMD_MESSAGE_SCHEMA>;
export type ClientMessage = z.infer<typeof CLIENT_MESSAGE_SCHEMA>;
export type CmdResultMessage<N extends CmdName = CmdName> = Extract<z.infer<typeof CMD_RESULT_MESSAGE_SCHEMA>, { readonly name: N }>;
export type ErrorMessage = z.infer<typeof ERROR_MESSAGE_SCHEMA>;
export type ServerMessage = z.infer<typeof SERVER_MESSAGE_SCHEMA>;
