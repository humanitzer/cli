# @humanitzer/cli

[![npm](https://img.shields.io/npm/v/@humanitzer/cli.svg)](https://www.npmjs.com/package/@humanitzer/cli) [![CI](https://github.com/humanitzer/cli/actions/workflows/ci.yml/badge.svg)](https://github.com/humanitzer/cli/actions/workflows/ci.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Humanize text and check it for AI from your terminal, with [Humanitzer](https://humanitzer.com).

## Install

```sh
npm install -g @humanitzer/cli
# or run once without installing
npx @humanitzer/cli --help
```

API and MCP access is included with the **Pro** and **Max** plans (https://humanitzer.com/pricing). On the free plan, calls fail with `plan_required` (402) and an upgrade link; once you run out of monthly words and credits they fail with `quota_exceeded` (402).

## Quickstart

```sh
humanitzer login                                   # paste a key from https://humanitzer.com/app/developers
humanitzer humanize essay.txt --mode casual > essay.human.txt
cat essay.human.txt | humanitzer detect -
humanitzer history --kind detect --limit 5
humanitzer whoami
```

## Commands

| Command | What it does |
| --- | --- |
| `login` | Saves your API key to `~/.config/humanitzer-cli/config.json` (mode 600) |
| `humanize [file\|-]` | Rewrites text so it reads as human. `--mode standard\|academic\|casual` |
| `detect [file\|-]` | Scores text for AI likelihood |
| `history` | Lists recent requests. `--kind humanize\|detect`, `--limit N` |
| `whoami` | Shows the account and usage behind the key |

Options: `--json` prints the raw API response; `--base-url URL` (or `HUMANITZER_BASE_URL`) changes the API origin. `HUMANITZER_API_KEY` overrides the saved key. Exit code is 1 on any error.

Built on [@humanitzer/sdk](https://github.com/humanitzer/humanitzer-js).

## Use it from Claude

Claude Code, remote server (no install):

```sh
claude mcp add --transport http humanitzer https://humanitzer.com/mcp --header "Authorization: Bearer hz_live_..."
```

Claude Desktop (`claude_desktop_config.json`), local stdio server via [@humanitzer/mcp](https://github.com/humanitzer/mcp):

```json
{
  "mcpServers": {
    "humanitzer": {
      "command": "npx",
      "args": ["-y", "@humanitzer/mcp"],
      "env": { "HUMANITZER_API_KEY": "hz_live_..." }
    }
  }
}
```

## Development

```sh
npm install && npm test && npm run build
node dist/index.js --help
```

## Links

- Website: https://humanitzer.com
- API docs: https://humanitzer.com/docs/api · OpenAPI spec: https://github.com/humanitzer/openapi
- SDK: https://github.com/humanitzer/humanitzer-js · CLI: https://github.com/humanitzer/cli · MCP: https://github.com/humanitzer/mcp

## License

MIT © Humanitzer
