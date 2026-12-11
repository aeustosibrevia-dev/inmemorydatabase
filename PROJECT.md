In-memory key-value DB (the values are JSON)

Client + server, later a web client

Everything runs locally for now: nothing is published or deployed


CI (GH Actions):
* Linter
* typecheck
* tests
* build


Connection - WebSocket (server on the `ws` library, client on Node's built-in WebSocket, which also works in the browser), one JSON message per WebSocket message: a `cmd` message `{ type, id, params }` carries the params of one cmd; the reply is a `cmd-result` with the cmd's `name` (or an `error` for a bad message)

DB Functionality (API): cmds, with params defined as zod schemas

- ping

- create-collection(collectionName)
- drop-collection(collectionName)
- list-collections

- get(collectionName, key)
- put(collectionName, key, value)
- delete(collectionName, key)
- list(collectionName, condition?: { beginsWith?, gt?, lt? } on the key (combined with AND), order?, limit?, lastEvaluatedKey?)


Stack:
- Typescript

Lint:
See the root `eslint.config.mjs` (one strict config for the whole repo).

Docs:
- [Protocol](docs/PROTOCOL.md): the wire protocol: messages vs cmds, and the key-value cmds (get, put, delete, list)
- [Roadmap](docs/ROADMAP.md): steps, each with "done when"
- [README](README.md): how to run things
- [CONTRIBUTING](CONTRIBUTING.md): the code-style rules
