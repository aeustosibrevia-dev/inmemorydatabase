import type { ErrorCode } from "@aeustosibrevia/inmemory-db-protocol";
import { describe, expect, it } from "vitest";
import { createEngine } from "../src/engine.js";

const COLLECTION_NAME = "test";

const LIST_FIXTURE_KEYS = ["a", "ab", "abc", "b", "c"];

const LIST_OPTIONS_CASES = [
  {
    title: "keys that begin with prefix",
    options: { condition: { beginsWith: "a" } },
    expectedKeys: ["a", "ab", "abc"],
  },
  {
    title: "keys greater than gt, without gt itself",
    options: { condition: { gt: "ab" } },
    expectedKeys: ["abc", "b", "c"],
  },
  {
    title: "keys less than lt, without lt itself",
    options: { condition: { lt: "b" } },
    expectedKeys: ["a", "ab", "abc"],
  },
  {
    title: "keys between gt and lt",
    options: { condition: { gt: "a", lt: "c" } },
    expectedKeys: ["ab", "abc", "b"],
  },
  {
    title: "keys that begin with prefix in desc order",
    options: { condition: { beginsWith: "a" }, order: "desc" },
    expectedKeys: ["abc", "ab", "a"],
  },
  {
    title: "keys that begin with prefix after lastEvaluatedKey",
    options: { condition: { beginsWith: "a" }, lastEvaluatedKey: "a" },
    expectedKeys: ["ab", "abc"],
  },
  {
    title: "keys that begin with prefix below lastEvaluatedKey in desc order",
    options: { condition: { beginsWith: "a" }, order: "desc", lastEvaluatedKey: "abc" },
    expectedKeys: ["ab", "a"],
  },
  {
    title: "keys between gt and lt after lastEvaluatedKey",
    options: { condition: { gt: "a", lt: "c" }, lastEvaluatedKey: "ab" },
    expectedKeys: ["abc", "b"],
  },
  {
    title: "keys between gt and lt below lastEvaluatedKey in desc order",
    options: { condition: { gt: "a", lt: "c" }, order: "desc", lastEvaluatedKey: "b" },
    expectedKeys: ["abc", "ab"],
  },
] as const;

const LIST_ORDERS = [{ order: "asc" }, { order: "desc" }] as const;

const PAGING_ITEM_COUNT = 25;
const PAGING_LIMIT = 10;
const PAGING_EXPECTED_PAGES = Math.ceil(PAGING_ITEM_COUNT / PAGING_LIMIT);

const keyAt = (index: number) => `key-${String(index).padStart(4, "0")}`;

const createTestEngine = () => {
  const engine = createEngine();
  engine.createCollection(COLLECTION_NAME);
  return engine;
};

const createFilledEngine = (count: number) => {
  const engine = createTestEngine();
  for (let index = 0; index < count; index++) {
    engine.put(COLLECTION_NAME, keyAt(index), index);
  }
  return engine;
};

const itemsInRange = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, offset) => ({ key: keyAt(from + offset), value: from + offset }));

const failure = (errorCode: ErrorCode) => ({ status: "err", errorCode, errorMessage: expect.any(String) });

describe("engine", () => {
  describe("ping", () => {
    it("answers pong", () => {
      const engine = createEngine();

      expect(engine.ping()).toStrictEqual({ status: "ok", value: "pong" });
    });
  });

  describe("creating collection", () => {
    it("creates new collection", () => {
      const engine = createEngine();

      expect(engine.createCollection(COLLECTION_NAME)).toStrictEqual({ status: "ok", value: null });
      expect(engine.listCollections()).toStrictEqual({ status: "ok", value: [COLLECTION_NAME] });
    });

    it("fails with COLLECTION_EXISTS when name is taken", () => {
      const engine = createTestEngine();

      expect(engine.createCollection(COLLECTION_NAME)).toStrictEqual(failure("COLLECTION_EXISTS"));
    });
  });

  describe("listing collections", () => {
    it("returns empty list when there are no collections", () => {
      const engine = createEngine();

      expect(engine.listCollections()).toStrictEqual({ status: "ok", value: [] });
    });

    it("returns names sorted ascending", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.createCollection("cars");

      expect(engine.listCollections()).toStrictEqual({ status: "ok", value: ["cars", "users"] });
    });
  });

  describe("dropping collection", () => {
    it("removes collection and keeps others", () => {
      const engine = createTestEngine();
      engine.createCollection("other");

      expect(engine.dropCollection(COLLECTION_NAME)).toStrictEqual({ status: "ok", value: null });
      expect(engine.listCollections()).toStrictEqual({ status: "ok", value: ["other"] });
    });

    it("forgets data, so collection created again with same name is empty", () => {
      const engine = createFilledEngine(3);

      engine.dropCollection(COLLECTION_NAME);
      engine.createCollection(COLLECTION_NAME);

      expect(engine.list(COLLECTION_NAME)).toStrictEqual({ status: "ok", value: { items: [] } });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.dropCollection(COLLECTION_NAME)).toStrictEqual(failure("COLLECTION_NOT_FOUND"));
    });
  });

  describe("putting value", () => {
    it("creates new key, reports created: true and stores value", () => {
      const engine = createTestEngine();

      expect(engine.put(COLLECTION_NAME, "ann", { age: 31 })).toStrictEqual({ status: "ok", value: { created: true } });
      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: { age: 31 } });
    });

    it("replaces value of existing key and reports created: false", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", { age: 31 });

      expect(engine.put(COLLECTION_NAME, "ann", { age: 32 })).toStrictEqual({ status: "ok", value: { created: false } });
      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: { age: 32 } });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.put(COLLECTION_NAME, "ann", { age: 31 })).toStrictEqual(failure("COLLECTION_NOT_FOUND"));
    });
  });

  describe("getting value", () => {
    it("returns value of existing key", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", { age: 31 });

      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: { age: 31 } });
    });

    it("returns null value as success, not as missing key", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", null);

      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: null });
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const engine = createTestEngine();

      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual(failure("NOT_FOUND"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual(failure("COLLECTION_NOT_FOUND"));
    });
  });

  describe("deleting key", () => {
    it("removes existing key", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", { age: 31 });

      expect(engine.delete(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: null });
      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual(failure("NOT_FOUND"));
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const engine = createTestEngine();

      expect(engine.delete(COLLECTION_NAME, "ann")).toStrictEqual(failure("NOT_FOUND"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.delete(COLLECTION_NAME, "ann")).toStrictEqual(failure("COLLECTION_NOT_FOUND"));
    });
  });

  describe("listing items", () => {
    it("returns no items for empty collection", () => {
      const engine = createTestEngine();

      expect(engine.list(COLLECTION_NAME)).toStrictEqual({ status: "ok", value: { items: [] } });
    });

    it("returns items sorted by key", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "kim", 3);
      engine.put(COLLECTION_NAME, "ann", 1);
      engine.put(COLLECTION_NAME, "bob", 2);

      expect(engine.list(COLLECTION_NAME)).toStrictEqual({
        status: "ok",
        value: {
          items: [
            { key: "ann", value: 1 },
            { key: "bob", value: 2 },
            { key: "kim", value: 3 },
          ],
        },
      });
    });

    it("returns items in reverse order for desc", () => {
      const engine = createFilledEngine(3);

      expect(engine.list(COLLECTION_NAME, { order: "desc" })).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(0, 3).reverse() },
      });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.list(COLLECTION_NAME)).toStrictEqual(failure("COLLECTION_NOT_FOUND"));
    });

    it.each(LIST_OPTIONS_CASES)("returns only $title", ({ options, expectedKeys }) => {
      const engine = createTestEngine();
      for (const key of LIST_FIXTURE_KEYS) {
        engine.put(COLLECTION_NAME, key, 1);
      }

      expect(engine.list(COLLECTION_NAME, options)).toStrictEqual({
        status: "ok",
        value: { items: expectedKeys.map(key => ({ key, value: 1 })) },
      });
    });

    it("returns 100 items and lastEvaluatedKey when limit is not set", () => {
      const engine = createFilledEngine(101);

      expect(engine.list(COLLECTION_NAME)).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(0, 100), lastEvaluatedKey: keyAt(99) },
      });
    });

    it("returns 1000 items and lastEvaluatedKey with maximum limit", () => {
      const engine = createFilledEngine(1001);

      expect(engine.list(COLLECTION_NAME, { limit: 1000 })).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(0, 1000), lastEvaluatedKey: keyAt(999) },
      });
    });

    it("omits lastEvaluatedKey when every item fits limit", () => {
      const engine = createFilledEngine(3);

      expect(engine.list(COLLECTION_NAME, { limit: 3 })).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(0, 3) },
      });
    });

    it("starts below lastEvaluatedKey in desc order", () => {
      const engine = createFilledEngine(5);

      expect(engine.list(COLLECTION_NAME, { order: "desc", lastEvaluatedKey: keyAt(2) })).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(0, 2).reverse() },
      });
    });

    it("starts after lastEvaluatedKey that no longer exists", () => {
      const engine = createFilledEngine(5);
      engine.delete(COLLECTION_NAME, keyAt(2));

      expect(engine.list(COLLECTION_NAME, { lastEvaluatedKey: keyAt(2) })).toStrictEqual({
        status: "ok",
        value: { items: itemsInRange(3, 5) },
      });
    });

    it.each(LIST_ORDERS)("pages through whole collection in $order order", ({ order }) => {
      const engine = createFilledEngine(PAGING_ITEM_COUNT);
      const keys: string[] = [];
      let lastEvaluatedKey: string | undefined = undefined;
      let pages = 0;

      do {
        const page = engine.list(COLLECTION_NAME, { order, limit: PAGING_LIMIT, lastEvaluatedKey });
        if (page.status === "err") {
          return expect.unreachable("list failed");
        }
        keys.push(...page.value.items.map(item => item.key));
        lastEvaluatedKey = page.value.lastEvaluatedKey;
        pages++;
      } while (lastEvaluatedKey !== undefined && pages <= PAGING_EXPECTED_PAGES);

      const expectedKeys = itemsInRange(0, PAGING_ITEM_COUNT).map(item => item.key);
      expect(keys).toStrictEqual(order === "asc" ? expectedKeys : expectedKeys.reverse());
      expect(pages).toBe(PAGING_EXPECTED_PAGES);
    });
  });

  describe("isolating stored values", () => {
    it("keeps stored value when caller changes object passed to put", () => {
      const engine = createTestEngine();
      const ann = { age: 31, tags: ["admin"] };
      engine.put(COLLECTION_NAME, "ann", ann);

      ann.age = 99;
      ann.tags.push("guest");

      expect(engine.get(COLLECTION_NAME, "ann")).toStrictEqual({ status: "ok", value: { age: 31, tags: ["admin"] } });
    });

    it("returns new copy of value on every get", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", { age: 31 });

      const first = engine.get(COLLECTION_NAME, "ann");
      const second = engine.get(COLLECTION_NAME, "ann");

      expect(first).toStrictEqual(second);
      expect(first.status === "ok" && first.value).not.toBe(second.status === "ok" && second.value);
    });

    it("returns new copy of value on every list", () => {
      const engine = createTestEngine();
      engine.put(COLLECTION_NAME, "ann", { age: 31 });

      const first = engine.list(COLLECTION_NAME);
      const second = engine.list(COLLECTION_NAME);

      expect(first).toStrictEqual(second);
      expect(first.status === "ok" && first.value.items[0]?.value)
        .not.toBe(second.status === "ok" && second.value.items[0]?.value);
    });
  });

  describe("names that exist on Object.prototype", () => {
    it("treats collection and key named __proto__ like any other", () => {
      const engine = createEngine();

      expect(engine.createCollection("__proto__")).toStrictEqual({ status: "ok", value: null });
      expect(engine.put("__proto__", "__proto__", { a: 1 })).toStrictEqual({ status: "ok", value: { created: true } });
      expect(engine.get("__proto__", "__proto__")).toStrictEqual({ status: "ok", value: { a: 1 } });
      expect(engine.listCollections()).toStrictEqual({ status: "ok", value: ["__proto__"] });
      expect(engine.list("__proto__")).toStrictEqual({
        status: "ok",
        value: { items: [{ key: "__proto__", value: { a: 1 } }] },
      });
    });

    it("does not find key toString in empty collection", () => {
      const engine = createTestEngine();

      expect(engine.get(COLLECTION_NAME, "toString")).toStrictEqual(failure("NOT_FOUND"));
    });
  });
});
