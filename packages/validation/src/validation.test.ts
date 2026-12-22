import { describe, expect, it } from "vitest";
import {
  array,
  boolean,
  literal,
  number,
  object,
  string,
  union,
  unknown,
  ValidationError,
  type Infer,
} from "./index.js";

describe("primitives", () => {
  it("accepts strings and rejects everything else", () => {
    expect(string().parse("hi")).toBe("hi");
    expect(string().safeParse(1).ok).toBe(false);
    expect(string().safeParse(null).ok).toBe(false);
    expect(string().safeParse(undefined).ok).toBe(false);
  });

  it("accepts finite numbers only", () => {
    expect(number().parse(3.5)).toBe(3.5);
    expect(number().safeParse(Number.NaN).ok).toBe(false);
    expect(number().safeParse(Number.POSITIVE_INFINITY).ok).toBe(false);
    expect(number().safeParse("3").ok).toBe(false);
  });

  it("accepts booleans", () => {
    expect(boolean().parse(false)).toBe(false);
    expect(boolean().safeParse("true").ok).toBe(false);
  });

  it("names the wrong value in string and boolean messages", () => {
    const cases: [ReturnType<typeof string> | ReturnType<typeof boolean>, unknown, string][] = [
      [string(), 7, "expected string, got 7"],
      [string(), true, "expected string, got true"],
      [boolean(), "yes", 'expected boolean, got "yes"'],
      [boolean(), 7, "expected boolean, got 7"],
      [string(), null, "expected string, got null"],
      [string(), [], "expected string, got array"],
      [boolean(), {}, "expected boolean, got object"],
      [boolean(), undefined, "expected boolean, got undefined"],
    ];
    for (const [validator, value, message] of cases) {
      const result = validator.safeParse(value);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.issues[0]!.message).toBe(message);
      }
    }
  });

  it("accepts one exact literal", () => {
    expect(literal("admin").parse("admin")).toBe("admin");
    expect(literal(1).safeParse(2).ok).toBe(false);
  });

  it("unknown accepts anything", () => {
    for (const value of [1, "a", null, { x: 1 }, [1]]) {
      expect(unknown().parse(value)).toBe(value);
    }
  });
});

describe("parse and safeParse", () => {
  it("parse throws a ValidationError with the path", () => {
    const schema = object({ name: string() });
    expect(() => schema.parse({ name: 1 })).toThrow(ValidationError);
    expect(() => schema.parse({ name: 1 })).toThrow(/name/);
  });

  it("safeParse returns ok or err", () => {
    const schema = number();
    const good = schema.safeParse(1);
    const bad = schema.safeParse("x");
    expect(good.ok && good.value).toBe(1);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error).toBeInstanceOf(ValidationError);
      expect(bad.error.issues[0]!.message).toContain("expected number");
    }
  });
});

describe("array", () => {
  it("validates every item", () => {
    expect(array(number()).parse([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("reports the failing index", () => {
    const result = array(number()).safeParse([1, "two", 3]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.issues[0]!.path).toEqual([1]);
    }
  });

  it("rejects non-arrays", () => {
    expect(array(number()).safeParse("nope").ok).toBe(false);
  });
});

describe("object", () => {
  it("validates a shape", () => {
    const schema = object({ name: string(), age: number() });
    expect(schema.parse({ name: "Ada", age: 36 })).toEqual({ name: "Ada", age: 36 });
  });

  it("drops extra keys", () => {
    const schema = object({ name: string() });
    expect(schema.parse({ name: "Ada", extra: true })).toEqual({ name: "Ada" });
  });

  it("makes optional keys optional", () => {
    const schema = object({ name: string(), age: number().optional() });
    expect(schema.parse({ name: "Ada" })).toEqual({ name: "Ada" });
    const type: Infer<typeof schema> = { name: "Ada" };
    expect(type.name).toBe("Ada");
  });

  it("reports nested paths", () => {
    const schema = object({ user: object({ tags: array(string()) }) });
    const result = schema.safeParse({ user: { tags: ["a", 2] } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.issues[0]!.path).toEqual(["user", "tags", 1]);
    }
  });

  it("rejects null and arrays", () => {
    const schema = object({ a: number() });
    expect(schema.safeParse(null).ok).toBe(false);
    expect(schema.safeParse([1]).ok).toBe(false);
  });
});

describe("union", () => {
  it("accepts the first matching option", () => {
    const schema = union([string(), number()]);
    expect(schema.parse("a")).toBe("a");
    expect(schema.parse(1)).toBe(1);
  });

  it("rejects when nothing matches", () => {
    const schema = union([string(), number()]);
    const result = schema.safeParse(true);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.issues[0]!.message).toContain("no union variant matched");
    }
  });
});

describe("optional and nullable", () => {
  it("optional accepts undefined", () => {
    expect(string().optional().parse(undefined)).toBeUndefined();
    expect(string().optional().safeParse(1).ok).toBe(false);
  });

  it("nullable accepts null", () => {
    expect(string().nullable().parse(null)).toBeNull();
    expect(string().nullable().safeParse(1).ok).toBe(false);
  });
});

describe("refine and transform", () => {
  it("refine adds a predicate with a message", () => {
    const even = number().refine((n) => n % 2 === 0, "expected an even number");
    expect(even.parse(4)).toBe(4);
    const result = even.safeParse(3);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.issues[0]!.message).toBe("expected an even number");
    }
  });

  it("refine is skipped when the base check fails", () => {
    let called = false;
    const schema = number().refine(() => {
      called = true;
      return true;
    });
    schema.safeParse("x");
    expect(called).toBe(false);
  });

  it("transform maps a valid value", () => {
    const trimmed = string().transform((s) => s.trim());
    expect(trimmed.parse("  hi  ")).toBe("hi");
  });
});
