// Shapes TypeDoc's packages-mode JSON into what the API pages need: one entry
// per export, grouped by kind, plus a link resolver for reference targets.

const KIND = {
  namespace: 4,
  variable: 32,
  function: 64,
  class: 128,
  interface: 256,
  typeAlias: 2097152,
};

const GROUPS = [
  ["Functions", KIND.function],
  ["Classes", KIND.class],
  ["Interfaces", KIND.interface],
  ["Type aliases", KIND.typeAlias],
  ["Variables", KIND.variable],
  ["Namespaces", KIND.namespace],
];

export const API_BASE = "/docs/api/";

const byName = (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/** Own members of a class or interface (inherited ones are left to the parent's docs). */
const ownMembers = (reflection) => (reflection.children ?? []).filter((c) => !c.inheritedFrom);

/**
 * @param {object} project TypeDoc JSON (entryPointStrategy "packages")
 * @param {{ versions?: Record<string, string> }} options package versions by short id
 */
export function buildModel(project, { versions = {} } = {}) {
  const hrefs = new Map();
  const packages = [];

  for (const mod of project.children ?? []) {
    const id = mod.name.split("/").pop();
    const page = `${API_BASE}${id}/`;
    const children = mod.children ?? [];
    const others = new Set(children.filter((c) => c.kind !== KIND.namespace).map((c) => c.name));

    const entries = [];
    const namespaces = new Map();
    for (const child of children) {
      if (child.kind === KIND.namespace && others.has(child.name)) {
        namespaces.set(child.name, child); // merged into the same-named export below
      } else {
        entries.push({ name: child.name, anchor: child.name, kind: child.kind, reflection: child });
      }
    }
    for (const entry of entries) {
      entry.namespace = namespaces.get(entry.name);
      entry.members = ownMembers(entry.reflection);
    }

    // link targets: the export, its members, and merged namespace children
    for (const entry of entries) {
      hrefs.set(entry.reflection.id, page + "#" + entry.anchor);
      for (const m of entry.members) hrefs.set(m.id, `${page}#${entry.anchor}.${m.name}`);
      if (entry.namespace) {
        hrefs.set(entry.namespace.id, page + "#" + entry.anchor);
        for (const c of entry.namespace.children ?? []) {
          hrefs.set(c.id, `${page}#${entry.anchor}.${c.name}`);
        }
      }
    }

    const groups = GROUPS.map(([title, kind]) => ({
      title,
      entries: entries.filter((e) => e.kind === kind).sort(byName),
    })).filter((g) => g.entries.length);

    packages.push({
      id,
      name: mod.name,
      version: versions[id],
      readme: mod.readme,
      exportCount: new Set(children.map((c) => c.name)).size,
      groups,
    });
  }

  packages.sort((a, b) => a.id.localeCompare(b.id));
  return {
    packages,
    /** href for a TypeDoc reference target, or null when it is not documented here */
    href: (target) => (typeof target === "number" ? (hrefs.get(target) ?? null) : null),
  };
}
