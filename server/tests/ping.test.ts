import { describe, it, expect } from "vitest";
import { ping } from "../src/ping";

describe("ping", () => {
    it("returns pong", () => {
        expect(ping()).toBe("pong");
    });
});
