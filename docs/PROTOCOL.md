# Protocol

The zod schemas in `packages/protocol` are the source of truth; this is a
summary.

## Transport

WebSocket. Each WebSocket text message carries exactly one JSON message.

## Messages

Client → server:

```ts
{ type: "cmd", id: string, params: CmdParams }  // params: one of the cmds below
```

Server → client:

```ts
{ type: "cmd-result", id, name, ok: true, result }   // result: see the cmd table
{ type: "cmd-result", id, name, ok: false, error: { code, message } }
{ type: "error", id: string | null, error: { code, message } }
```

- Each `cmd` gets exactly one reply with the same `id`. Replies may come in
  any order.
- A `cmd-result` carries the `name` of its cmd, and its `result` is validated
  by that cmd's result schema: `SERVER_MESSAGE_SCHEMA` rejects a `put` reply
  whose `result` is not `{ created }`.
- An invalid message, including invalid params, is rejected with an `error`
  message. It carries the `id` when the message is a JSON object with a
  non-empty string `id`, else `null`.
- Message fields and cmd params are strict: unknown fields are rejected.

## Cmds

| name | params (besides `name`) | result |
|---|---|---|
| `ping` | — | `"pong"` |
| `create-collection` | `collectionName` | `null` |
| `drop-collection` | `collectionName` | `null` |
| `list-collections` | — | `string[]` |
| `get` | `collectionName`, `key` | the value |
| `put` | `collectionName`, `key`, `value` | `{ created: boolean }` |
| `delete` | `collectionName`, `key` | `null` |
| `list` | `collectionName`, `condition?`, `order?`, `limit?`, `lastEvaluatedKey?` | `{ items: { key, value }[], lastEvaluatedKey? }` |

- `collectionName` and `key` are non-empty strings; `value` is any JSON value.
- Strings compare as plain JS strings (`<`, `>`): by UTF-16 code unit, not by
  locale. This holds for keys and for collection names.
- `list-collections` returns the names sorted ascending.
- `put` replaces the value of an existing key; `created` is `true` when the
  key was new.
- `list` returns the items sorted by key:
  - `condition` is `{ beginsWith?, gt?, lt? }`, bounds on the key combined
    with AND. `gt` and `lt` are exclusive.
  - `order` is `"asc"` (default) or `"desc"`.
  - `limit` is 1–1000 (`MAX_LIST_LIMIT`), default 100 (`DEFAULT_LIST_LIMIT`).
  - The result's `lastEvaluatedKey` is present only when more items follow,
    and is the key of the last item returned.
  - The param `lastEvaluatedKey` is an exclusive bound: the page starts
    strictly after it in the direction of `order`. The key need not exist
    any more.

## Error codes

In an `error` message:

| code | meaning |
|---|---|
| `BAD_MESSAGE` | not valid JSON, or not a valid message (including its params) |

In a `cmd-result` with `ok: false`:

| code | meaning |
|---|---|
| `COLLECTION_EXISTS` | `create-collection` with a name that exists |
| `COLLECTION_NOT_FOUND` | any other cmd with a `collectionName` that does not exist |
| `NOT_FOUND` | `get` or `delete` of a missing key |
| `INTERNAL` | unexpected server error |

## Example

Each line is one WebSocket message (`→` client to server, `←` server to client).

```
→ {"type":"cmd","id":"1","params":{"name":"create-collection","collectionName":"users"}}
← {"type":"cmd-result","id":"1","name":"create-collection","ok":true,"result":null}
→ {"type":"cmd","id":"2","params":{"name":"put","collectionName":"users","key":"ann","value":{"age":31}}}
← {"type":"cmd-result","id":"2","name":"put","ok":true,"result":{"created":true}}
→ {"type":"cmd","id":"3","params":{"name":"put","collectionName":"users","key":"bob","value":{"age":27}}}
← {"type":"cmd-result","id":"3","name":"put","ok":true,"result":{"created":true}}
→ {"type":"cmd","id":"4","params":{"name":"list","collectionName":"users","limit":1}}
← {"type":"cmd-result","id":"4","name":"list","ok":true,"result":{"items":[{"key":"ann","value":{"age":31}}],"lastEvaluatedKey":"ann"}}
→ {"type":"cmd","id":"5","params":{"name":"list","collectionName":"users","limit":1,"lastEvaluatedKey":"ann"}}
← {"type":"cmd-result","id":"5","name":"list","ok":true,"result":{"items":[{"key":"bob","value":{"age":27}}]}}
→ {"type":"cmd","id":"6","params":{"name":"get","collectionName":"users","key":"eve"}}
← {"type":"cmd-result","id":"6","name":"get","ok":false,"error":{"code":"NOT_FOUND","message":"Key \"eve\" not found"}}
→ {not json
← {"type":"error","id":null,"error":{"code":"BAD_MESSAGE","message":"Malformed JSON"}}
```
