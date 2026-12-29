import type {
  ClientMessage,
  CmdParams,
  ErrorBody,
  ErrorMessage,
  ServerMessage,
} from "@aeustosibrevia/inmemory-db-protocol";
import { CLIENT_MESSAGE_SCHEMA } from "@aeustosibrevia/inmemory-db-protocol";
import { z } from "zod";
import type { Engine } from "./engine.js";
import type { Result } from "./result.js";

export type OnError = (error: unknown) => void;

type CmdOutcome<T> =
  | { readonly ok: true; readonly result: T }
  | { readonly ok: false; readonly error: ErrorBody };

const READABLE_ID_SCHEMA = z.object({ id: z.string().min(1) });

const badMessage = (id: string | null, message: string): ErrorMessage =>
  ({ type: "error", id, error: { code: "BAD_MESSAGE", message } });

const readableId = (json: unknown): string | null => {
  const checked = READABLE_ID_SCHEMA.safeParse(json);
  return checked.success ? checked.data.id : null;
};

const checkMessage = (json: unknown): ClientMessage | ErrorMessage => {
  try {
    const checked = CLIENT_MESSAGE_SCHEMA.safeParse(json);
    return checked.success ? checked.data : badMessage(readableId(json), z.prettifyError(checked.error));
  } catch {
    return badMessage(readableId(json), "Message could not be checked");
  }
};

const parseMessage = (text: string): ClientMessage | ErrorMessage => {
  try {
    const json: unknown = JSON.parse(text);
    return checkMessage(json);
  } catch {
    return badMessage(null, "Malformed JSON");
  }
};

const toOutcome = <T>(result: Result<T>): CmdOutcome<T> =>
  result.status === "ok"
    ? { ok: true, result: result.value }
    : { ok: false, error: { code: result.errorCode, message: result.errorMessage } };

const runCmd = (engine: Engine, id: string, params: CmdParams): ServerMessage => {
  switch (params.name) {
    case "ping":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.ping()) };
    case "create-collection":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.createCollection(params.collectionName)) };
    case "list-collections":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.listCollections()) };
    case "drop-collection":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.dropCollection(params.collectionName)) };
    case "get":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.get(params.collectionName, params.key)) };
    case "put":
      return {
        type: "cmd-result",
        id,
        name: params.name,
        ...toOutcome(engine.put(params.collectionName, params.key, params.value)),
      };
    case "delete":
      return { type: "cmd-result", id, name: params.name, ...toOutcome(engine.delete(params.collectionName, params.key)) };
    case "list": {
      const { name, collectionName, ...options } = params;
      return { type: "cmd-result", id, name, ...toOutcome(engine.list(collectionName, options)) };
    }
  }
};

export const createDispatcher = (engine: Engine, onError: OnError) => (text: string): ServerMessage => {
  const message = parseMessage(text);

  if (message.type === "error") {
    return message;
  }

  const { id, params } = message;

  try {
    return runCmd(engine, id, params);
  } catch (error) {
    onError(error);
    return {
      type: "cmd-result",
      id,
      name: params.name,
      ok: false,
      error: { code: "INTERNAL", message: "Internal error" },
    };
  }
};
