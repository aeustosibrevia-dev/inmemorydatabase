# inmemorydatabase

An in-memory key-value database: a TypeScript server over WebSocket and a
client library.

## Layout

npm workspaces, ESM, TypeScript:

- `packages/protocol`: the wire contract as zod schemas and inferred types
- `packages/server`: the server, on the `ws` library
- `packages/client`: the client library, on Node's built-in `WebSocket` (also
  works in the browser)

## Run

Node 24. Everything runs from the root:

```sh
npm install
npm run lint          # npm run lint:fix repairs most findings
npm run typecheck
npm test              # one package: npm test -- packages/server; watch: npx vitest
npm run build
npm run dev:server
```

No command needs a build first. The packages import each other's `src`, never
`dist`, through the `@aeustosibrevia/source` condition in each `package.json`
`exports`. `tsconfig.base.json`, `vitest.config.mjs` (each package re-exports
it) and the server's `dev` script turn it on, so a change in one package
shows in the others at once. `dist` is what `npm run build` makes and what
`node` runs in production.

## Docs

- [Roadmap](docs/ROADMAP.md): start at step 0
- [Protocol](docs/PROTOCOL.md)
- [Code style](CONTRIBUTING.md)
