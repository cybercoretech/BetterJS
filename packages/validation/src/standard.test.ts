import { describe, expect, expectTypeOf, it } from "vitest";
import {
  fromStandard,
  number,
  object,
  string,
  ValidationError,
  type StandardSchemaV1,
} from "./index.js";

describe("~standard (Standard Schema v1)", () => {
  it("identifies BetterJS as the vendor of spec version 1", () => {
    const props = string()["~standard"];
    expect(props.version).toBe(1);
    expect(props.vendor).toBe("betterjs");
  });

  it("returns the value and no issues for valid input", () => {
    const result = number()["~standard"].validate(42);
    expect(result).toEqual({ value: 42 });
    expect("issues" in result && result.issues).toBeFalsy();
  });

  it("returns every issue with its path for invalid input", () => {
    const user = object({ name: string(), age: number() });
    const result = user["~standard"].validate({ name: 1, age: "x" });
    expect(result).toEqual({
      issues: [
        { message: "expected string, got number", path: ["name"] },
        { message: 'expected number, got "x"', path: ["age"] },
      ],
    });
  });

  it("returns the transformed output", () => {
    const length = string().transform((s) => s.length);
    expect(length["~standard"].validate("four")).toEqual({ value: 4 });
  });

  it("is kept by optional, nullable and refine", () => {
    for (const v of [string().optional(), string().nullable(), string().refine(() => true)]) {
      expect(v["~standard"].vendor).toBe("betterjs");
    }
  });
});

// A hand-written schema that follows the spec, standing in for zod, valibot or arktype.
function evenNumber(): StandardSchemaV1<unknown, number> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) =>
        typeof value === "number" && value % 2 === 0
          ? { value }
          : { issues: [{ message: "expected an even number", path: [{ key: "n" }, 0] }] },
    },
  };
}

function asyncUpper(): StandardSchemaV1<unknown, string> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: async (value) =>
        typeof value === "string"
          ? { value: value.toUpperCase() }
          : { issues: [{ message: "expected string" }] },
    },
  };
}

describe("fromStandard", () => {
  it("safeParse returns ok with the schema's output", async () => {
    const result = await fromStandard(evenNumber()).safeParse(4);
    expect(result).toEqual({ ok: true, value: 4 });
  });

  it("safeParse returns err(ValidationError) with paths reduced to plain keys", async () => {
    const result = await fromStandard(evenNumber()).safeParse(3);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeInstanceOf(ValidationError);
    expect(result.error.issues).toEqual([{ message: "expected an even number", path: ["n", 0] }]);
  });

  it("uses an empty path when the schema gives none", async () => {
    const result = await fromStandard(asyncUpper()).safeParse(1);
    expect(!result.ok && result.error.issues).toEqual([{ message: "expected string", path: [] }]);
  });

  it("supports schemas that validate asynchronously", async () => {
    expect(await fromStandard(asyncUpper()).safeParse("hi")).toEqual({ ok: true, value: "HI" });
  });

  it("parse resolves with the value or rejects with ValidationError", async () => {
    await expect(fromStandard(evenNumber()).parse(2)).resolves.toBe(2);
    await expect(fromStandard(evenNumber()).parse(1)).rejects.toBeInstanceOf(ValidationError);
  });

  it("infers the output type from the schema", async () => {
    const user = fromStandard(object({ name: string(), age: number().optional() }));
    const result = await user.safeParse({});
    if (result.ok) expectTypeOf(result.value).toEqualTypeOf<{ name: string } & { age?: number }>();
    expectTypeOf(fromStandard(evenNumber()).parse).returns.resolves.toEqualTypeOf<number>();
  });

  it("round-trips a BetterJS validator", async () => {
    const user = fromStandard(object({ name: string() }));
    expect(await user.safeParse({ name: "Ada", extra: true })).toEqual({
      ok: true,
      value: { name: "Ada" },
    });
  });
});
