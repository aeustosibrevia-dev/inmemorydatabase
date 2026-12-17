import { describe, expect, it } from "vitest";
import { createEngine } from "../src/engine.js";

const LIST_CONDITION_CASES = [
  { title: "keys that begin with prefix", condition: { beginsWith: "a" }, expectedKeys: ["a", "ab"] },
  { title: "keys greater than gt, without gt itself", condition: { gt: "ab" }, expectedKeys: ["b", "c"] },
  { title: "keys less than lt, without lt itself", condition: { lt: "b" }, expectedKeys: ["a", "ab"] },
  { title: "keys between gt and lt", condition: { gt: "a", lt: "c" }, expectedKeys: ["ab", "b"] },
];

const LIST_ORDERS = [{ order: "asc" }, { order: "desc" }] as const;

const keyAt = (index: number) => `key-${String(index).padStart(4, "0")}`;

const createFilledEngine = (count: number) => {
  const engine = createEngine();
  engine.createCollection("test");
  for (let index = 0; index < count; index++) {
    engine.putRecord("test", keyAt(index), index);
  }
  return engine;
};

const itemsInRange = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, offset) => ({ key: keyAt(from + offset), value: from + offset }));

const collectionNotFound = (collectionName: string) => ({
  ok: false,
  error: { code: "COLLECTION_NOT_FOUND", message: `Collection "${collectionName}" not found` },
});

const keyNotFound = (key: string) => ({
  ok: false,
  error: { code: "NOT_FOUND", message: `Key "${key}" not found` },
});

describe("engine", () => {
  describe("ping", () => {
    it("answers pong", () => {
      const engine = createEngine();

      expect(engine.ping()).toEqual({ ok: true, result: "pong" });
    });
  });

  describe("creating collection", () => {
    it("creates new collection", () => {
      const engine = createEngine();

      expect(engine.createCollection("users")).toEqual({ ok: true, result: null });
      expect(engine.listCollections()).toEqual({ ok: true, result: ["users"] });
    });

    it("fails with COLLECTION_EXISTS when name is taken", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.createCollection("users")).toEqual({
        ok: false,
        error: { code: "COLLECTION_EXISTS", message: `Collection "users" already exists` },
      });
    });
  });

  describe("listing collections", () => {
    it("returns empty list when there are no collections", () => {
      const engine = createEngine();

      expect(engine.listCollections()).toEqual({ ok: true, result: [] });
    });

    it("returns names sorted ascending", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.createCollection("cars");

      expect(engine.listCollections()).toEqual({ ok: true, result: ["cars", "users"] });
    });
  });

  describe("dropping collection", () => {
    it("removes collection and keeps others", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.createCollection("cars");

      expect(engine.dropCollection("users")).toEqual({ ok: true, result: null });
      expect(engine.listCollections()).toEqual({ ok: true, result: ["cars"] });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.dropCollection("users")).toEqual(collectionNotFound("users"));
    });
  });

  describe("putting record", () => {
    it("creates new key and reports created: true", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.putRecord("users", "ann", { age: 31 })).toEqual({ ok: true, result: { created: true } });
    });

    it("replaces value of existing key and reports created: false", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.putRecord("users", "ann", { age: 31 });

      expect(engine.putRecord("users", "ann", { age: 32 })).toEqual({ ok: true, result: { created: false } });
      expect(engine.getRecord("users", "ann")).toEqual({ ok: true, result: { age: 32 } });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.putRecord("users", "ann", { age: 31 })).toEqual(collectionNotFound("users"));
    });
  });

  describe("getting record", () => {
    it("returns value of existing key", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.putRecord("users", "ann", { age: 31 });

      expect(engine.getRecord("users", "ann")).toEqual({ ok: true, result: { age: 31 } });
    });

    it("returns null value as success, not as missing key", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.putRecord("users", "ann", null);

      expect(engine.getRecord("users", "ann")).toEqual({ ok: true, result: null });
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.getRecord("users", "ann")).toEqual(keyNotFound("ann"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.getRecord("users", "ann")).toEqual(collectionNotFound("users"));
    });
  });

  describe("deleting record", () => {
    it("removes existing key", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.putRecord("users", "ann", { age: 31 });

      expect(engine.deleteRecord("users", "ann")).toEqual({ ok: true, result: null });
      expect(engine.getRecord("users", "ann")).toEqual(keyNotFound("ann"));
    });

    it("fails with NOT_FOUND when key is missing", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.deleteRecord("users", "ann")).toEqual(keyNotFound("ann"));
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.deleteRecord("users", "ann")).toEqual(collectionNotFound("users"));
    });
  });

  describe("listing records", () => {
    it("returns no items for empty collection", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.listRecords("users")).toStrictEqual({ ok: true, result: { items: [] } });
    });

    it("returns items sorted by key", () => {
      const engine = createEngine();
      engine.createCollection("users");
      engine.putRecord("users", "kim", 3);
      engine.putRecord("users", "ann", 1);
      engine.putRecord("users", "bob", 2);

      expect(engine.listRecords("users")).toEqual({
        ok: true,
        result: {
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

      expect(engine.listRecords("test", { order: "desc" })).toEqual({
        ok: true,
        result: { items: itemsInRange(0, 3).reverse() },
      });
    });

    it("fails with COLLECTION_NOT_FOUND when collection is missing", () => {
      const engine = createEngine();

      expect(engine.listRecords("users")).toEqual(collectionNotFound("users"));
    });

    it.each(LIST_CONDITION_CASES)("returns only $title", ({ condition, expectedKeys }) => {
      const engine = createEngine();
      engine.createCollection("test");
      engine.putRecord("test", "a", 1);
      engine.putRecord("test", "ab", 1);
      engine.putRecord("test", "b", 1);
      engine.putRecord("test", "c", 1);

      expect(engine.listRecords("test", { condition })).toEqual({
        ok: true,
        result: { items: expectedKeys.map(key => ({ key, value: 1 })) },
      });
    });

    it("returns 100 items and lastEvaluatedKey when limit is not set", () => {
      const engine = createFilledEngine(101);

      expect(engine.listRecords("test")).toStrictEqual({
        ok: true,
        result: { items: itemsInRange(0, 100), lastEvaluatedKey: keyAt(99) },
      });
    });

    it("returns 1000 items and lastEvaluatedKey with maximum limit", () => {
      const engine = createFilledEngine(1001);

      expect(engine.listRecords("test", { limit: 1000 })).toStrictEqual({
        ok: true,
        result: { items: itemsInRange(0, 1000), lastEvaluatedKey: keyAt(999) },
      });
    });

    it("omits lastEvaluatedKey when every item fits limit", () => {
      const engine = createFilledEngine(3);

      expect(engine.listRecords("test", { limit: 3 })).toStrictEqual({
        ok: true,
        result: { items: itemsInRange(0, 3) },
      });
    });

    it("starts below lastEvaluatedKey in desc order", () => {
      const engine = createFilledEngine(5);

      expect(engine.listRecords("test", { order: "desc", lastEvaluatedKey: keyAt(2) })).toStrictEqual({
        ok: true,
        result: { items: itemsInRange(0, 2).reverse() },
      });
    });

    it("starts after lastEvaluatedKey that no longer exists", () => {
      const engine = createFilledEngine(5);
      engine.deleteRecord("test", keyAt(2));

      expect(engine.listRecords("test", { lastEvaluatedKey: keyAt(2) })).toStrictEqual({
        ok: true,
        result: { items: itemsInRange(3, 5) },
      });
    });

    it.each(LIST_ORDERS)("pages through whole collection in $order order", ({ order }) => {
      const engine = createFilledEngine(25);
      const keys: string[] = [];
      let lastEvaluatedKey: string | undefined = undefined;
      let pages = 0;

      do {
        const page = engine.listRecords("test", { order, limit: 10, lastEvaluatedKey });
        if (!page.ok) {
          return expect.unreachable("listRecords failed");
        }
        keys.push(...page.result.items.map(item => item.key));
        lastEvaluatedKey = page.result.lastEvaluatedKey;
        pages++;
      } while (lastEvaluatedKey !== undefined && pages < 10);

      const expectedKeys = itemsInRange(0, 25).map(item => item.key);
      expect(keys).toEqual(order === "asc" ? expectedKeys : expectedKeys.reverse());
      expect(pages).toBe(3);
    });
  });

  describe("names that exist on Object.prototype", () => {
    it("treats collection and key named __proto__ like any other", () => {
      const engine = createEngine();

      expect(engine.createCollection("__proto__")).toEqual({ ok: true, result: null });
      expect(engine.putRecord("__proto__", "__proto__", { a: 1 })).toEqual({ ok: true, result: { created: true } });
      expect(engine.getRecord("__proto__", "__proto__")).toEqual({ ok: true, result: { a: 1 } });
      expect(engine.listCollections()).toEqual({ ok: true, result: ["__proto__"] });
      expect(engine.listRecords("__proto__")).toEqual({
        ok: true,
        result: { items: [{ key: "__proto__", value: { a: 1 } }] },
      });
    });

    it("does not find key toString in empty collection", () => {
      const engine = createEngine();
      engine.createCollection("users");

      expect(engine.getRecord("users", "toString")).toEqual(keyNotFound("toString"));
    });
  });
});
