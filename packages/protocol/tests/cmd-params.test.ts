import { describe, expect, it } from "vitest";
import { CMD_PARAMS_SCHEMA } from "../src/index.js";

describe("CMD_PARAMS_SCHEMA", () => {
  it.each([
    {
      title: "ping",
      params: { name: "ping" },
    },
    {
      title: "create-collection",
      params: { name: "create-collection", collectionName: "users" },
    },
    {
      title: "drop-collection",
      params: { name: "drop-collection", collectionName: "users" },
    },
    {
      title: "list-collections",
      params: { name: "list-collections" },
    },
    {
      title: "get",
      params: { name: "get", collectionName: "users", key: "ann" },
    },
    {
      title: "put with object value",
      params: { name: "put", collectionName: "users", key: "ann", value: { age: 31 } },
    },
    {
      title: "put with null value",
      params: { name: "put", collectionName: "users", key: "ann", value: null },
    },
    {
      title: "put with array value",
      params: { name: "put", collectionName: "users", key: "ann", value: [1, "two", false] },
    },
    {
      title: "put with string value",
      params: { name: "put", collectionName: "users", key: "ann", value: "hello" },
    },
    {
      title: "put with number value",
      params: { name: "put", collectionName: "users", key: "ann", value: 42 },
    },
    {
      title: "delete",
      params: { name: "delete", collectionName: "users", key: "ann" },
    },
    {
      title: "list with only collectionName",
      params: { name: "list", collectionName: "users" },
    },
    {
      title: "list with every optional param",
      params: {
        name: "list",
        collectionName: "users",
        condition: { beginsWith: "a", gt: "a", lt: "z" },
        order: "desc",
        limit: 10,
        lastEvaluatedKey: "ann",
      },
    },
    {
      title: "list with minimum limit",
      params: { name: "list", collectionName: "users", limit: 1 },
    },
    {
      title: "list with maximum limit",
      params: { name: "list", collectionName: "users", limit: 1000 },
    },
    {
      title: "list with empty condition",
      params: { name: "list", collectionName: "users", condition: {} },
    },
  ])("accepts $title", ({ params }) => {
    expect(CMD_PARAMS_SCHEMA.safeParse(params).success).toBe(true);
  });

  it.each([
    {
      title: "unknown cmd name",
      params: { name: "rename" },
    },
    {
      title: "params without name",
      params: { collectionName: "users" },
    },
    {
      title: "ping with unknown field",
      params: { name: "ping", foo: 1 },
    },
    {
      title: "create-collection without collectionName",
      params: { name: "create-collection" },
    },
    {
      title: "create-collection with empty collectionName",
      params: { name: "create-collection", collectionName: "" },
    },
    {
      title: "create-collection with number collectionName",
      params: { name: "create-collection", collectionName: 5 },
    },
    {
      title: "drop-collection without collectionName",
      params: { name: "drop-collection" },
    },
    {
      title: "list-collections with unknown field",
      params: { name: "list-collections", collectionName: "users" },
    },
    {
      title: "get without key",
      params: { name: "get", collectionName: "users" },
    },
    {
      title: "get with empty key",
      params: { name: "get", collectionName: "users", key: "" },
    },
    {
      title: "put without value",
      params: { name: "put", collectionName: "users", key: "ann" },
    },
    {
      title: "put with NaN value",
      params: { name: "put", collectionName: "users", key: "ann", value: NaN },
    },
    {
      title: "delete without key",
      params: { name: "delete", collectionName: "users" },
    },
    {
      title: "list with limit 0",
      params: { name: "list", collectionName: "users", limit: 0 },
    },
    {
      title: "list with limit 1001",
      params: { name: "list", collectionName: "users", limit: 1001 },
    },
    {
      title: "list with fractional limit",
      params: { name: "list", collectionName: "users", limit: 1.5 },
    },
    {
      title: "list with string limit",
      params: { name: "list", collectionName: "users", limit: "10" },
    },
    {
      title: "list with unknown order",
      params: { name: "list", collectionName: "users", order: "up" },
    },
    {
      title: "list with unknown condition field",
      params: { name: "list", collectionName: "users", condition: { eq: "a" } },
    },
    {
      title: "list with empty lastEvaluatedKey",
      params: { name: "list", collectionName: "users", lastEvaluatedKey: "" },
    },
  ])("rejects $title", ({ params }) => {
    expect(CMD_PARAMS_SCHEMA.safeParse(params).success).toBe(false);
  });
});
