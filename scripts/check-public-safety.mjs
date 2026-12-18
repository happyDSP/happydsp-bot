#!/usr/bin/env node
// Public-safety check for the happyDSP plugin repository.
// Pure Node 20+, zero npm dependencies.
//
// 1. Validates manifests (plugin.json, .cursor-plugin/plugin.json, mcp.json),
//    bot templates (templates/*.json), and skill frontmatter (skills/*/SKILL.md).
// 2. Scans every repo file for secrets, disallowed URLs, and blocked wording.
//
// Exits 0 with a summary on pass, 1 with a list of violations on failure.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SELF = 'scripts/check-public-safety.mjs';

const MCP_URL = 'https://mcp.happydsp.com/mcp';
const REPO_URL = 'https://github.com/happyDSP/happydsp-bot';
const SITE_URL = 'https://happydsp.com';
const SCHEMA_URL = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';

const violations = [];
const fail = (file, line, rule, detail = '') =>
  violations.push({ file, line, rule, detail });

const toPosix = (p) => p.split(sep).join('/');

// ---------------------------------------------------------------------------
// File discovery
// ---------------------------------------------------------------------------

const SKIP_DIRS = new Set(['.git', 'node_modules']);
const BINARY_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.zip', '.woff', '.woff2', '.ttf', '.pdf']);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const abs = join(dir, entry);
    const st = statSync(abs);
    if (st.isDirectory()) walk(abs, out);
    else if (st.isFile()) out.push(toPosix(relative(ROOT, abs)));
  }
  return out;
}

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function loadJson(rel) {
  if (!existsSync(join(ROOT, rel))) {
    fail(rel, 0, 'missing-file', 'required file not found');
    return null;
  }
  try {
    return JSON.parse(read(rel));
  } catch (err) {
    fail(rel, 0, 'invalid-json', err.message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isStrArray = (v) => Array.isArray(v) && v.every(isStr);
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function checkKeys(file, obj, allowed, required, where = '') {
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) fail(file, 0, 'unknown-key', `${where}"${k}" is not allowed`);
  }
  for (const k of required) {
    if (!(k in obj)) fail(file, 0, 'missing-key', `${where}"${k}" is required`);
  }
}

function checkAuthor(file, author) {
  if (!isObj(author)) return fail(file, 0, 'invalid-field', '"author" must be an object');
  checkKeys(file, author, ['name', 'url'], ['name'], 'author.');
  if (!isStr(author.name)) fail(file, 0, 'invalid-field', 'author.name must be a non-empty string');
  if ('url' in author && author.url !== SITE_URL)
    fail(file, 0, 'invalid-field', `author.url must be ${SITE_URL}`);
}

// ---------------------------------------------------------------------------
// plugin.json (Agent Plugins 1.0.0, additionalProperties: false)
// ---------------------------------------------------------------------------

function validateAgentPlugin() {
  const file = 'plugin.json';
  const p = loadJson(file);
  if (!isObj(p)) return p === null ? undefined : fail(file, 0, 'invalid-json', 'root must be an object');
  const allowed = ['$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords'];
  checkKeys(file, p, allowed, ['name', 'version', 'description']);
  if ('$schema' in p && p.$schema !== SCHEMA_URL) fail(file, 0, 'invalid-field', `$schema must be ${SCHEMA_URL}`);
  if (p.name !== 'happydsp') fail(file, 0, 'invalid-field', 'name must be "happydsp"');
  if (p.version !== '0.1.0') fail(file, 0, 'invalid-field', 'version must be "0.1.0"');
  if (!isStr(p.description)) fail(file, 0, 'invalid-field', 'description must be a non-empty string');
  if ('author' in p) checkAuthor(file, p.author);
  if ('homepage' in p && p.homepage !== REPO_URL && p.homepage !== SITE_URL)
    fail(file, 0, 'invalid-field', 'homepage must be the public repo or site URL');
  if ('repository' in p && p.repository !== REPO_URL) fail(file, 0, 'invalid-field', `repository must be ${REPO_URL}`);
  if (p.license !== 'MIT') fail(file, 0, 'invalid-field', 'license must be "MIT"');
  if ('keywords' in p && !isStrArray(p.keywords)) fail(file, 0, 'invalid-field', 'keywords must be an array of strings');
}

// ---------------------------------------------------------------------------
// .cursor-plugin/plugin.json
// ---------------------------------------------------------------------------

function validateCursorPlugin() {
  const file = '.cursor-plugin/plugin.json';
  const p = loadJson(file);
  if (!isObj(p)) return p === null ? undefined : fail(file, 0, 'invalid-json', 'root must be an object');
  const allowed = ['name', 'displayName', 'version', 'description', 'author', 'homepage', 'repository', 'license',
    'logo', 'keywords', 'category', 'tags', 'skills', 'mcpServers'];
  checkKeys(file, p, allowed, allowed);
  if (p.name !== 'happydsp') fail(file, 0, 'invalid-field', 'name must be "happydsp"');
  if (p.displayName !== 'happyDSP') fail(file, 0, 'invalid-field', 'displayName must be "happyDSP"');
  if (typeof p.version !== 'string' || !SEMVER.test(p.version)) fail(file, 0, 'invalid-field', 'version must be semver');
  if (!isStr(p.description)) fail(file, 0, 'invalid-field', 'description must be a non-empty string');
  if ('author' in p) checkAuthor(file, p.author);
  if (p.homepage !== REPO_URL) fail(file, 0, 'invalid-field', `homepage must be ${REPO_URL}`);
  if (p.repository !== REPO_URL) fail(file, 0, 'invalid-field', `repository must be ${REPO_URL}`);
  if (p.license !== 'MIT') fail(file, 0, 'invalid-field', 'license must be "MIT"');
  if (!isStrArray(p.keywords)) fail(file, 0, 'invalid-field', 'keywords must be an array of strings');
  if (!isStrArray(p.tags)) fail(file, 0, 'invalid-field', 'tags must be an array of strings');
  if (p.category !== 'operations') fail(file, 0, 'invalid-field', 'category must be "operations"');
  if (!isStr(p.logo) || !existsSync(join(ROOT, p.logo))) fail(file, 0, 'invalid-field', 'logo must point to an existing file');
  if (!isStr(p.skills) || !existsSync(join(ROOT, p.skills))) fail(file, 0, 'invalid-field', 'skills must point to an existing directory');
  if (!isStr(p.mcpServers) || !existsSync(join(ROOT, p.mcpServers))) fail(file, 0, 'invalid-field', 'mcpServers must point to an existing file');

  // Version must match the Agent Plugins manifest.
  try {
    const root = JSON.parse(read('plugin.json'));
    if (root.version !== p.version) fail(file, 0, 'version-mismatch', 'version must match plugin.json');
  } catch { /* reported by validateAgentPlugin */ }
}

// ---------------------------------------------------------------------------
// mcp.json
// ---------------------------------------------------------------------------

function validateMcp() {
  const file = 'mcp.json';
  const m = loadJson(file);
  if (!isObj(m)) return m === null ? undefined : fail(file, 0, 'invalid-json', 'root must be an object');
  checkKeys(file, m, ['mcpServers'], ['mcpServers']);
  if (!isObj(m.mcpServers)) return fail(file, 0, 'invalid-field', 'mcpServers must be an object');
  const names = Object.keys(m.mcpServers);
  if (names.length === 0) fail(file, 0, 'invalid-field', 'mcpServers must define at least one server');
  for (const name of names) {
    const s = m.mcpServers[name];
    if (!isObj(s)) { fail(file, 0, 'invalid-field', `mcpServers.${name} must be an object`); continue; }
    checkKeys(file, s, ['type', 'url'], ['type', 'url'], `mcpServers.${name}.`);
    if (s.type !== 'http') fail(file, 0, 'invalid-field', `mcpServers.${name}.type must be "http"`);
    if (s.url !== MCP_URL) fail(file, 0, 'invalid-field', `mcpServers.${name}.url must be ${MCP_URL}`);
  }
}

// ---------------------------------------------------------------------------
// templates/*.json
// ---------------------------------------------------------------------------

function validateTemplates(files) {
  const templates = files.filter((f) => /^templates\/[^/]+\.json$/.test(f));
  if (templates.length === 0) fail('templates/', 0, 'missing-file', 'no templates found');
  const allowed = ['id', 'name', 'description', 'instructions', 'memories', 'skillPaths', 'gettingStartedSkill', 'routines'];
  const required = ['id', 'name', 'description', 'instructions', 'memories', 'skillPaths', 'routines'];
  for (const file of templates) {
    const t = loadJson(file);
    if (!isObj(t)) { if (t !== null) fail(file, 0, 'invalid-json', 'root must be an object'); continue; }
    checkKeys(file, t, allowed, required);
    const expectedId = file.slice('templates/'.length, -'.json'.length);
    if (t.id !== expectedId) fail(file, 0, 'invalid-field', `id must equal file name "${expectedId}"`);
    for (const k of ['name', 'description', 'instructions']) {
      if (!isStr(t[k])) fail(file, 0, 'invalid-field', `${k} must be a non-empty string`);
    }
    if (!isStrArray(t.memories) || t.memories.length === 0) fail(file, 0, 'invalid-field', 'memories must be a non-empty array of strings');
    if (!isStrArray(t.skillPaths)) fail(file, 0, 'invalid-field', 'skillPaths must be an array of strings');
    else for (const sp of t.skillPaths) {
      if (!existsSync(join(ROOT, sp, 'SKILL.md'))) fail(file, 0, 'invalid-field', `skillPaths entry "${sp}" has no SKILL.md`);
    }
    if ('gettingStartedSkill' in t) {
      if (!isStr(t.gettingStartedSkill) || !existsSync(join(ROOT, 'skills', t.gettingStartedSkill, 'SKILL.md')))
        fail(file, 0, 'invalid-field', 'gettingStartedSkill must name an existing skill');
    }
    if (!Array.isArray(t.routines)) { fail(file, 0, 'invalid-field', 'routines must be an array'); continue; }
    t.routines.forEach((r, i) => {
      const where = `routines[${i}].`;
      if (!isObj(r)) return fail(file, 0, 'invalid-field', `${where} must be an object`);
      checkKeys(file, r, ['name', 'description', 'trigger', 'schedule', 'prompt'], ['name', 'trigger', 'prompt'], where);
      if (!['webhook', 'schedule', 'manual'].includes(r.trigger))
        fail(file, 0, 'invalid-field', `${where}trigger must be webhook, schedule, or manual`);
      // Webhook routines must never embed a URL or key.
      if (r.trigger === 'webhook' && 'schedule' in r)
        fail(file, 0, 'invalid-field', `${where}webhook routines must not define a schedule`);
    });
  }
}

// ---------------------------------------------------------------------------
// skills/*/SKILL.md frontmatter
// ---------------------------------------------------------------------------

function validateSkills() {
  const dir = join(ROOT, 'skills');
  if (!existsSync(dir)) return fail('skills/', 0, 'missing-file', 'skills directory not found');
  const skillDirs = readdirSync(dir).filter((d) => statSync(join(dir, d)).isDirectory());
  if (skillDirs.length === 0) fail('skills/', 0, 'missing-file', 'no skills found');
  for (const d of skillDirs) {
    const file = `skills/${d}/SKILL.md`;
    if (!existsSync(join(ROOT, file))) { fail(file, 0, 'missing-file', 'SKILL.md not found'); continue; }
    const text = read(file).replace(/\r\n/g, '\n');
    const m = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!m) { fail(file, 1, 'skill-frontmatter', 'missing YAML frontmatter'); continue; }
    const fields = {};
    for (const line of m[1].split('\n')) {
      const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (kv) fields[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
    }
    if (!fields.name) fail(file, 1, 'skill-frontmatter', 'frontmatter "name" is required');
    else {
      if (!NAME_RE.test(fields.name)) fail(file, 1, 'skill-frontmatter', 'name must be kebab-case');
      if (fields.name !== d) fail(file, 1, 'skill-frontmatter', `name "${fields.name}" must match folder "${d}"`);
    }
    if (!fields.description) fail(file, 1, 'skill-frontmatter', 'frontmatter "description" is required');
  }
}

// ---------------------------------------------------------------------------
// Content scan
// ---------------------------------------------------------------------------

const SECRET_RULES = [
  ['secret:aws-access-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['secret:github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}/],
  ['secret:jwt', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ['secret:bearer-token', /\bBearer\s+[A-Za-z0-9._~+/=-]{16,}/i],
  ['secret:private-key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  ['secret:slack-token', /\bxox[abposr]-[A-Za-z0-9-]{10,}/],
  ['secret:openai-style-key', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['secret:hardcoded-credential',
    /\b(?:password|passwd|pwd|secret|client_secret|api[_-]?key|access[_-]?token|auth[_-]?token)\b["']?\s*[:=]\s*["'][^"'\s]{4,}["']/i],
];

const WORDING_RULES = [
  ['blocked-word:amazon', /amazon/i],
  ['blocked-word:amzl', /amzl/i],
  ['blocked-word:scrape', /scrap(?:e|er|ers|ing|ed)\b/i],
  ['blocked-word:cookie', /cookies?\b/i],
  ['blocked-word:session-token', /session[\s_-]?token/i],
  ['blocked-word:browser-session', /browser[\s_-]?session/i],
  ['blocked-word:sync_cookies', /sync_cookies/i],
  ['blocked-word:chromeUser', /chromeuser/i],
  ['blocked-word:cortex', /cortex/i],
  ['blocked-word:logistics.', /logistics\./i],
  ['blocked-repo-name', /MCP-ServerOwner|happyDSP-apis|happyDSP-ChatServer|happyDSP-web-admin|happyDSP-Chrome-Extension/i],
  ['email-address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
];

const PATH_RULES = [
  ['internal-api-path', /\/api\/v\d+\//i],
  ['internal-path:app-version', /app-version\//i],
  ['internal-path:extension-history', /extension-history\//i],
  ['local-host', /\blocalhost\b|127\.0\.0\.1|0\.0\.0\.0/i],
  ['storage-bucket', /\bs3:\/\/|\.s3[.-][a-z0-9-]*\.?amazonaws\.com|\bs3\.amazonaws\.com/i],
];

const URL_EXACT = new Set([MCP_URL, REPO_URL, SCHEMA_URL, SITE_URL, `${SITE_URL}/`]);
const URL_PREFIXES = ['https://x.ai/', 'https://grok.com/'];
// XML namespace identifiers required by SVG files (never fetched).
const XML_NAMESPACES = new Set(['http://www.w3.org/2000/svg']);
const URL_RE = /https?:\/\/[^\s"'<>()\[\]{}`|\\,]+/gi;

function urlAllowed(raw) {
  const url = raw.replace(/[.,;:!?*_]+$/, '');
  if (URL_EXACT.has(url)) return true;
  if (XML_NAMESPACES.has(url)) return true;
  if (url === 'https://x.ai' || url === 'https://grok.com') return true;
  return URL_PREFIXES.some((p) => url.startsWith(p));
}

function scanFile(file) {
  if (BINARY_EXT.has(extname(file).toLowerCase())) return;
  const buf = readFileSync(join(ROOT, file));
  if (buf.includes(0)) return; // binary
  const lines = buf.toString('utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    const n = i + 1;
    for (const [rule, re] of [...SECRET_RULES, ...WORDING_RULES, ...PATH_RULES]) {
      const m = line.match(re);
      if (m) fail(file, n, rule, m[0].length > 60 ? `${m[0].slice(0, 57)}...` : m[0]);
    }
    for (const m of line.matchAll(URL_RE)) {
      if (!urlAllowed(m[0])) fail(file, n, 'disallowed-url', m[0]);
    }
  });
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const files = walk(ROOT).sort();

validateAgentPlugin();
validateCursorPlugin();
validateMcp();
validateTemplates(files);
validateSkills();

const scanned = files.filter((f) => f !== SELF);
scanned.forEach(scanFile);

if (violations.length > 0) {
  console.error(`✖ Public safety check failed with ${violations.length} violation(s):\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}  [${v.rule}]${v.detail ? `  ${v.detail}` : ''}`);
  }
  process.exit(1);
}

const skillCount = readdirSync(join(ROOT, 'skills')).length;
const templateCount = files.filter((f) => /^templates\/[^/]+\.json$/.test(f)).length;
console.log('✔ Public safety check passed');
console.log(`  manifests:  plugin.json, .cursor-plugin/plugin.json, mcp.json`);
console.log(`  skills:     ${skillCount}`);
console.log(`  templates:  ${templateCount}`);
console.log(`  files scanned: ${scanned.length}`);
