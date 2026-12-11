# Contributing

ESLint (`npm run lint`) enforces rules 1–3, 5 and 6; rule 4 is checked in
review. Most findings fix themselves: `npm run lint:fix`, or ESLint
fix-on-save in your editor (`.vscode/settings.json` sets it up for VS Code).

## 1. `type`, never `interface`

Why: one way to name a shape.

```ts
interface Options { port: number }          // bad
type Options = { readonly port: number };   // good
```

## 2. Arrow functions standalone, methods for members

Why: one way to write each; the `function` keyword is never needed.

Standalone functions are arrows:

```ts
function add(a: number, b: number) { return a + b; }  // bad
const add = (a: number, b: number) => a + b;           // good
```

Members of an object are methods, in types and in object literals:

```ts
type Client = { readonly connect: () => Promise<void> };  // bad
type Client = { connect(): Promise<void> };                // good
return { connect: () => socket.open() };                   // bad
return { connect() { return socket.open(); } };            // good
```

## 3. No classes

Why: state lives in closures, data stays plain objects.

```ts
class Counter { n = 0; next() { return ++this.n; } }  // bad
const createCounter = (): Counter => {                 // good
  let n = 0;
  return { next() { return ++n; } };
};
```

Errors are data too: `{ code, message }` with the protocol's error code (the
`ErrorBody` type), never a subclass of `Error`.

```ts
class NotFoundError extends Error {}                           // bad
const notFound = (key: string): ErrorBody =>                   // good
  ({ code: "NOT_FOUND", message: `Key "${key}" not found` });
```

## 4. No unnecessary comments

Why: comments that repeat the names and types go stale.

```ts
// returns the collection names                       // bad
// Keys compare by UTF-16 code unit, not locale.      // good: says what the code cannot
```

## 5. Properties are `readonly`

Why: nothing gets changed by accident.

```ts
type Item = { key: string };            // bad
type Item = { readonly key: string };   // good
```

This is for data properties; method signatures (rule 2) take no `readonly`.

For zod schemas, end objects and arrays with `.readonly()`. Mark a real
exception with `// eslint-disable-next-line no-restricted-syntax -- <why>`.

## 6. Module-level constants are `UPPER_CASE`

Why: a fixed value and a function look different at a glance.

```ts
export const putSchema = z.object({});      // bad
export const PUT_SCHEMA = z.object({});     // good
export const createDatabase = () => {};     // good: functions stay camelCase
```

Locals inside functions stay camelCase; types are PascalCase. In `.tsx`, React
components are PascalCase too.

## Names on the wire

Field names are camelCase (`lastEvaluatedKey`); cmd names and message types
are kebab-case (`create-collection`, `cmd-result`); error codes are
UPPER_CASE (`NOT_FOUND`).

## Libraries

Allowed: zod (validation), ws (the WebSocket server) and what a roadmap step
names. Anything else needs a reason first.
