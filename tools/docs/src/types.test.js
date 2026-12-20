import { describe, expect, it } from "vitest";
import { htmlFormat, renderSignature, renderType, renderTypeParameters } from "./types.js";

// Fixtures follow the shapes in TypeDoc 0.28's JSON output.
const num = { type: "intrinsic", name: "number" };
const str = { type: "intrinsic", name: "string" };
const T = { type: "reference", target: 741, name: "T", refersToTypeParameter: true };
const ref = (name, target, typeArguments) => ({
  type: "reference",
  target,
  name,
  ...(typeArguments && { typeArguments }),
});
const fn = (parameters, type) => ({
  type: "reflection",
  declaration: { kind: 65536, signatures: [{ kind: 4096, parameters, type }] },
});
const param = (name, type, flags = {}) => ({ name, kind: 32768, flags, type });

describe("renderType", () => {
  it("renders intrinsics and literals", () => {
    expect(renderType(num)).toBe("number");
    expect(renderType({ type: "literal", value: null })).toBe("null");
    expect(renderType({ type: "literal", value: "ok" })).toBe('"ok"');
    expect(renderType({ type: "literal", value: 3 })).toBe("3");
    expect(renderType({ type: "literal", value: true })).toBe("true");
    expect(renderType({ type: "literal", value: { value: "10", negative: true } })).toBe("-10n");
  });

  it("renders references with type arguments", () => {
    expect(renderType(ref("Result", 1, [T, ref("Error", { packageName: "typescript" })]))).toBe(
      "Result<T, Error>",
    );
  });

  it("renders unions, intersections and arrays with the right parentheses", () => {
    const union = { type: "union", types: [num, str] };
    expect(renderType(union)).toBe("number | string");
    expect(renderType({ type: "array", elementType: union })).toBe("(number | string)[]");
    expect(renderType({ type: "array", elementType: T })).toBe("T[]");
    expect(
      renderType({ type: "intersection", types: [T, { type: "union", types: [num, str] }] }),
    ).toBe("T & (number | string)");
  });

  it("renders type operators, tuples and rest elements", () => {
    expect(
      renderType({
        type: "typeOperator",
        operator: "readonly",
        target: { type: "array", elementType: T },
      }),
    ).toBe("readonly T[]");
    expect(renderType({ type: "typeOperator", operator: "keyof", target: T })).toBe("keyof T");
    expect(
      renderType({
        type: "tuple",
        elements: [num, { type: "rest", elementType: { type: "array", elementType: str } }],
      }),
    ).toBe("[number, ...string[]]");
    expect(
      renderType({ type: "namedTupleMember", name: "first", isOptional: true, element: num }),
    ).toBe("first?: number");
  });

  it("renders function types and puts them in parentheses inside a union", () => {
    const callback = fn(
      [param("reason", { type: "intrinsic", name: "unknown" }, { isOptional: true })],
      {
        type: "intrinsic",
        name: "void",
      },
    );
    expect(renderType(callback)).toBe("(reason?: unknown) => void");
    expect(renderType({ type: "union", types: [callback, { type: "literal", value: null }] })).toBe(
      "((reason?: unknown) => void) | null",
    );
  });

  it("renders object literal types", () => {
    const obj = {
      type: "reflection",
      declaration: {
        kind: 65536,
        children: [
          { name: "__brand", kind: 1024, flags: { isReadonly: true }, type: ref("B", 2) },
          {
            name: "signal",
            kind: 1024,
            flags: { isOptional: true },
            type: ref("AbortSignal", { packageName: "typescript" }),
          },
        ],
        indexSignatures: [{ kind: 8192, parameters: [param("key", str)], type: num }],
      },
    };
    expect(renderType(obj)).toBe(
      "{ readonly __brand: B; signal?: AbortSignal; [key: string]: number }",
    );
    expect(renderType({ type: "reflection", declaration: { kind: 65536 } })).toBe("{}");
  });

  it("renders predicates, conditionals, inferred, mapped and indexed access types", () => {
    expect(
      renderType({ type: "predicate", name: "result", asserts: false, targetType: ref("Err", 3) }),
    ).toBe("result is Err");
    expect(renderType({ type: "predicate", name: "value", asserts: true })).toBe("asserts value");
    expect(
      renderType({
        type: "conditional",
        checkType: T,
        extendsType: ref("Brand", 4, [{ type: "inferred", name: "U" }, str]),
        trueType: ref("U", 5),
        falseType: T,
      }),
    ).toBe("T extends Brand<infer U, string> ? U : T");
    expect(
      renderType({
        type: "mapped",
        parameter: "K",
        parameterType: { type: "typeOperator", operator: "keyof", target: T },
        templateType: { type: "indexedAccess", objectType: T, indexType: ref("K", 6) },
        optionalModifier: "+",
        readonlyModifier: "+",
      }),
    ).toBe("{ readonly [K in keyof T]?: T[K] }");
  });

  it("parenthesises infer in an array and a union being checked", () => {
    expect(
      renderType({
        type: "conditional",
        checkType: T,
        extendsType: { type: "array", elementType: { type: "inferred", name: "U" } },
        trueType: ref("U", 5),
        falseType: T,
      }),
    ).toBe("T extends (infer U)[] ? U : T");
    expect(
      renderType({
        type: "conditional",
        checkType: { type: "union", types: [T, ref("U", 5)] },
        extendsType: { type: "intrinsic", name: "object" },
        trueType: T,
        falseType: ref("U", 5),
      }),
    ).toBe("(T | U) extends object ? T : U");
  });

  it("quotes property names that are not identifiers", () => {
    const obj = {
      type: "reflection",
      declaration: {
        kind: 65536,
        children: [
          { name: "~standard", kind: 1024, flags: { isReadonly: true }, type: num },
          { name: "[validatorType]", kind: 1024, flags: { isOptional: true }, type: T },
          { name: "$ok_1", kind: 1024, flags: {}, type: str },
        ],
      },
    };
    expect(renderType(obj)).toBe(
      '{ readonly "~standard": number; [validatorType]?: T; $ok_1: string }',
    );
  });

  it("renders queries, template literals and unknown shapes without crashing", () => {
    expect(renderType({ type: "query", queryType: ref("config", 7) })).toBe("typeof config");
    expect(renderType({ type: "templateLiteral", head: "id-", tail: [[str, ""]] })).toBe(
      "`id-${string}`",
    );
    expect(renderType({ type: "somethingNew", name: "X" })).toBe("X");
    expect(renderType(undefined)).toBe("unknown");
  });
});

describe("renderTypeParameters", () => {
  it("renders constraints and defaults", () => {
    expect(
      renderTypeParameters([
        { name: "T" },
        {
          name: "E",
          type: ref("Error", { packageName: "typescript" }),
          default: { type: "intrinsic", name: "unknown" },
        },
      ]),
    ).toBe("<T, E extends Error = unknown>");
    expect(renderTypeParameters(undefined)).toBe("");
  });
});

describe("renderSignature", () => {
  it("renders a named call signature with optional and rest parameters", () => {
    const sig = {
      name: "retry",
      typeParameters: [{ name: "T" }],
      parameters: [
        param(
          "fn",
          fn([param("attempt", num)], ref("Promise", { packageName: "typescript" }, [T])),
        ),
        param("options", ref("RetryOptions", 8), { isOptional: true }),
        param("more", { type: "array", elementType: str }, { isRest: true }),
      ],
      type: ref("Promise", { packageName: "typescript" }, [T]),
    };
    expect(renderSignature(sig)).toBe(
      "retry<T>(fn: (attempt: number) => Promise<T>, options?: RetryOptions, ...more: string[]): Promise<T>",
    );
  });

  it("puts one parameter per line when asked to wrap", () => {
    const sig = {
      name: "safeMapLimit",
      parameters: [param("items", { type: "array", elementType: T }), param("limit", num)],
      type: num,
    };
    expect(renderSignature(sig, undefined, { wrap: true })).toBe(
      "safeMapLimit(\n  items: T[],\n  limit: number,\n): number",
    );
    expect(
      renderSignature({ name: "none", parameters: [], type: num }, undefined, { wrap: true }),
    ).toBe("none(): number");
  });

  it("renders a constructor signature with new", () => {
    expect(
      renderSignature({
        name: "TimeoutError",
        kind: 16384,
        parameters: [param("ms", num)],
        type: ref("TimeoutError", 9),
      }),
    ).toBe("new TimeoutError(ms: number): TimeoutError");
  });
});

describe("htmlFormat", () => {
  it("escapes text, marks tokens and links known references", () => {
    const f = htmlFormat((target) => (target === 1 ? "../result/#Result" : null));
    const out = renderType(
      ref("Result", 1, [
        { type: "literal", value: "<b>" },
        ref("Error", { packageName: "typescript" }),
      ]),
      f,
    );
    expect(out).toBe(
      '<a class="tk-t" href="../result/#Result">Result</a>&lt;<span class="tk-s">"&lt;b&gt;"</span>, <span class="tk-t">Error</span>&gt;',
    );
    expect(renderType({ type: "intrinsic", name: "number" }, f)).toBe(
      '<span class="tk-k">number</span>',
    );
  });
});
