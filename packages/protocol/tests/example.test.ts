import { describe, expect, it } from "vitest";
import { CLIENT_MESSAGE_SCHEMA, SERVER_MESSAGE_SCHEMA } from "../src/index.js";

describe("CLIENT_MESSAGE_SCHEMA", () => {
  it.each([
    {
      title: "create-collection",
      message: { type: "cmd", id: "1", params: { name: "create-collection", collectionName: "users" } },
    },
    {
      title: "put with object value (ann)",
      message: { type: "cmd", id: "2", params: { name: "put", collectionName: "users", key: "ann", value: { age: 31 } } },
    },
    {
      title: "put with object value (bob)",
      message: { type: "cmd", id: "3", params: { name: "put", collectionName: "users", key: "bob", value: { age: 27 } } },
    },
    {
      title: "list of first page with limit",
      message: { type: "cmd", id: "4", params: { name: "list", collectionName: "users", limit: 1 } },
    },
    {
      title: "list of next page after lastEvaluatedKey",
      message: { type: "cmd", id: "5", params: { name: "list", collectionName: "users", limit: 1, lastEvaluatedKey: "ann" } },
    },
    {
      title: "get of key that does not exist",
      message: { type: "cmd", id: "6", params: { name: "get", collectionName: "users", key: "eve" } },
    },
  ])("accepts $title", ({ message }) => {
    expect(CLIENT_MESSAGE_SCHEMA.safeParse(message).success).toBe(true);
  });
});

describe("SERVER_MESSAGE_SCHEMA", () => {
  it.each([
    {
      title: "create-collection success with result null",
      message: { type: "cmd-result", id: "1", name: "create-collection", ok: true, result: null },
    },
    {
      title: "put success with created: true (ann)",
      message: { type: "cmd-result", id: "2", name: "put", ok: true, result: { created: true } },
    },
    {
      title: "put success with created: true (bob)",
      message: { type: "cmd-result", id: "3", name: "put", ok: true, result: { created: true } },
    },
    {
      title: "list page with lastEvaluatedKey (more items follow)",
      message: { type: "cmd-result", id: "4", name: "list", ok: true, result: { items: [{ key: "ann", value: { age: 31 } }], lastEvaluatedKey: "ann" } },
    },
    {
      title: "last list page without lastEvaluatedKey",
      message: { type: "cmd-result", id: "5", name: "list", ok: true, result: { items: [{ key: "bob", value: { age: 27 } }] } },
    },
    {
      title: "get failure with NOT_FOUND",
      message: { type: "cmd-result", id: "6", name: "get", ok: false, error: { code: "NOT_FOUND", message: "Key \"eve\" not found" } },
    },
    {
      title: "BAD_MESSAGE error with id null",
      message: { type: "error", id: null, error: { code: "BAD_MESSAGE", message: "Malformed JSON" } },
    },
  ])("accepts $title", ({ message }) => {
    expect(SERVER_MESSAGE_SCHEMA.safeParse(message).success).toBe(true);
  });
});
