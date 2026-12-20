import { describe, expect, it } from "vitest";
import { buildModel } from "./model.js";

// A trimmed project in TypeDoc's packages-mode shape: one module per package.
const project = {
  children: [
    {
      id: 1,
      name: "@betterjs-dev/validation",
      kind: 2,
      children: [
        {
          id: 10,
          name: "StandardSchemaV1",
          kind: 4,
          children: [{ id: 11, name: "Props", kind: 256 }],
        },
        {
          id: 12,
          name: "ValidationError",
          kind: 128,
          children: [
            { id: 13, name: "constructor", kind: 512 },
            { id: 14, name: "issues", kind: 1024 },
            {
              id: 15,
              name: "message",
              kind: 1024,
              inheritedFrom: { type: "reference", name: "Error.message" },
            },
          ],
        },
        {
          id: 16,
          name: "StandardSchemaV1",
          kind: 256,
          children: [{ id: 17, name: "~standard", kind: 1024 }],
        },
        { id: 18, name: "Infer", kind: 2097152 },
        { id: 19, name: "object", kind: 64 },
        { id: 20, name: "array", kind: 64 },
      ],
    },
    {
      id: 2,
      name: "@betterjs-dev/result",
      kind: 2,
      children: [{ id: 30, name: "ok", kind: 64 }],
    },
  ],
};

const model = buildModel(project, { versions: { validation: "0.2.0", result: "0.1.1" } });
const validation = model.packages.find((p) => p.id === "validation");

describe("buildModel", () => {
  it("lists packages by short id with name and version", () => {
    expect(model.packages.map((p) => [p.id, p.name, p.version])).toEqual([
      ["result", "@betterjs-dev/result", "0.1.1"],
      ["validation", "@betterjs-dev/validation", "0.2.0"],
    ]);
  });

  it("counts export names, merging a namespace into its same-named interface", () => {
    expect(validation.exportCount).toBe(5);
    const intf = validation.groups.find((g) => g.title === "Interfaces").entries[0];
    expect(intf.name).toBe("StandardSchemaV1");
    expect(intf.namespace.id).toBe(10);
    expect(validation.groups.find((g) => g.title === "Namespaces")).toBeUndefined();
  });

  it("groups entries in a fixed order, sorted by name", () => {
    expect(validation.groups.map((g) => [g.title, g.entries.map((e) => e.name)])).toEqual([
      ["Functions", ["array", "object"]],
      ["Classes", ["ValidationError"]],
      ["Interfaces", ["StandardSchemaV1"]],
      ["Type aliases", ["Infer"]],
    ]);
  });

  it("resolves links to exports, members and namespace children", () => {
    expect(model.href(19)).toBe("/docs/api/validation/#object");
    expect(model.href(30)).toBe("/docs/api/result/#ok");
    expect(model.href(14)).toBe("/docs/api/validation/#ValidationError.issues");
    expect(model.href(10)).toBe("/docs/api/validation/#StandardSchemaV1");
    expect(model.href(11)).toBe("/docs/api/validation/#StandardSchemaV1.Props");
    expect(model.href(999)).toBeNull();
    expect(model.href({ packageName: "typescript" })).toBeNull();
  });

  it("drops inherited members", () => {
    const cls = validation.groups.find((g) => g.title === "Classes").entries[0];
    expect(cls.members.map((m) => m.name)).toEqual(["constructor", "issues"]);
  });
});
