@AGENTS.md

## Claude Code specifics

- **Skills** in `.claude/skills/` load on demand: `sdd-workflow`, `cap-service`, `ui5-freestyle-app`, `cap-ui5-testing`, `quality-gates`. Use the matching skill before starting that kind of work.
- **Hook:** after every Write/Edit, `.claude/hooks/check-edited-file.mjs` compiles the CDS model (for `.cds` files) or runs `ui5lint` (for `webapp/` files). If it reports a problem, fix it before doing anything else.
- **MCP servers** (`.mcp.json`): `cds-mcp` for CAP docs and the project's model, `ui5` for UI5 API reference, guidelines and linting. On native Windows, if they fail to start, change `"command": "npx"` to `"command": "cmd"` with `"args": ["/c", "npx", "-y", ...]`.
- Run commands from `example/` (e.g. `cd example && npm run gates`).
