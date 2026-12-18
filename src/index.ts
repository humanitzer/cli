#!/usr/bin/env node
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { Humanitzer, HumanitzerError, type Mode } from '@humanitzer/sdk';

const CONFIG_DIR = join(homedir(), '.config', 'humanitzer-cli');
const CONFIG = join(CONFIG_DIR, 'config.json');
const KEY_RE = /^hz_live_[A-Za-z0-9_-]{32}$/;

const HELP = `Usage: humanitzer <command> [options]

Commands:
  login                    Save your API key (from humanitzer.com/app/developers)
  humanize [file|-]        Rewrite text so it reads as human  (--mode standard|academic|casual)
  detect [file|-]          Score text for AI likelihood
  history                  List recent requests  (--kind humanize|detect, --limit N)
  whoami                   Show the account and usage behind the key

Options:
  --json                   Print the raw JSON response
  --base-url URL           API origin (default https://humanitzer.com, or HUMANITZER_BASE_URL)
  -h, --help

The key comes from HUMANITZER_API_KEY, else ${CONFIG}.`;

type Config = { apiKey?: string; baseUrl?: string };

async function loadConfig(): Promise<Config> {
  try {
    return JSON.parse(await readFile(CONFIG, 'utf8')) as Config;
  } catch {
    return {};
  }
}

async function readInput(arg: string | undefined): Promise<string> {
  if (arg && arg !== '-') return readFile(arg, 'utf8');
  if (process.stdin.isTTY) throw new Error('Pass a file, or pipe text on stdin');
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      mode: { type: 'string' },
      kind: { type: 'string' },
      limit: { type: 'string' },
      json: { type: 'boolean' },
      'base-url': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [cmd, arg] = positionals;
  if (!cmd || values.help) return void console.log(HELP);

  const cfg = await loadConfig();
  const baseUrl = values['base-url'] ?? process.env.HUMANITZER_BASE_URL ?? cfg.baseUrl;

  if (cmd === 'login') {
    const rl = createInterface({ input: process.stdin, output: process.stderr });
    const key = (await rl.question('API key (hz_live_...): ')).trim();
    rl.close();
    if (!KEY_RE.test(key)) throw new Error('That does not look like a Humanitzer key');
    const me = await new Humanitzer({ apiKey: key, ...(baseUrl ? { baseUrl } : {}) }).me();
    await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    await writeFile(CONFIG, JSON.stringify({ ...cfg, apiKey: key }, null, 2) + '\n', { mode: 0o600 });
    await chmod(CONFIG, 0o600); // writeFile's mode is ignored when the file already exists
    return void console.log(`Logged in as ${me.user.email ?? me.user.id}. Key saved to ${CONFIG}`);
  }

  const apiKey = process.env.HUMANITZER_API_KEY ?? cfg.apiKey;
  if (!apiKey) throw new Error('No API key. Run `humanitzer login` or set HUMANITZER_API_KEY.');
  const hz = new Humanitzer({ apiKey, ...(baseUrl ? { baseUrl } : {}) });
  const out = (data: unknown, plain: () => string) => console.log(values.json ? JSON.stringify(data, null, 2) : plain());

  switch (cmd) {
    case 'humanize': {
      const r = await hz.humanize(await readInput(arg), values.mode ? { mode: values.mode as Mode } : {});
      return out(r, () => r.text);
    }
    case 'detect': {
      const r = await hz.detect(await readInput(arg));
      return out(r, () => `${r.verdict.toUpperCase()}  ${r.ai_probability_percent}% AI / ${r.human_probability_percent}% human  (${r.word_count} words)`);
    }
    case 'history': {
      const r = await hz.history({
        ...(values.kind ? { kind: values.kind as 'humanize' | 'detect' } : {}),
        ...(values.limit ? { limit: Number(values.limit) } : {}),
      });
      return out(r, () =>
        r.items
          .map((i) => {
            const what = i.kind === 'detect' && i.result ? `${i.result.ai_probability_percent}% AI` : `${i.words} words`;
            return `${i.created_at}  #${i.id}  ${i.kind.padEnd(8)}  ${what.padEnd(10)}  ${i.input.slice(0, 50).replace(/\s+/g, ' ')}`;
          })
          .join('\n') || 'No history yet.',
      );
    }
    case 'whoami': {
      const r = await hz.me();
      return out(r, () =>
        [
          `${r.user.email ?? r.user.id}  (key ${r.key.name}, ${r.key.prefix}...)`,
          `24h: ${r.usage.requests_24h} requests, ${r.usage.words_24h} words`,
          `30d: ${r.usage.requests_30d} requests, ${r.usage.words_30d} words`,
          `Limit: ${r.rate_limit.per_hour}/hour`,
        ].join('\n'),
      );
    }
    default:
      throw new Error(`Unknown command "${cmd}"\n\n${HELP}`);
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof HumanitzerError ? `Error (${err.code}): ${err.message}${err.details?.upgrade_url ? `\nUpgrade: ${err.details.upgrade_url}` : ''}` : err instanceof Error ? err.message : err);
  process.exit(1);
});
