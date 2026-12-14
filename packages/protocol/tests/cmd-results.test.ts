import { describe, expect, it } from "vitest";
import { SERVER_MESSAGE_SCHEMA } from "../src/index.js";

describe("SERVER_MESSAGE_SCHEMA", () => {
  it.each([
    {
      title: "ping success with result pong",
      message: { type: "cmd-result", id: "1", name: "ping", ok: true, result: "pong" },
    },
    {
      title: "create-collection success with result null",
      message: { type: "cmd-result", id: "1", name: "create-collection", ok: true, result: null },
    },
    {
      title: "drop-collection success with result null",
      message: { type: "cmd-result", id: "1", name: "drop-collection", ok: true, result: null },
    },
    {
      title: "list-collections success with sorted names",
      message: { type: "cmd-result", id: "1", name: "list-collections", ok: true, result: ["orders", "users"] },
    },
    {
      title: "list-collections success with no names",
      message: { type: "cmd-result", id: "1", name: "list-collections", ok: true, result: [] },
    },
    {
      title: "get success with object value",
      message: { type: "cmd-result", id: "1", name: "get", ok: true, result: { age: 31 } },
    },
    {
      title: "get success with null value",
      message: { type: "cmd-result", id: "1", name: "get", ok: true, result: null },
    },
    {
      title: "put success with created: false",
      message: { type: "cmd-result", id: "1", name: "put", ok: true, result: { created: false } },
    },
    {
      title: "delete success with result null",
      message: { type: "cmd-result", id: "1", name: "delete", ok: true, result: null },
    },
    {
      title: "list success with no items",
      message: { type: "cmd-result", id: "1", name: "list", ok: true, result: { items: [] } },
    },
    {
      title: "list success with lastEvaluatedKey equal to last item key",
      message: {
        type: "cmd-result",
        id: "1",
        name: "list",
        ok: true,
        result: { items: [{ key: "ann", value: 1 }, { key: "bob", value: 2 }], lastEvaluatedKey: "bob" },
      },
    },
    {
      title: "create-collection failure with COLLECTION_EXISTS",
      message: { type: "cmd-result", id: "1", name: "create-collection", ok: false, error: { code: "COLLECTION_EXISTS", message: "Collection exists" } },
    },
    {
      title: "put failure with COLLECTION_NOT_FOUND",
      message: { type: "cmd-result", id: "1", name: "put", ok: false, error: { code: "COLLECTION_NOT_FOUND", message: "Collection not found" } },
    },
    {
      title: "delete failure with NOT_FOUND",
      message: { type: "cmd-result", id: "1", name: "delete", ok: false, error: { code: "NOT_FOUND", message: "Key not found" } },
    },
    {
      title: "list failure with INTERNAL",
      message: { type: "cmd-result", id: "1", name: "list", ok: false, error: { code: "INTERNAL", message: "Internal error" } },
    },
    {
      title: "BAD_MESSAGE error with string id",
      message: { type: "error", id: "1", error: { code: "BAD_MESSAGE", message: "Invalid params" } },
    },
  ])("accepts $title", ({ message }) => {
    expect(SERVER_MESSAGE_SCHEMA.safeParse(message).success).toBe(true);
  });

  it.each([
    {
      title: "put success with create-collection result",
      message: { type: "cmd-result", id: "1", name: "put", ok: true, result: null },
    },
    {
      title: "ping success with create-collection result",
      message: { type: "cmd-result", id: "1", name: "ping", ok: true, result: null },
    },
    {
      title: "create-collection success with ping result",
      message: { type: "cmd-result", id: "1", name: "create-collection", ok: true, result: "pong" },
    },
    {
      title: "list-collections success with put result",
      message: { type: "cmd-result", id: "1", name: "list-collections", ok: true, result: { created: true } },
    },
    {
      title: "list success with list-collections result",
      message: { type: "cmd-result", id: "1", name: "list", ok: true, result: ["users"] },
    },
    {
      title: "list-collections success with unsorted names",
      message: { type: "cmd-result", id: "1", name: "list-collections", ok: true, result: ["users", "orders"] },
    },
    {
      title: "list-collections success with duplicate names",
      message: { type: "cmd-result", id: "1", name: "list-collections", ok: true, result: ["users", "users"] },
    },
    {
      title: "list success with lastEvaluatedKey not equal to last item key",
      message: {
        type: "cmd-result",
        id: "1",
        name: "list",
        ok: true,
        result: { items: [{ key: "ann", value: 1 }, { key: "bob", value: 2 }], lastEvaluatedKey: "ann" },
      },
    },
    {
      title: "list success with lastEvaluatedKey and no items",
      message: { type: "cmd-result", id: "1", name: "list", ok: true, result: { items: [], lastEvaluatedKey: "ann" } },
    },
    {
      title: "put success without result",
      message: { type: "cmd-result", id: "1", name: "put", ok: true },
    },
    {
      title: "put failure with result instead of error",
      message: { type: "cmd-result", id: "1", name: "put", ok: false, result: { created: true } },
    },
    {
      title: "failure with unknown error code",
      message: { type: "cmd-result", id: "1", name: "get", ok: false, error: { code: "OOPS", message: "Oops" } },
    },
    {
      title: "cmd-result with unknown cmd name",
      message: { type: "cmd-result", id: "1", name: "rename", ok: true, result: null },
    },
    {
      title: "cmd-result with unknown field",
      message: { type: "cmd-result", id: "1", name: "ping", ok: true, result: "pong", extra: 1 },
    },
    {
      title: "error with empty id",
      message: { type: "error", id: "", error: { code: "BAD_MESSAGE", message: "Malformed JSON" } },
    },
    {
      title: "error without message",
      message: { type: "error", id: null, error: { code: "BAD_MESSAGE" } },
    },
  ])("rejects $title", ({ message }) => {
    expect(SERVER_MESSAGE_SCHEMA.safeParse(message).success).toBe(false);
  });
});
