# Roadmap

One step at a time, in this order. A step is one PR unless it lists several;
every PR has tests and a green CI. Everything runs locally: nothing is
published or deployed. Steps 1–4: Node built-ins, zod and `ws` only, no
frameworks.

0. **Warm-up: protocol tests.** Read PROTOCOL.md and `packages/protocol`, then
   test the schemas in `packages/protocol/tests`. The point is to know the
   contract and to go once through branch, PR, CI and review.
   Done when every message of the PROTOCOL.md example parses with
   `CLIENT_MESSAGE_SCHEMA` or `SERVER_MESSAGE_SCHEMA`, every cmd has a test of
   valid params and of rejected ones, a `cmd-result` with another cmd's result
   is rejected, and `--passWithNoTests` is gone from the root `test` script.

1. **Engine.** In `packages/server`: collections and keys in memory, every cmd
   of PROTOCOL.md, no network and no JSON text. A failed cmd returns its
   error as data (CONTRIBUTING, rule 3); nothing throws.
   Done when tests cover every cmd and every error code of a `cmd-result` in
   PROTOCOL.md except `INTERNAL`, and with them: the default and the maximum
   `limit`, paging through a collection in both orders until
   `lastEvaluatedKey` is absent, each `condition` bound, and a collection and
   a key named `__proto__`.

2. **Dispatcher.** One function: the text of one WebSocket message in, one
   server message out, no socket. It validates with the protocol schemas and
   runs the cmd on the engine. A plain `switch` on `params.name` is fine; a
   typed table of handlers fights TypeScript and is not worth it.
   Done when tests cover every cmd and every error code: `BAD_MESSAGE` for
   text that is not JSON (`id: null`) and for a bad message with a readable
   `id` (that `id`), `INTERNAL` with a fake engine that throws; and every
   reply in the tests parses with `SERVER_MESSAGE_SCHEMA`.

3. **Server.** `ws` on top of a `node:http` server, one port for both:
   WebSocket messages go through the dispatcher, `GET /health` answers `200`
   with `{"status":"ok"}`, any other path `404`.
   - `src/index.ts` exports a function that starts a server and returns its
     port and a `close()`; port `0` means any free port. `src/main.ts` is the
     process: it reads the config, starts the server and handles signals.
   - Config from env: `PORT` (default `8080`), `HOST` (default `127.0.0.1`).
   - Logger: one JSON object per line on stdout (`time`, `level`, `msg`),
     written with `process.stdout.write`; `no-console` stays on.
   - Graceful shutdown: on `SIGTERM` or `SIGINT` stop accepting, close every
     connection with code `1001`, exit with code `0`.

   Done when integration tests on port `0` cover a cmd round trip, a
   `BAD_MESSAGE`, `/health` and `close()` (the client sees code `1001`); a
   test starts the process
   (`node --import tsx --conditions=@aeustosibrevia/source src/main.ts`),
   waits for its first log line, sends `SIGTERM` and gets exit code `0`; and
   the PROTOCOL.md example works by hand: `npm run dev:server`, then
   `npx wscat -c ws://localhost:8080`.

4. **Client.** `packages/client`, on Node's built-in `WebSocket`, so the same
   library runs in the browser: a typed method per cmd, replies matched by
   `id`, a timeout per cmd, `close()`. Errors are data here too: a failed cmd
   gives the caller the protocol's `{ code, message }`, and for what the
   server cannot say the client adds its own codes, `TIMEOUT` and
   `CONNECTION_CLOSED`.
   Done when tests against the real server (`@aeustosibrevia/inmemory-db-server`
   is already a devDependency; start it on port `0`) cover every method and a
   failed cmd; and tests against a bare `ws` server that never replies cover
   the timeout (with fake timers) and the cmds still waiting when the
   connection closes.

5. **Web client.** `packages/web`: React + MUI (Material UI), built with Vite,
   on top of the client library. No login yet. Five PRs:
   1. Setup: Vite + React + TypeScript with its own tsconfig (DOM lib, JSX),
      `@aeustosibrevia/source` in Vite's `resolve.conditions` (keep Vite's
      defaults, as the root `vitest.config.mjs` does),
      `eslint-plugin-react-hooks`, and a place in the root workspaces, so the
      root lint, typecheck, test and build cover it.
      Done when an empty page builds and CI is green.
   2. Connection and collections: connect to `VITE_SERVER_URL`, show the
      connection state, list, create and drop collections.
   3. Keys: browse a collection with `list`: prefix, order, and a "next page"
      button driven by `lastEvaluatedKey`.
   4. One key: get, put and delete. The editor is a `<textarea>` checked with
      `JSON.parse`, no editor library.
   5. One browser smoke test with Playwright, in CI: start the server and the
      web client, create a collection, put a key, see it in the list.

   In PRs 2–4 keep logic out of the components (parsing the editor's text,
   the paging state) and test it with vitest.
   Done when the smoke test is green in CI.

6. **Docker.** A multi-stage Dockerfile for the server: a build stage
   (`npm ci`, `npm run build`) and a runtime stage with only the `dist` of
   `protocol` and `server` and prod dependencies (`npm ci --omit=dev`),
   running as a non-root user with `HOST=0.0.0.0`.
   Done when CI builds the image; `docker run -p 8080:8080 <image>` answers
   `curl localhost:8080/health` and the web client works against it; and
   `docker stop` returns within 2 seconds, leaving exit code `0`
   (`docker inspect`): the shutdown of step 3 got its signal.

7. **Auth, end to end.** It starts with a PR to PROTOCOL.md and the schemas
   only, reviewed and merged before any code. That PR answers: how a
   connection logs in (the token goes in a message, since the browser's
   `WebSocket` cannot set headers), where users come from, how passwords are
   stored, how long a token lives, and the new error codes. Then one PR each
   for server, client and web (a login screen).
   Done when tests show that a cmd before login is rejected with the new
   error code, a wrong password is rejected, and cmds work after login; no
   password is stored or logged as plain text; and the smoke test logs in
   first.

8. **Persistence.** An append-only log. With `DATA_FILE` set, every change
   (`create-collection`, `drop-collection`, `put`, `delete`) is appended to
   that file as one JSON line, and a cmd is answered only after its line is
   written. On start the server replays the file. Without `DATA_FILE`
   nothing is stored.
   Done when tests show that data written before `close()` is there after a
   new start on the same file, that the line of a cmd is in the file once its
   reply has come, and that a file whose last line is cut off (a crash in the
   middle of a write) loads everything before that line; and the Docker image
   keeps its data across `docker restart` with a volume.

9. **Transactions.** One message carrying a batch of cmds, applied all or
   nothing. Like step 7, it starts with a PR to PROTOCOL.md and the schemas.
   Done when tests show that a batch whose cmd fails in the middle changes
   nothing, in memory and in the log, and that its reply names the failed
   cmd; and a batch that succeeds is one line in the log, so a crash never
   leaves half of it.
