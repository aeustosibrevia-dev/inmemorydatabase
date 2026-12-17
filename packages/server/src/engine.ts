import { DEFAULT_LIST_LIMIT } from "@aeustosibrevia/inmemory-db-protocol";
import type { ErrorBody, CmdResult, JsonValue, ListCmdParams } from "@aeustosibrevia/inmemory-db-protocol";

type Result<T> = { readonly ok: true; readonly result: T }
  | { readonly ok: false; readonly error: ErrorBody };

type ListRecordOptions = Omit<ListCmdParams, "name" | "collectionName">;

type Engine = {
  ping(): Result<CmdResult<"ping">>;
  createCollection(collectionName: string): Result<CmdResult<"create-collection">>;
  listCollections(): Result<CmdResult<"list-collections">>;
  dropCollection(collectionName: string): Result<CmdResult<"drop-collection">>;
  getRecord(collectionName: string, key: string): Result<CmdResult<"get">>;
  putRecord(collectionName: string, key: string, value: JsonValue): Result<CmdResult<"put">>;
  deleteRecord(collectionName: string, key: string): Result<CmdResult<"delete">>;
  listRecords(collectionName: string, options?: ListRecordOptions): Result<CmdResult<"list">>;
};

const collectionNotFound = (collectionName: string): ErrorBody => {
  return { code: "COLLECTION_NOT_FOUND", message: `Collection "${collectionName}" not found` };
};

const keyNotFound = (key: string): ErrorBody => {
  return { code: "NOT_FOUND", message: `Key "${key}" not found` };
};

export const createEngine = (): Engine => {
  const collections = new Map<string, Map<string, JsonValue>>();
  return {
    ping() {
      return { ok: true, result: "pong" };
    },
    createCollection(collectionName) {
      if (collections.has(collectionName)) {
        return { ok: false, error:
          { code: "COLLECTION_EXISTS", message: `Collection "${collectionName}" already exists` } };
      }
      collections.set(collectionName, new Map());
      return { ok: true, result: null };
    },
    listCollections() {
      return { ok: true, result: [...collections.keys()].sort() };
    },
    dropCollection(collectionName) {
      if (!collections.has(collectionName)) {
        const error = collectionNotFound(collectionName);
        return { ok: false, error };
      }
      collections.delete(collectionName);
      return { ok: true, result: null };
    },
    getRecord(collectionName, key) {
      const collection = collections.get(collectionName);
      if (collection === undefined) {
        const error = collectionNotFound(collectionName);
        return { ok: false, error };
      }
      const record = collection.get(key);
      if (record === undefined) {
        const error = keyNotFound(key);
        return { ok: false, error };
      }
      return { ok: true, result: record };
    },
    putRecord(collectionName, key, value) {
      const collection = collections.get(collectionName);
      if (collection === undefined) {
        const error = collectionNotFound(collectionName);
        return { ok: false, error };
      }
      const created = !collection.has(key);
      collection.set(key, value);
      return { ok: true, result: { created } };
    },
    deleteRecord(collectionName, key) {
      const collection = collections.get(collectionName);
      if (collection === undefined) {
        const error = collectionNotFound(collectionName);
        return { ok: false, error };
      }
      if (!collection.has(key)) {
        const error = keyNotFound(key);
        return { ok: false, error };
      }
      collection.delete(key);
      return { ok: true, result: null };
    },
    listRecords(collectionName, options) {
      const collection = collections.get(collectionName);
      if (collection === undefined) {
        const error = collectionNotFound(collectionName);
        return { ok: false, error };
      }
      const records = [...collection].map(([key, value]) => ({ key, value }));

      const beginsWith = options?.condition?.beginsWith;
      const gt = options?.condition?.gt;
      const lt = options?.condition?.lt;
      const isDesc = options?.order === "desc";
      const after = options?.lastEvaluatedKey;
      const limit = options?.limit ?? DEFAULT_LIST_LIMIT;

      const matching = records.filter(r => (beginsWith === undefined || r.key.startsWith(beginsWith))
        && (gt === undefined || r.key > gt)
        && (lt === undefined || r.key < lt)
        && (after === undefined || (isDesc ? r.key < after : r.key > after)));
      matching.sort((a, b) => (a.key < b.key ? -1 : 1));
      if (isDesc) {
        matching.reverse();
      }

      const items = matching.slice(0, limit);
      if (matching.length <= limit) {
        return { ok: true, result: { items } };
      }
      return { ok: true, result: { items, lastEvaluatedKey: items.at(-1)?.key } };
    },
  };
};
