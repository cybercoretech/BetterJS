export type { Ok, Err, Result } from "./result.js";
export {
  ok,
  err,
  isOk,
  isErr,
  map,
  mapErr,
  andThen,
  unwrapOr,
  unwrap,
  expect,
  match,
  tryCatch,
  fromPromise,
  all,
} from "./result.js";
