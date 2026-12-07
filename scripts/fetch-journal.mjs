/**
 * Pulls the author's live MT5 account from the MetaTrader 5 terminal on the
 * Windows VPS and writes data/journal.json. Run hourly by journal-update.sh.
 *
 *   node scripts/fetch-journal.mjs
 *
 * The terminal exposes an MCP server on the VPS. ~/.claude/bin/mt5-mcp-headers
 * opens the SSH tunnel to it (127.0.0.1:22346) and prints the Authorization
 * header, reading the key from the Keychain; the key stays in this process's
 * memory and is never written or logged. Every call used here is read-only, and
 * trading is disabled for MCP in that terminal anyway.
 *
 * Only what the journal page shows is kept. The account holder's name, the
 * login, transfer comments and EA comments never reach the JSON: the repo and
 * the site are public.
 *
 * Exit codes: 0 = written or unchanged, 1 = terminal unreachable (nothing touched).
 */
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { reconstruct, serverOffset, iso, round, num } from './journal-data.mjs';

const OUT = 'data/journal.json';
// Allan, 7 Dec 2026: the journal shows the DEMO account (68534303, port 22347), never the real one (port 22346).
const MCP_URL = 'http://127.0.0.1:22347/mcp';
const HEADERS_HELPER = `${homedir()}/.claude/bin/mt5-mcp-headers-demo`;
const HISTORY_FROM = '2020-01-01T00:00:00';

/* ------------------------------------------------------------- MCP client */

let auth;
let session;

async function rpc(method, params, id) {
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      ...auth,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(id ? { id } : {}) }),
    signal: AbortSignal.timeout(90_000),
  });
  session = res.headers.get('mcp-session-id') ?? session;
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
  if (!id) return null; // notification
  let text = await res.text();
  // Streamable HTTP may answer as a one-event SSE stream instead of plain JSON.
  if (res.headers.get('content-type')?.includes('text/event-stream')) {
    text = text
      .split('\n')
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5))
      .join('');
  }
  const msg = JSON.parse(text);
  if (msg.error) throw new Error(`${method}: ${msg.error.message}`);
  return msg.result;
}

let nextId = 1;
async function tool(name, args = {}) {
  const result = await rpc('tools/call', { name, arguments: args }, ++nextId);
  const text = result?.content?.find((c) => c.type === 'text')?.text ?? '';
  if (result?.isError) throw new Error(`${name}: ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

/* ------------------------------------------------------------------- main */

try {
  auth = JSON.parse(execFileSync(HEADERS_HELPER, { encoding: 'utf8', timeout: 30_000 }));
} catch {
  console.error('FAIL headers helper (tunnel or Keychain) — nothing written');
  process.exit(1);
}

let account, history, open, clock;
try {
  await rpc(
    'initialize',
    { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'dailyscalper-journal', version: '1' } },
    1
  );
  await rpc('notifications/initialized', {});
  account = (await tool('get_trading_account_info')).account;
  // Never publish the real account (7 Dec 2026: it went public for one hourly run when the main terminal held it).
  if (account?.type !== 'demo' || String(account?.login) === '52046773') {
    console.error(`refused: terminal reports a ${account?.type ?? 'unknown'} account, the journal shows the demo only`);
    process.exit(1);
  }
  history = await tool('get_trading_history_orders', {
    datetime_from: HISTORY_FROM,
    datetime_to: new Date(Date.now() + 86_400_000).toISOString().slice(0, 19),
    include_orders: false,
  });
  open = await tool('get_trading_open_positions', { include_orders: false });
  clock = await tool('get_time_information');
} catch (e) {
  console.error(`FAIL MT5 terminal: ${e.message} — nothing written`);
  process.exit(1);
}

if (!account?.server_connected && account?.balance === undefined) {
  console.error('FAIL terminal returned no account — nothing written');
  process.exit(1);
}

const { trades, cashflow } = reconstruct(history.deals ?? []);

const openPositions = (open.positions ?? []).map((p) => ({
  symbol: p.symbol,
  side: p.action,
  by: p.reason === 'Expert' ? 'ea' : 'manual',
  openTime: iso(p.create_time),
  openPrice: p.price_open,
  volume: p.volume,
  floating: round(num(p.profit) + num(p.swap)),
}));

// Shape of the facts that matter. Floating P&L counts, so while a position is
// open and the market is trading the page (and its "Synced" time) refreshes
// every hour. With nothing open, or over the weekend when prices stand still,
// nothing changes and the hourly job commits nothing.
const material = {
  balance: round(account.balance),
  trades,
  cashflow,
  open: openPositions,
};

let previous = null;
try {
  previous = JSON.parse(await readFile(OUT, 'utf8'));
} catch {}

const previousMaterial = previous && {
  balance: previous.account.balance,
  trades: previous.trades,
  cashflow: previous.cashflow,
  open: previous.openPositions,
};

if (previousMaterial && JSON.stringify(previousMaterial) === JSON.stringify(material)) {
  console.log(`unchanged — ${trades.length} closed trades, ${openPositions.length} open`);
  process.exit(0);
}

const journal = {
  syncedAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
  source: 'MetaTrader 5 terminal on the author’s VPS, read-only',
  account: {
    broker: 'RoboForex',
    platform: 'MetaTrader 5',
    type: account.type, // real / demo, as the terminal reports it
    margin: account.margin_mode,
    // The demo account is in US dollars (the old cent account, before 7 Dec 2026, was in US cents).
    unit: 'USD',
    balance: round(account.balance),
    equity: round(account.equity),
    floating: round(account.profit),
    // The demo terminal's history has no swap/commission per deal (7 Dec 2026): what the balance holds beyond
    // deposits + listed trade profits is shown as its own line, never spread over trades.
    unitemisedCosts: round(account.balance - cashflow.reduce((a, c) => a + c.amount, 0) - trades.reduce((a, t) => a + t.profit, 0)),
    // Broker server clock vs UTC; the daily swap rollover is server midnight.
    serverUtcOffsetMinutes: serverOffset(clock),
  },
  trades,
  cashflow,
  openPositions,
};

await writeFile(OUT, `${JSON.stringify(journal, null, 2)}\n`);
console.log(`wrote ${OUT} — ${trades.length} closed trades, ${cashflow.length} cash movements, ${openPositions.length} open`);
