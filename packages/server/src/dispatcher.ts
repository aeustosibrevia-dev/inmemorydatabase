import type { CmdParams, ErrorBody, ServerMessage } from "@aeustosibrevia/inmemory-db-protocol";
import { CLIENT_MESSAGE_SCHEMA } from "@aeustosibrevia/inmemory-db-protocol";
import type { Engine } from "./engine.js";
import type { Result } from "./result.js";
import { err, ok } from "./result.js";

type CmdOutcome<T> =
  | { readonly ok: true; readonly result: T }
  | { readonly ok: false; readonly error: ErrorBody };

const parseJson = (text: string): Result<unknown> => {
  try {
    return ok(JSON.parse(text));
  } catch {
    return err("BAD_MESSAGE", "Malformed JSON");
  }
};

const readableId = (raw: unknown): string | null => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw) || !("id" in raw)
    || typeof raw.id !== "string" || raw.id === "") {
    return null;
  }
  return raw.id;
};

const toOutcome = <T>(result: Result<T>): CmdOutcome<T> =>
  result.status === "ok" ? { ok: true, result: result.value } : { ok: false, error: { code: result.errorCode, message: result.errorMessage } };

const runCmd = (engine: Engine, id: string, params: CmdParams): ServerMessage => {
  switch (params.name) {
    case "ping":
      return { type: "cmd-result", id, name: "ping", ...toOutcome(engine.ping()) };
    case "create-collection":
      return { type: "cmd-result", id, name: "create-collection", ...toOutcome(engine.createCollection(params.collectionName)) };
    case "list-collections":
      return { type: "cmd-result", id, name: "list-collections", ...toOutcome(engine.listCollections()) };
    case "drop-collection":
      return { type: "cmd-result", id, name: "drop-collection", ...toOutcome(engine.dropCollection(params.collectionName)) };
    case "get":
      return { type: "cmd-result", id, name: "get", ...toOutcome(engine.get(params.collectionName, params.key)) };
    case "put":
      return { type: "cmd-result", id, name: "put", ...toOutcome(engine.put(params.collectionName, params.key, params.value)) };
    case "delete":
      return { type: "cmd-result", id, name: "delete", ...toOutcome(engine.delete(params.collectionName, params.key)) };
    case "list": {
      const { name, collectionName, ...options } = params;
      return { type: "cmd-result", id, name, ...toOutcome(engine.list(collectionName, options)) };
    }
  }
};

export const createDispatcher = (engine: Engine) => (text: string): ServerMessage => {
  const parsed = parseJson(text);

  if (parsed.status === "err") {
    return { type: "error", id: null, error: { code: parsed.errorCode, message: parsed.errorMessage } };
  }

  const checked = CLIENT_MESSAGE_SCHEMA.safeParse(parsed.value);

  if (!checked.success) {
    return {
      type: "error",
      id: readableId(parsed.value),
      error: { code: "BAD_MESSAGE", message: "Invalid input" },
    };
  }

  const { params, id } = checked.data;

  try {
    return runCmd(engine, id, params);
  } catch {
    return {
      type: "cmd-result",
      id,
      name: params.name,
      ok: false,
      error: { code: "INTERNAL", message: "Internal error" },
    };
  }
};
