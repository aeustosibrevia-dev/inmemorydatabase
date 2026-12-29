import { describe, expect, it, vi } from "vitest";
import type { CmdName, CmdParams, ErrorCode } from "@aeustosibrevia/inmemory-db-protocol";
import { SERVER_MESSAGE_SCHEMA } from "@aeustosibrevia/inmemory-db-protocol";
import type { OnError } from "../src/dispatcher.js";
import { createDispatcher } from "../src/dispatcher.js";
import type { Engine } from "../src/engine.js";
import { createEngine } from "../src/engine.js";

const COLLECTION_NAME = "test";

const MALFORMED_JSON_CASES = [
  { title: "unclosed object", text: "{not json" },
  { title: "empty text", text: "" },
  { title: "text cut off in the middle", text: "{\"type\":" },
];

const INVALID_MESSAGE_WITH_READABLE_ID_CASES = [
  { title: "unknown cmd", message: { type: "cmd", id: "7", params: { name: "fly" } } },
  { title: "missing params", message: { type: "cmd", id: "7" } },
  { title: "unknown message type", message: { type: "hello", id: "7" } },
  { title: "extra field in message", message: { type: "cmd", id: "7", params: { name: "ping" }, extra: 1 } },
  { title: "extra field in params", message: { type: "cmd", id: "7", params: { name: "ping", extra: 1 } } },
  {
    title: "params without required key",
    message: { type: "cmd", id: "7", params: { name: "get", collectionName: COLLECTION_NAME } },
  },
  {
    title: "limit above maximum",
    message: { type: "cmd", id: "7", params: { name: "list", collectionName: COLLECTION_NAME, limit: 1001 } },
  },
];

const INVALID_MESSAGE_WITHOUT_READABLE_ID_CASES = [
  { title: "number id", message: { type: "cmd", id: 7, params: { name: "ping" } } },
  { title: "empty id", message: { type: "cmd", id: "", params: { name: "ping" } } },
  { title: "missing id", message: { type: "cmd", params: { name: "ping" } } },
  { title: "number instead of object", message: 42 },
  { title: "string instead of object", message: "text" },
  { title: "null instead of object", message: null },
  { title: "array instead of object", message: ["7"] },
];

const PARAMS_BY_CMD: { readonly [N in CmdName]: Extract<CmdParams, { readonly name: N }> } = {
  ping: { name: "ping" },
  "create-collection": { name: "create-collection", collectionName: COLLECTION_NAME },
  "drop-collection": { name: "drop-collection", collectionName: COLLECTION_NAME },
  "list-collections": { name: "list-collections" },
  get: { name: "get", collectionName: COLLECTION_NAME, key: "ann" },
  put: { name: "put", collectionName: COLLECTION_NAME, key: "ann", value: 1 },
  delete: { name: "delete", collectionName: COLLECTION_NAME, key: "ann" },
  list: { name: "list", collectionName: COLLECTION_NAME },
};

const NESTING_DEPTH = 3000;

const ENGINE_ERROR = new Error("boom");

const throwEngineError = (): never => {
  throw ENGINE_ERROR;
};

const THROWING_ENGINE: Engine = {
  ping() {
    return throwEngineError();
  },
  createCollection() {
    return throwEngineError();
  },
  listCollections() {
    return throwEngineError();
  },
  dropCollection() {
    return throwEngineError();
  },
  get() {
    return throwEngineError();
  },
  put() {
    return throwEngineError();
  },
  delete() {
    return throwEngineError();
  },
  list() {
    return throwEngineError();
  },
};

const cmdText = (id: string, params: CmdParams): string => JSON.stringify({ type: "cmd", id, params });

const ignoreError: OnError = () => undefined;

const createTestDispatch = (engine: Engine = createEngine(), onError: OnError = ignoreError) => {
  const dispatch = createDispatcher(engine, onError);

  return (text: string) => SERVER_MESSAGE_SCHEMA.parse(dispatch(text));
};

const createDispatchWithCollection = () => {
  const dispatch = createTestDispatch();
  dispatch(cmdText("setup", { name: "create-collection", collectionName: COLLECTION_NAME }));
  return dispatch;
};

const failure = (id: string, name: CmdName, code: ErrorCode) =>
  ({ type: "cmd-result", id, name, ok: false, error: { code, message: expect.any(String) } });

describe("dispatcher", () => {
  describe("ping", () => {
    it("answers pong", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("abc", { name: "ping" }))).toStrictEqual({
        type: "cmd-result",
        id: "abc",
        name: "ping",
        ok: true,
        result: "pong",
      });
    });
  });

  describe("create-collection", () => {
    it("creates collection", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "create-collection", collectionName: COLLECTION_NAME }))).toStrictEqual({
        type: "cmd-result",
        id: "1",
        name: "create-collection",
        ok: true,
        result: null,
      });
    });

    it("fails with COLLECTION_EXISTS when name is taken", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", { name: "create-collection", collectionName: COLLECTION_NAME })))
        .toStrictEqual(failure("1", "create-collection", "COLLECTION_EXISTS"));
    });
  });

  describe("list-collections", () => {
    it("returns collection names", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", { name: "list-collections" }))).toStrictEqual({
        type: "cmd-result",
        id: "1",
        name: "list-collections",
        ok: true,
        result: [COLLECTION_NAME],
      });
    });
  });

  describe("drop-collection", () => {
    it("drops collection", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", { name: "drop-collection", collectionName: COLLECTION_NAME }))).toStrictEqual({
        type: "cmd-result",
        id: "1",
        name: "drop-collection",
        ok: true,
        result: null,
      });
      expect(dispatch(cmdText("2", { name: "list-collections" }))).toStrictEqual({
        type: "cmd-result",
        id: "2",
        name: "list-collections",
        ok: true,
        result: [],
      });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "drop-collection", collectionName: COLLECTION_NAME })))
        .toStrictEqual(failure("1", "drop-collection", "COLLECTION_NOT_FOUND"));
    });
  });

  describe("put", () => {
    it("stores value and reports created: true", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", {
        name: "put",
        collectionName: COLLECTION_NAME,
        key: "ann",
        value: { age: 31 },
      }))).toStrictEqual({ type: "cmd-result", id: "1", name: "put", ok: true, result: { created: true } });
      expect(dispatch(cmdText("2", { name: "get", collectionName: COLLECTION_NAME, key: "ann" }))).toStrictEqual({
        type: "cmd-result",
        id: "2",
        name: "get",
        ok: true,
        result: { age: 31 },
      });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "put", collectionName: COLLECTION_NAME, key: "ann", value: 1 })))
        .toStrictEqual(failure("1", "put", "COLLECTION_NOT_FOUND"));
    });
  });

  describe("get", () => {
    it("returns value of existing key", () => {
      const dispatch = createDispatchWithCollection();
      dispatch(cmdText("1", { name: "put", collectionName: COLLECTION_NAME, key: "ann", value: { age: 31 } }));

      expect(dispatch(cmdText("2", { name: "get", collectionName: COLLECTION_NAME, key: "ann" }))).toStrictEqual({
        type: "cmd-result",
        id: "2",
        name: "get",
        ok: true,
        result: { age: 31 },
      });
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", { name: "get", collectionName: COLLECTION_NAME, key: "ann" })))
        .toStrictEqual(failure("1", "get", "NOT_FOUND"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "get", collectionName: COLLECTION_NAME, key: "ann" })))
        .toStrictEqual(failure("1", "get", "COLLECTION_NOT_FOUND"));
    });
  });

  describe("delete", () => {
    it("removes key", () => {
      const dispatch = createDispatchWithCollection();
      dispatch(cmdText("1", { name: "put", collectionName: COLLECTION_NAME, key: "ann", value: 1 }));

      expect(dispatch(cmdText("2", { name: "delete", collectionName: COLLECTION_NAME, key: "ann" }))).toStrictEqual({
        type: "cmd-result",
        id: "2",
        name: "delete",
        ok: true,
        result: null,
      });
      expect(dispatch(cmdText("3", { name: "get", collectionName: COLLECTION_NAME, key: "ann" })))
        .toStrictEqual(failure("3", "get", "NOT_FOUND"));
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const dispatch = createDispatchWithCollection();

      expect(dispatch(cmdText("1", { name: "delete", collectionName: COLLECTION_NAME, key: "ann" })))
        .toStrictEqual(failure("1", "delete", "NOT_FOUND"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "delete", collectionName: COLLECTION_NAME, key: "ann" })))
        .toStrictEqual(failure("1", "delete", "COLLECTION_NOT_FOUND"));
    });
  });

  describe("list", () => {
    it("passes condition, order and limit to engine", () => {
      const dispatch = createDispatchWithCollection();
      for (const key of ["a", "b", "c"]) {
        dispatch(cmdText(key, { name: "put", collectionName: COLLECTION_NAME, key, value: 1 }));
      }

      expect(dispatch(cmdText("1", {
        name: "list",
        collectionName: COLLECTION_NAME,
        condition: { gt: "a" },
        order: "desc",
        limit: 1,
      }))).toStrictEqual({
        type: "cmd-result",
        id: "1",
        name: "list",
        ok: true,
        result: { items: [{ key: "c", value: 1 }], lastEvaluatedKey: "c" },
      });
    });

    it("passes lastEvaluatedKey to engine", () => {
      const dispatch = createDispatchWithCollection();
      for (const key of ["a", "b", "c"]) {
        dispatch(cmdText(key, { name: "put", collectionName: COLLECTION_NAME, key, value: 1 }));
      }

      expect(dispatch(cmdText("1", { name: "list", collectionName: COLLECTION_NAME, lastEvaluatedKey: "b" })))
        .toStrictEqual({
          type: "cmd-result",
          id: "1",
          name: "list",
          ok: true,
          result: { items: [{ key: "c", value: 1 }] },
        });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const dispatch = createTestDispatch();

      expect(dispatch(cmdText("1", { name: "list", collectionName: COLLECTION_NAME })))
        .toStrictEqual(failure("1", "list", "COLLECTION_NOT_FOUND"));
    });
  });

  describe("text that is not JSON", () => {
    it.each(MALFORMED_JSON_CASES)("rejects $title with BAD_MESSAGE and null id", ({ text }) => {
      const dispatch = createTestDispatch();

      expect(dispatch(text)).toStrictEqual({
        type: "error",
        id: null,
        error: { code: "BAD_MESSAGE", message: expect.any(String) },
      });
    });
  });

  describe("invalid message", () => {
    it.each(INVALID_MESSAGE_WITH_READABLE_ID_CASES)("rejects $title with BAD_MESSAGE and its id", ({ message }) => {
      const dispatch = createTestDispatch();

      expect(dispatch(JSON.stringify(message))).toStrictEqual({
        type: "error",
        id: "7",
        error: { code: "BAD_MESSAGE", message: expect.any(String) },
      });
    });

    it.each(INVALID_MESSAGE_WITHOUT_READABLE_ID_CASES)("rejects $title with BAD_MESSAGE and null id", ({ message }) => {
      const dispatch = createTestDispatch();

      expect(dispatch(JSON.stringify(message))).toStrictEqual({
        type: "error",
        id: null,
        error: { code: "BAD_MESSAGE", message: expect.any(String) },
      });
    });

    it("names the wrong field in the error message", () => {
      const dispatch = createTestDispatch();
      const message = { type: "cmd", id: "7", params: { name: "get", collectionName: COLLECTION_NAME } };

      expect(dispatch(JSON.stringify(message))).toStrictEqual({
        type: "error",
        id: "7",
        error: { code: "BAD_MESSAGE", message: expect.stringContaining("params.key") },
      });
    });

    it("rejects value nested too deep to check with BAD_MESSAGE and its id", () => {
      const dispatch = createTestDispatch();
      const value = `${"[".repeat(NESTING_DEPTH)}${"]".repeat(NESTING_DEPTH)}`;
      const text = `{"type":"cmd","id":"7","params":{"name":"put","collectionName":"${COLLECTION_NAME}","key":"ann","value":${value}}}`;

      expect(dispatch(text)).toStrictEqual({
        type: "error",
        id: "7",
        error: { code: "BAD_MESSAGE", message: expect.any(String) },
      });
    });
  });

  describe("engine that throws", () => {
    it.each(Object.values(PARAMS_BY_CMD))("answers $name with INTERNAL", (params) => {
      const dispatch = createTestDispatch(THROWING_ENGINE);

      expect(dispatch(cmdText("1", params))).toStrictEqual(failure("1", params.name, "INTERNAL"));
    });

    it("reports thrown error to onError", () => {
      const onError = vi.fn<OnError>();
      const dispatch = createTestDispatch(THROWING_ENGINE, onError);

      dispatch(cmdText("1", { name: "ping" }));

      expect(onError).toHaveBeenCalledExactlyOnceWith(ENGINE_ERROR);
    });
  });
});
