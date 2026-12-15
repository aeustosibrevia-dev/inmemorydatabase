import { createEngine } from "../src/engine.js";
import { describe, it, expect } from "vitest";

describe("createEngine function", () => {
  it("ping", () => {
    const engine = createEngine();

    expect(engine.ping()).toEqual({ ok: true, result: "pong" });
  });

  it("createCollection successfully", () => {
    const engine = createEngine();

    expect(engine.createCollection("users")).toEqual({ ok: true, result: null });
  });

  it("createCollection with COLLECTION_EXISTS error", () => {
    const engine = createEngine();
    engine.createCollection("cars");

    expect(engine.createCollection("cars")).toEqual({
      ok: false,
      error: { code: "COLLECTION_EXISTS", message: `Collection "cars" already exists` },
    });
  });

  it("listCollections empty successfully", () => {
    const engine = createEngine();

    expect(engine.listCollections()).toEqual({ ok: true, result: [] });
  });

  it("listCollections successfully", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.createCollection("cars");

    expect(engine.listCollections()).toEqual({ ok: true, result: ["cars", "users"] });
  });
  it("dropCollection successfully", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.createCollection("cars");

    expect(engine.dropCollection("users")).toEqual({ ok: true, result: null });
    expect(engine.listCollections()).toEqual({ ok: true, result: ["cars"] });
  });
  it("dropCollection with COLLECTION_NOT_FOUND error", () => {
    const engine = createEngine();
    engine.createCollection("users");

    expect(engine.dropCollection("cars")).toEqual({ ok: false, error: { code: "COLLECTION_NOT_FOUND", message: `Collection "cars" not found` } });
  });
  it("putRecord with { created: true }", () => {
    const engine = createEngine();
    engine.createCollection("users");

    expect(engine.putRecord("users", "Andrii", { age: 20 })).toEqual({ ok: true, result: { created: true } });
  });
  it("putRecord with { created: false }, getRecord returns new value", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.putRecord("users", "Andrii", { age: 20 });

    expect(engine.putRecord("users", "Andrii", { age: 27 })).toEqual({ ok: true, result: { created: false } });
    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: true, result: { age: 27 } });
  });
  it("putRecord with COLLECTION_NOT_FOUND error", () => {
    const engine = createEngine();

    expect(engine.putRecord("users", "Andrii", { age: 20 })).toEqual({ ok: false, error: { code: "COLLECTION_NOT_FOUND", message: `Collection "users" not found` } });
  });
  it("getRecord with existing key", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.putRecord("users", "Andrii", { age: 20 });

    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: true, result: { age: 20 } });
  });
  it("getRecord with result null", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.putRecord("users", "Andrii", null);

    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: true, result: null });
  });
  it("getRecord with not existing key", () => {
    const engine = createEngine();
    engine.createCollection("users");

    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: false, error: { code: "NOT_FOUND", message: `Key "Andrii" not found` } });
  });
  it("getRecord with not existing collection", () => {
    const engine = createEngine();

    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: false, error: { code: "COLLECTION_NOT_FOUND", message: `Collection "users" not found` } });
  });
  it("deleteRecord with existing key", () => {
    const engine = createEngine();
    engine.createCollection("users");
    engine.putRecord("users", "Andrii", { age: 20 });

    expect(engine.deleteRecord("users", "Andrii")).toEqual({ ok: true, result: null });
    expect(engine.getRecord("users", "Andrii")).toEqual({ ok: false, error: { code: "NOT_FOUND", message: `Key "Andrii" not found` } });
  });
  it("deleteRecord with not existing key", () => {
    const engine = createEngine();
    engine.createCollection("users");

    expect(engine.deleteRecord("users", "Andrii")).toEqual({ ok: false, error: { code: "NOT_FOUND", message: `Key "Andrii" not found` } });
  });
  it("deleteRecord with not existing collection", () => {
    const engine = createEngine();

    expect(engine.deleteRecord("users", "Andrii")).toEqual({ ok: false, error: { code: "COLLECTION_NOT_FOUND", message: `Collection "users" not found` } });
  });
});
