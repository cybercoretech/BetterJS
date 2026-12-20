// Turns TypeDoc JSON type nodes into TypeScript-looking text.
//
// Every renderer takes a formatter so the same code makes plain text (tests,
// search) and highlighted HTML (pages). A formatter has four methods:
//   kw(s)            a keyword or intrinsic type      (number, keyof, extends)
//   type(name, ref)  a named type; ref is the TypeDoc reference target
//   lit(s)           a literal                        ("ok", 3, null)
//   p(s)             punctuation and anything else
//   fn(s)            a function name in a signature (optional, falls back to p)

const CONSTRUCTOR = 16384;
const METHOD = 2048;
const INDEX_SIGNATURE = 8192;

/** Plain text. */
export const text = { kw: (s) => s, type: (s) => s, lit: (s) => s, p: (s) => s };

const escText = (s) =>
  String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const escAttr = (s) => escText(s).replaceAll('"', "&quot;");

/**
 * Highlighted HTML using the site's tk-* token classes. `link(target)` returns
 * an href for a reference target, or null to leave the name unlinked.
 */
export function htmlFormat(link = () => null) {
  return {
    kw: (s) => `<span class="tk-k">${escText(s)}</span>`,
    type: (s, target) => {
      const href = target === undefined ? null : link(target);
      return href
        ? `<a class="tk-t" href="${escAttr(href)}">${escText(s)}</a>`
        : `<span class="tk-t">${escText(s)}</span>`;
    },
    lit: (s) => `<span class="tk-s">${escText(s)}</span>`,
    p: (s) => escText(s),
    fn: (s) => `<span class="tk-f">${escText(s)}</span>`,
  };
}

// Precedence: how tightly a type holds together. A type is wrapped in
// parentheses when it binds looser than its position needs.
const PRECEDENCE = {
  function: 0,
  conditional: 0,
  union: 1,
  intersection: 2,
  typeOperator: 3,
  inferred: 3,
};
const UNION_MEMBER = 1;
const INTERSECTION_MEMBER = 2;
const OPERAND = 4; // array element, indexed object, conditional check

function precedenceOf(t) {
  if (t?.type === "reflection" && isFunctionType(t.declaration)) return PRECEDENCE.function;
  return PRECEDENCE[t?.type] ?? 4;
}

function isFunctionType(decl) {
  return Boolean(decl?.signatures?.length === 1 && !decl.children?.length);
}

function wrap(t, f, needs) {
  const out = renderType(t, f);
  return precedenceOf(t) < needs ? f.p("(") + out + f.p(")") : out;
}

function literal(value, f) {
  if (value === null) return f.kw("null");
  if (typeof value === "string") return f.lit(JSON.stringify(value));
  if (typeof value === "object") return f.lit(`${value.negative ? "-" : ""}${value.value}n`);
  return f.lit(String(value));
}

function join(items, f, sep) {
  return items.join(f.p(sep));
}

/** Renders one TypeDoc type node. */
export function renderType(t, f = text) {
  if (!t) return f.kw("unknown");
  switch (t.type) {
    case "intrinsic":
      return f.kw(t.name);
    case "literal":
      return literal(t.value, f);
    case "reference": {
      const name = f.type(t.name, t.target);
      if (!t.typeArguments?.length) return name;
      return (
        name +
        f.p("<") +
        join(
          t.typeArguments.map((a) => renderType(a, f)),
          f,
          ", ",
        ) +
        f.p(">")
      );
    }
    case "union":
      return join(
        t.types.map((m) => wrap(m, f, UNION_MEMBER)),
        f,
        " | ",
      );
    case "intersection":
      return join(
        t.types.map((m) => wrap(m, f, INTERSECTION_MEMBER)),
        f,
        " & ",
      );
    case "array":
      return wrap(t.elementType, f, OPERAND) + f.p("[]");
    case "typeOperator":
      return f.kw(t.operator) + f.p(" ") + renderType(t.target, f);
    case "tuple":
      return (
        f.p("[") +
        join(
          (t.elements ?? []).map((e) => renderType(e, f)),
          f,
          ", ",
        ) +
        f.p("]")
      );
    case "namedTupleMember":
      return f.p(`${t.name}${t.isOptional ? "?" : ""}: `) + renderType(t.element, f);
    case "rest":
      return f.p("...") + renderType(t.elementType, f);
    case "optional":
      return wrap(t.elementType, f, OPERAND) + f.p("?");
    case "predicate":
      return (
        (t.asserts ? f.kw("asserts") + f.p(" ") : "") +
        f.p(t.name) +
        (t.targetType ? f.p(" ") + f.kw("is") + f.p(" ") + renderType(t.targetType, f) : "")
      );
    case "conditional":
      return (
        wrap(t.checkType, f, INTERSECTION_MEMBER) + // (T | U) extends ...
        f.p(" ") +
        f.kw("extends") +
        f.p(" ") +
        renderType(t.extendsType, f) +
        f.p(" ? ") +
        renderType(t.trueType, f) +
        f.p(" : ") +
        renderType(t.falseType, f)
      );
    case "inferred":
      return f.kw("infer") + f.p(" ") + f.type(t.name);
    case "indexedAccess":
      return wrap(t.objectType, f, OPERAND) + f.p("[") + renderType(t.indexType, f) + f.p("]");
    case "mapped": {
      const ro =
        t.readonlyModifier === "+"
          ? f.kw("readonly") + f.p(" ")
          : t.readonlyModifier === "-"
            ? f.p("-") + f.kw("readonly") + f.p(" ")
            : "";
      const opt = t.optionalModifier === "+" ? "?" : t.optionalModifier === "-" ? "-?" : "";
      const as = t.nameType ? f.p(" ") + f.kw("as") + f.p(" ") + renderType(t.nameType, f) : "";
      return (
        f.p("{ ") +
        ro +
        f.p("[") +
        f.type(t.parameter) +
        f.p(" ") +
        f.kw("in") +
        f.p(" ") +
        renderType(t.parameterType, f) +
        as +
        f.p(`]${opt}: `) +
        renderType(t.templateType, f) +
        f.p(" }")
      );
    }
    case "query":
      return f.kw("typeof") + f.p(" ") + renderType(t.queryType, f);
    case "templateLiteral":
      return (
        f.lit("`" + t.head) +
        t.tail
          .map(([type, rest]) => f.lit("${") + renderType(type, f) + f.lit("}" + rest))
          .join("") +
        f.lit("`")
      );
    case "reflection":
      return renderDeclaration(t.declaration, f);
    default:
      return f.p(t.name ?? "unknown");
  }
}

function renderDeclaration(decl, f) {
  if (!decl) return f.p("{}");
  if (isFunctionType(decl)) return renderSignature(decl.signatures[0], f, { arrow: true });
  const members = [
    ...(decl.signatures ?? []).map((s) => renderSignature(s, f, { anonymous: true })),
    ...(decl.children ?? []).map((c) => renderMember(c, f)),
    ...(decl.indexSignatures ?? (decl.indexSignature ? [decl.indexSignature] : [])).map((s) =>
      renderIndexSignature(s, f),
    ),
  ];
  return members.length ? f.p("{ ") + join(members, f, "; ") + f.p(" }") : f.p("{}");
}

function renderIndexSignature(sig, f) {
  const [key] = sig.parameters ?? [];
  return (
    f.p(`[${key?.name ?? "key"}: `) +
    renderType(key?.type, f) +
    f.p("]: ") +
    renderType(sig.type, f)
  );
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
// Computed keys ([validatorType]) and identifiers stay bare; anything else is quoted.
const propertyName = (name) =>
  IDENTIFIER.test(name) || /^\[.+\]$/.test(name) ? name : JSON.stringify(name);

/** Renders a property or method of an object type or interface. */
export function renderMember(member, f = text) {
  if (member.kind === METHOD && member.signatures?.length) {
    return join(
      member.signatures.map((s) => renderSignature({ ...s, name: member.name }, f)),
      f,
      "; ",
    );
  }
  if (member.kind === INDEX_SIGNATURE) return renderIndexSignature(member, f);
  const ro = member.flags?.isReadonly ? f.kw("readonly") + f.p(" ") : "";
  const opt = member.flags?.isOptional ? "?" : "";
  return ro + f.p(`${propertyName(member.name)}${opt}: `) + renderType(member.type, f);
}

/** Renders `<T, E extends Error = unknown>`, or "" when there are none. */
export function renderTypeParameters(params, f = text) {
  if (!params?.length) return "";
  const one = (tp) =>
    f.type(tp.name) +
    (tp.type ? f.p(" ") + f.kw("extends") + f.p(" ") + renderType(tp.type, f) : "") +
    (tp.default ? f.p(" = ") + renderType(tp.default, f) : "");
  return f.p("<") + join(params.map(one), f, ", ") + f.p(">");
}

function renderParameter(prm, f) {
  const rest = prm.flags?.isRest ? "..." : "";
  const opt = prm.flags?.isOptional ? "?" : "";
  return f.p(`${rest}${prm.name}${opt}: `) + renderType(prm.type, f);
}

/**
 * Renders a call or constructor signature.
 * - default: `name<T>(a: A): R`
 * - arrow:   `(a: A) => R` (function types)
 * - anonymous: `(a: A): R` (call signatures inside object types)
 * - wrap: one parameter per line, as Prettier formats long signatures
 */
export function renderSignature(
  sig,
  f = text,
  { arrow = false, anonymous = false, wrap = false } = {},
) {
  const head =
    arrow || anonymous
      ? ""
      : (sig.kind === CONSTRUCTOR ? f.kw("new") + f.p(" ") : "") + (f.fn ?? f.p)(sig.name ?? "");
  const list = (sig.parameters ?? []).map((prm) => renderParameter(prm, f));
  const params =
    wrap && list.length
      ? f.p("(\n  ") + join(list, f, ",\n  ") + f.p(",\n)")
      : f.p("(") + join(list, f, ", ") + f.p(")");
  return (
    head +
    renderTypeParameters(sig.typeParameters, f) +
    params +
    f.p(arrow ? " => " : ": ") +
    renderType(sig.type, f)
  );
}
