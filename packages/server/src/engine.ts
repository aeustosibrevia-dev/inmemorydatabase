import { DEFAULT_LIST_LIMIT } from "@aeustosibrevia/inmemory-db-protocol";
import type {
  CmdResult,
  Item,
  JsonValue,
  KeyCondition,
  ListCmdParams,
  ListOrder,
} from "@aeustosibrevia/inmemory-db-protocol";
import { err, ok } from "./result.js";
import type { ErrResult, Result } from "./result.js";

export type ListOptions = Omit<ListCmdParams, "name" | "collectionName">;

export type Engine = {
  ping(): Result<CmdResult<"ping">>;
  createCollection(collectionName: string): Result<CmdResult<"create-collection">>;
  listCollections(): Result<CmdResult<"list-collections">>;
  dropCollection(collectionName: string): Result<CmdResult<"drop-collection">>;
  get(collectionName: string, key: string): Result<CmdResult<"get">>;
  put(collectionName: string, key: string, value: JsonValue): Result<CmdResult<"put">>;
  delete(collectionName: string, key: string): Result<CmdResult<"delete">>;
  list(collectionName: string, options?: ListOptions): Result<CmdResult<"list">>;
};

type Collection = Map<string, JsonValue>;

const collectionExists = (collectionName: string): ErrResult =>
  err("COLLECTION_EXISTS", `Collection "${collectionName}" already exists`);

const collectionNotFound = (collectionName: string): ErrResult =>
  err("COLLECTION_NOT_FOUND", `Collection "${collectionName}" not found`);

const keyNotFound = (key: string): ErrResult =>
  err("NOT_FOUND", `Key "${key}" not found`);

const matchesCondition = (key: string, { beginsWith, gt, lt }: KeyCondition): boolean =>
  (beginsWith === undefined || key.startsWith(beginsWith))
  && (gt === undefined || key > gt)
  && (lt === undefined || key < lt);

const isPastCursor = (key: string, cursor: string | undefined, order: ListOrder): boolean =>
  cursor === undefined || (order === "desc" ? key < cursor : key > cursor);

const compareKeys = (a: string, b: string): number => {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
};

const byKey = (order: ListOrder) => (a: Item, b: Item): number =>
  (order === "desc" ? -1 : 1) * compareKeys(a.key, b.key);

const takePage = (items: readonly Item[], limit: number): CmdResult<"list"> => {
  const page = items.slice(0, limit).map(({ key, value }) => ({ key, value: structuredClone(value) }));
  const last = page.at(-1);
  if (last === undefined || items.length <= limit) {
    return { items: page };
  }
  return { items: page, lastEvaluatedKey: last.key };
};

export const createEngine = (): Engine => {
  const collections = new Map<string, Collection>();

  const withCollection = <T>(collectionName: string, run: (collection: Collection) => Result<T>): Result<T> => {
    const collection = collections.get(collectionName);
    return collection === undefined ? collectionNotFound(collectionName) : run(collection);
  };

  return {
    ping() {
      return ok("pong");
    },
    createCollection(collectionName) {
      if (collections.has(collectionName)) {
        return collectionExists(collectionName);
      }
      collections.set(collectionName, new Map());
      return ok(null);
    },
    listCollections() {
      return ok([...collections.keys()].sort());
    },
    dropCollection(collectionName) {
      return withCollection(collectionName, () => {
        collections.delete(collectionName);
        return ok(null);
      });
    },
    get(collectionName, key) {
      return withCollection(collectionName, (collection) => {
        const value = collection.get(key);
        return value === undefined ? keyNotFound(key) : ok(structuredClone(value));
      });
    },
    put(collectionName, key, value) {
      return withCollection(collectionName, (collection) => {
        const created = !collection.has(key);
        collection.set(key, structuredClone(value));
        return ok({ created });
      });
    },
    delete(collectionName, key) {
      return withCollection(collectionName, (collection) => {
        if (!collection.has(key)) {
          return keyNotFound(key);
        }
        collection.delete(key);
        return ok(null);
      });
    },
    list(collectionName, { condition = {}, order = "asc", limit = DEFAULT_LIST_LIMIT, lastEvaluatedKey } = {}) {
      return withCollection(collectionName, (collection) => {
        const matching = [...collection]
          .map(([key, value]) => ({ key, value }))
          .filter(item => matchesCondition(item.key, condition) && isPastCursor(item.key, lastEvaluatedKey, order))
          .sort(byKey(order));
        return ok(takePage(matching, limit));
      });
    },
  };
};
