# Live demo

[yugesh1111.github.io/irys-live-witness](https://yugesh1111.github.io/irys-live-witness/)

The page runs the Live Witness engine from `../src` in the browser. `engine.ts` wires the
modules together the way the MCP server's `bb_add_entries` and `bb_get_state` handlers do.
The `shims/` folder stands in for the parts of Node the engine touches: an in-memory folder for
`fs/promises`, a posix `path`, and a synchronous SHA-256 for `crypto`. No checking logic is
copied or rewritten.

The four contracts are the made-up ones in `examples/contract_deadlines`, as text.

```sh
npm run demo:build   # bundles the engine into web/site/engine.js
npm run demo:check   # runs the bundle on all four contracts: amended and unrelated changes
```

Serve `web/site/` with any static server to try it locally.
