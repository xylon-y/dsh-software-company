/**
 * Static self-check for the dsh-software-company bundle.
 *
 * Zero third-party dependencies: run with `node scripts/verify.mjs`.
 * Prints one PASS/SKIP/FAIL line per check plus a summary, and sets
 * process.exitCode = 1 when any check fails. Checks over repository-only
 * scaffolding (`.github/`, `.gitignore` — deliberately not published) report
 * SKIP in an installed bundle, so the same script is meaningful in both trees.
 *
 * The YAML is intentionally parsed with small, purpose-built text extractors
 * rather than a YAML library, so the verifier itself stays dependency-free.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Canonical preset table; must stay in sync with cordis.patch.yml. */
const PRESETS = [
  { rowId: 'sc-preset-lead', presetId: 'software-company-lead', file: 'agents/software-team-lead.md', order: 10, lead: true },
  { rowId: 'sc-preset-product-manager', presetId: 'software-company-product-manager', file: 'agents/software-product-manager.md', order: 11, lead: false },
  { rowId: 'sc-preset-architect', presetId: 'software-company-architect', file: 'agents/software-architect.md', order: 12, lead: false },
  { rowId: 'sc-preset-engineer', presetId: 'software-company-engineer', file: 'agents/software-engineer.md', order: 13, lead: false },
  { rowId: 'sc-preset-qa-engineer', presetId: 'software-company-qa-engineer', file: 'agents/software-qa-engineer.md', order: 14, lead: false },
];

const TOOL_NAMES = ['delegate_to_pm', 'delegate_to_architect', 'delegate_to_engineer', 'delegate_to_qa'];
const HOST_RESERVED_IDS = [
  'agent-preset-registry', 'system-prompt', 'skill-filesystem', 'tool-skill',
  'agent-loop', 'persona', 'default', 'standard', 'delegation', 'compaction',
];
const LEGACY_NAMES = /\b(Alice|Bob|Alex|Edward)\b/g;
const WORKBUDDY_MECHANISMS = ['TeamCreate', 'subagent_type', 'TaskCreate', 'Agent(name=', 'shutdown_request'];

/**
 * Authoritative @deepseek-ai/dsh-* package names for DSH 0.3.0-rc.1.
 *
 * SOURCE: @deepseek-ai/dsh-web-app@0.3.0-rc.1 presets/standard.patch.yml @ tag dsh-v0.3.0-rc.1
 * (byte-identical to the alpha.4 preset, which was byte-identical to alpha.3;
 * all 23 packages available at rc.1; the official DeepSeek Harness web-app standard preset).
 * `tool-cordis` exists in the official standard set: this bundle whitelists it for spelling validation
 * but deliberately leaves it unenabled, guarded by the k1 forbidden list.
 *
 * This is a hardcoded copy of the official package set. When the host adds,
 * renames, or removes a package, this table MUST be updated in the same change:
 * a stale table either rejects a valid package or waves a typo through. Any
 * plugin `name:` outside this set (and outside the `cordis:group` sentinel)
 * fails verification, so a package name can never be "guessed by pattern".
 */
const AUTHORITATIVE_PACKAGES = [
  'persona', 'agent-instructions', 'time-context', 'tool-bash', 'tool-pwsh',
  'tool-fs', 'tool-fs-search', 'tool-jobs', 'tool-schedule', 'skill-filesystem',
  'tool-skill', 'command-goal', 'tool-goal', 'plan-mode', 'compaction-basic',
  'command-compact', 'compaction-tool-result-pruner', 'tool-subagent-control',
  'tool-subagent', 'workflow-ptc', 'tool-workflow', 'tool-ask-user', 'tool-todo',
  'tool-web', 'tool-present', 'tool-document', 'tool-cordis', 'plugin-manager/tools',
  'plugin-market/tools',
];
const ALLOWED_PLUGIN_NAMES = new Set([
  ...AUTHORITATIVE_PACKAGES.map((name) => `@deepseek-ai/dsh-${name}`),
  'cordis:group',
]);

const results = [];

/** Thrown by `skip()`; a check carrying it is neither a pass nor a failure. */
class SkipSignal extends Error {}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

/** Abandon this check as not-applicable, with the reason to print. */
function skip(message) {
  throw new SkipSignal(message);
}

function read(rel) {
  return readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
}

function exists(rel) {
  return existsSync(join(ROOT, rel));
}

let cachedPkg;
function pkg() {
  if (cachedPkg === undefined) cachedPkg = JSON.parse(read('package.json'));
  return cachedPkg;
}

/**
 * Read a repository-only artifact, or skip the check when it is legitimately
 * absent. Development scaffolding (`.github/`, `.gitignore`) is deliberately
 * excluded from `files`, so it never reaches an installed bundle; requiring it
 * there would be a false failure, not a defect. Skipping is only allowed when
 * `package.json` really omits the path — an unexpected absence still fails.
 */
function readRepoOnly(rel) {
  if (exists(rel)) return read(rel);
  const published = pkg().files.some((entry) => rel === entry || rel.startsWith(entry.replace(/\/$/, '') + '/'));
  assert(!published, `${rel} missing but listed in package.json files[]`);
  skip(`${rel} not published (repository-only, excluded by files[])`);
}

function record(name, fn) {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail: detail || '' });
  } catch (error) {
    if (error instanceof SkipSignal) {
      results.push({ name, ok: true, skipped: true, detail: error.message });
      return;
    }
    results.push({ name, ok: false, detail: error && error.message ? error.message : String(error) });
  }
}

/** Canonical form shared with the patch generator. */
function normalize(text) {
  const lines = text.split('\n').map((line) => line.replace(/[ \t]+$/g, ''));
  while (lines.length && lines[0] === '') {
    lines.shift();
  }
  while (lines.length && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines.join('\n');
}

/** Returns the raw frontmatter body of a Markdown document. */
function frontmatter(text) {
  const lines = text.split('\n');
  assert(lines[0].trim() === '---', 'frontmatter must start with ---');
  let end = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') {
      end = i;
      break;
    }
  }
  assert(end > 0, 'unterminated frontmatter');
  return lines.slice(1, end).join('\n');
}

/** Returns the Markdown body after the closing frontmatter delimiter. */
function bodyOf(text) {
  const lines = text.split('\n');
  assert(lines[0].trim() === '---', 'frontmatter must start with ---');
  let end = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') {
      end = i;
      break;
    }
  }
  assert(end > 0, 'unterminated frontmatter');
  return lines.slice(end + 1).join('\n');
}

/**
 * Extracts every YAML literal `prefix: |` block, de-indenting it the same way
 * a YAML parser would (common minimal indentation of non-empty lines).
 */
function extractPrefixes(text) {
  const lines = text.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^(\s*)prefix:\s*\|\s*$/);
    if (!match) {
      continue;
    }
    const baseIndent = match[1].length;
    const buffer = [];
    let j = i + 1;
    for (; j < lines.length; j += 1) {
      const line = lines[j];
      if (line.trim() === '') {
        buffer.push(line);
        continue;
      }
      const indent = line.match(/^ */)[0].length;
      if (indent <= baseIndent) {
        break;
      }
      buffer.push(line);
    }
    const nonEmpty = buffer.filter((line) => line.trim() !== '');
    assert(nonEmpty.length > 0, `empty prefix block at line ${i + 1}`);
    const blockIndent = Math.min(...nonEmpty.map((line) => line.match(/^ */)[0].length));
    const body = buffer
      .map((line) => (line.length >= blockIndent ? line.slice(blockIndent) : ''))
      .join('\n');
    blocks.push({ body, line: i + 1 });
    i = j - 1;
  }
  return blocks;
}

/** Splits the patch into one chunk per top-level `sc-preset-*` row. */
function splitPresets(text) {
  const lines = text.split('\n');
  const starts = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (/^ {4}- id: sc-preset-/.test(lines[i])) {
      starts.push(i);
    }
  }
  const blocks = new Map();
  for (let k = 0; k < starts.length; k += 1) {
    const end = k + 1 < starts.length ? starts[k + 1] : lines.length;
    const chunk = lines.slice(starts[k], end).join('\n');
    const idMatch = chunk.match(/^ {4}- id:\s*(\S+)/m);
    assert(idMatch, `cannot read row id at line ${starts[k] + 1}`);
    blocks.set(idMatch[1], chunk);
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// (a) package.json
// ---------------------------------------------------------------------------
record('a1 package.json 可解析且必填字段齐全', () => {
  const pkg = JSON.parse(read('package.json'));
  const required = ['name', 'version', 'type', 'description', 'license', 'repository', 'homepage', 'keywords', 'engines', 'files', 'exports', 'dsh'];
  for (const key of required) {
    assert(Object.prototype.hasOwnProperty.call(pkg, key), `missing field: ${key}`);
  }
  assert(pkg.name === 'dsh-software-company', `name mismatch: ${pkg.name}`);
  assert(pkg.version === '0.7.0', `version mismatch: ${pkg.version}`);
  assert(pkg.type === 'module', 'type must be module');
  assert(pkg.license === 'MIT', 'license must be MIT');
  assert(String(pkg.repository.url || '').includes('xylon-y/dsh-software-company'), 'repository url mismatch');
  assert(String(pkg.homepage).includes('xylon-y/dsh-software-company'), 'homepage mismatch');
  for (const keyword of ['dsh-plugin', 'deepseek-harness', 'dsh', 'agent-preset', 'multi-agent']) {
    assert(pkg.keywords.includes(keyword), `missing keyword: ${keyword}`);
  }
  assert(pkg.exports['./cordis.patch.yml'] === './cordis.patch.yml', 'exports must expose ./cordis.patch.yml');
  assert(pkg.exports['./package.json'] === './package.json', 'exports must expose ./package.json');
  assert(Object.keys(pkg.exports).length === 2, 'exports must expose exactly 2 entries');
  return `name=${pkg.name} version=${pkg.version} exports=2`;
});

record('a2 engines.dsh / engines.node 版本门控', () => {
  const pkg = JSON.parse(read('package.json'));
  assert(typeof pkg.engines.dsh === 'string' && pkg.engines.dsh.includes('0.3.0-rc.1'), 'engines.dsh must contain 0.3.0-rc.1');
  assert(typeof pkg.engines.node === 'string' && pkg.engines.node.includes('24.22.3'), 'engines.node must require >= 24.22.3');
  assert(pkg.engines.node === '^24.22.3 || >=26.13.1', `engines.node exact value: ${pkg.engines.node}`);
  assert(pkg.engines.dsh === '>=0.3.0-rc.1', `engines.dsh exact value: ${pkg.engines.dsh}`);
  return `node=${pkg.engines.node} dsh=${pkg.engines.dsh}`;
});

record('a3 dsh.bundle.patch 指向文件存在', () => {
  const pkg = JSON.parse(read('package.json'));
  const patch = pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch;
  assert(patch === './cordis.patch.yml', `unexpected patch path: ${patch}`);
  assert(exists('cordis.patch.yml'), 'cordis.patch.yml missing');
  return patch;
});

record('a4 files 清单中每个文件都存在', () => {
  const pkg = JSON.parse(read('package.json'));
  assert(Array.isArray(pkg.files) && pkg.files.length > 0, 'files must be a non-empty array');
  for (const entry of pkg.files) {
    assert(exists(entry), `listed file missing: ${entry}`);
  }
  assert(pkg.files.includes('cordis.patch.yml'), 'files must list cordis.patch.yml');
  return `${pkg.files.length} entries verified`;
});

record('a5 无 dependencies / peerDependencies / main', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const key of ['dependencies', 'peerDependencies', 'main', 'types']) {
    assert(!Object.prototype.hasOwnProperty.call(pkg, key), `forbidden field: ${key}`);
  }
  assert(!Object.prototype.hasOwnProperty.call(pkg, 'scripts'), 'package.json must not declare build/run scripts');
  return 'clean';
});

// ---------------------------------------------------------------------------
// (b) cordis.patch.yml top-level structure
// ---------------------------------------------------------------------------
record('b1 patch 顶层恰有一个 - insert:', () => {
  const text = read('cordis.patch.yml');
  const inserts = text.match(/^- insert:\s*$/gm) || [];
  assert(inserts.length === 1, `expected 1 top-level "- insert:", found ${inserts.length}`);
  const operations = text.match(/^- (insert|remove|replace|merge):/gm) || [];
  assert(operations.length === 1, `unexpected extra top-level operations: ${operations.join(', ')}`);
  return '1';
});

record('b2 恰有 5 个 @deepseek-ai/dsh-agent-preset 声明行', () => {
  const text = read('cordis.patch.yml');
  const declarations = text.match(/name:\s*'@deepseek-ai\/dsh-agent-preset'/g) || [];
  assert(declarations.length === 5, `expected 5 preset rows, found ${declarations.length}`);
  return `${declarations.length}`;
});

record('b3 行 id 唯一 + sc- 前缀 + 不与宿主保留 id 冲突', () => {
  const text = read('cordis.patch.yml');
  const ids = [...text.matchAll(/^ {4}- id:\s*(\S+)\s*$/gm)].map((m) => m[1]);
  assert(ids.length === 5, `expected 5 row ids, found ${ids.length}`);
  assert(new Set(ids).size === 5, 'row ids are not unique');
  for (const id of ids) {
    assert(id.startsWith('sc-'), `row id must start with sc-: ${id}`);
    assert(!HOST_RESERVED_IDS.includes(id), `row id collides with host reserved id: ${id}`);
  }
  const expected = PRESETS.map((p) => p.rowId);
  assert(ids.every((id, i) => id === expected[i]), `row id order mismatch: ${ids.join(', ')}`);
  return ids.join(', ');
});

// ---------------------------------------------------------------------------
// (c) preset ids, agentPreset, toolName, delegation topology
// ---------------------------------------------------------------------------
record('c1 5 个 config.id 唯一且符合预期顺序', () => {
  const text = read('cordis.patch.yml');
  const ids = [...text.matchAll(/^ {8}id:\s*(\S+)\s*$/gm)].map((m) => m[1]);
  assert(ids.length === 5, `expected 5 config ids, found ${ids.length}`);
  assert(new Set(ids).size === 5, 'config ids are not unique');
  const expected = PRESETS.map((p) => p.presetId);
  assert(ids.every((id, i) => id === expected[i]), `config id mismatch/order: ${ids.join(', ')}`);
  return ids.join(', ');
});

record('c2 所有 agentPreset 值都在 config.id 集合内', () => {
  const text = read('cordis.patch.yml');
  const values = [...text.matchAll(/agentPreset:\s*(\S+)/g)].map((m) => m[1]);
  assert(values.length === 4, `expected 4 agentPreset values, found ${values.length}`);
  const allowed = new Set(PRESETS.map((p) => p.presetId));
  for (const value of values) {
    assert(allowed.has(value), `unknown agentPreset: ${value}`);
  }
  assert(!allowed.has('software-company-lead') || !values.includes('software-company-lead'), 'lead preset must not be a delegation target');
  return values.join(', ');
});

record('c3 toolName 全局唯一且为 4 个具名委派工具', () => {
  const text = read('cordis.patch.yml');
  const names = [...text.matchAll(/toolName:\s*(\S+)/g)].map((m) => m[1]);
  assert(names.length === 4, `expected 4 toolName values, found ${names.length}`);
  assert(new Set(names).size === 4, 'toolName values are not globally unique');
  assert(names.every((name, i) => name === TOOL_NAMES[i]), `toolName mismatch/order: ${names.join(', ')}`);
  return names.join(', ');
});

record('c4 仅 lead 有 4 个 spawn 委派实例，成员只挂 control', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const spawnRe = /name:\s*'@deepseek-ai\/dsh-tool-subagent'\s*$/gm;
  const controlRe = /name:\s*'@deepseek-ai\/dsh-tool-subagent-control'/g;
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    const spawnCount = (chunk.match(spawnRe) || []).length;
    const controlCount = (chunk.match(controlRe) || []).length;
    assert(controlCount === 1, `${preset.rowId}: expected exactly 1 subagent-control, found ${controlCount}`);
    if (preset.lead) {
      assert(spawnCount === 4, `lead must declare 4 spawn subagent instances, found ${spawnCount}`);
      assert((chunk.match(/provider:\s*spawn/g) || []).length === 4, 'lead must declare provider spawn exactly 4 times');
      // Count only standalone config lines (18-space YAML indent), not the inline
      // `maxDepth: 1` prose reference introduced by the W1 prompt wording.
      assert((chunk.match(/^ {14,}maxDepth:\s*1\s*$/gm) || []).length === 4, 'lead must declare maxDepth 1 exactly 4 times');
      assert(!/provider:\s*fork/.test(chunk), 'lead must not declare a fork provider');
    } else {
      assert(spawnCount === 0, `${preset.rowId}: member preset must NOT contain spawn subagent instances`);
      assert(!/provider:\s*spawn/.test(chunk), `${preset.rowId}: member preset must not declare provider spawn`);
      assert(!/agentPreset:/.test(chunk), `${preset.rowId}: member preset must not declare agentPreset`);
      assert(!/toolName:/.test(chunk), `${preset.rowId}: member preset must not declare toolName`);
    }
  }
  return 'lead=4 spawn, members=0 spawn';
});

// ---------------------------------------------------------------------------
// (d) prompt interpolation safety + DSH conversion hygiene
// ---------------------------------------------------------------------------
record('d1 所有 persona prefix 块不含模板变量起始符', () => {
  const text = read('cordis.patch.yml');
  const prefixes = extractPrefixes(text);
  assert(prefixes.length === 5, `expected 5 prefix blocks, found ${prefixes.length}`);
  for (const block of prefixes) {
    assert(!block.body.includes(String.fromCharCode(123, 123)), `prefix at line ${block.line} contains a template-variable opener`);
  }
  return `${prefixes.length} blocks clean`;
});

record('d2 agents 正文不含模板变量起始符', () => {
  for (const preset of PRESETS) {
    const body = bodyOf(read(preset.file));
    assert(!body.includes(String.fromCharCode(123, 123)), `${preset.file} contains a template-variable opener`);
  }
  return '5 files clean';
});

record('d3 旧英文名已统一为 plugin.json 花名', () => {
  const text = read('cordis.patch.yml');
  const combined = [text, ...PRESETS.map((p) => read(p.file))].join('\n');
  const found = combined.match(LEGACY_NAMES) || [];
  assert(found.length === 0, `legacy names remain: ${[...new Set(found)].join(', ')}`);
  assert(read('agents/software-team-lead.md').includes('齐活林'), 'lead document must name 齐活林');
  return 'clean';
});

record('d4 WorkBuddy 专有机制描述已清理', () => {
  const targets = ['cordis.patch.yml', ...PRESETS.map((p) => p.file)];
  for (const rel of targets) {
    const content = rel.endsWith('.md') ? bodyOf(read(rel)) : read(rel);
    for (const word of WORKBUDDY_MECHANISMS) {
      assert(!content.includes(word), `${rel} still mentions ${word}`);
    }
  }
  return 'clean';
});

// ---------------------------------------------------------------------------
// (e) verbatim persona prefix == agent document body
// ---------------------------------------------------------------------------
record('e1 5 个 prefix 与对应 agents MD 正文逐字一致', () => {
  const text = read('cordis.patch.yml');
  const prefixes = extractPrefixes(text);
  assert(prefixes.length === PRESETS.length, `prefix count ${prefixes.length} != preset count ${PRESETS.length}`);
  for (let i = 0; i < PRESETS.length; i += 1) {
    const fromPatch = normalize(prefixes[i].body);
    const fromMarkdown = normalize(bodyOf(read(PRESETS[i].file)));
    assert(fromPatch === fromMarkdown, `prefix #${i + 1} differs from ${PRESETS[i].file}`);
  }
  return '5/5 exact match';
});

// ---------------------------------------------------------------------------
// (f) agent frontmatter
// ---------------------------------------------------------------------------
record('f1 frontmatter name 与 preset id 对应且有 description', () => {
  for (const preset of PRESETS) {
    const fm = frontmatter(read(preset.file));
    const name = fm.match(/^name:\s*(.+)\s*$/m);
    const description = fm.match(/^description:\s*(.+)\s*$/m);
    assert(name, `${preset.file} missing frontmatter name`);
    assert(description, `${preset.file} missing frontmatter description`);
    assert(name[1].trim() === preset.presetId, `${preset.file} name=${name[1].trim()} != ${preset.presetId}`);
    assert(description[1].trim().length > 0, `${preset.file} empty description`);
  }
  return '5/5 aligned';
});

// ---------------------------------------------------------------------------
// (g) optional skill
// ---------------------------------------------------------------------------
record('g1 SKILL.md frontmatter name kebab-case + description + whenToUse', () => {
  const text = read('skills/software-company-sop/SKILL.md');
  const fm = frontmatter(text);
  const name = fm.match(/^name:\s*(.+)\s*$/m);
  const description = fm.match(/^description:\s*(.+)\s*$/m);
  const whenToUse = fm.match(/^whenToUse:\s*(.+)\s*$/m);
  assert(name, 'SKILL.md missing name');
  assert(description, 'SKILL.md missing description');
  assert(whenToUse, 'SKILL.md missing whenToUse');
  assert(name[1].trim() === 'software-company-sop', `skill name mismatch: ${name[1].trim()}`);
  assert(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name[1].trim()), `name not kebab-case: ${name[1].trim()}`);
  assert(description[1].trim().length > 0, 'SKILL.md description empty');
  return name[1].trim();
});

record('g2 SKILL.md 全文 < 8192 字符', () => {
  const text = read('skills/software-company-sop/SKILL.md');
  assert(text.length < 8192, `SKILL.md length ${text.length} >= 8192`);
  return `${text.length} chars`;
});

// ---------------------------------------------------------------------------
// (h) README install command + target version
// ---------------------------------------------------------------------------
for (const [id, rel] of [['h1', 'README.md'], ['h2', 'README.en.md']]) {
  record(`${id} ${rel} 含安装命令、rc.1 目标、当前版本与新门控`, () => {
    const text = read(rel);
    assert(text.includes('github:xylon-y/dsh-software-company'), `${rel} missing install command`);
    assert(text.includes('0.3.0-rc.1'), `${rel} missing rc.1 target version`);
    assert(text.includes('dsh-v0.3.0-rc.1'), `${rel} missing rc.1 target tag`);
    assert(text.includes(pkg().version), `${rel} missing plugin version ${pkg().version}`);
    assert(text.includes('>=0.3.0-rc.1'), `${rel} missing new dsh gate`);
    assert(text.includes('^24.22.3 || >=26.13.1'), `${rel} missing new node gate`);
    assert(text.includes('node scripts/verify.mjs'), `${rel} missing verify command`);
    assert(text.includes('--dump-config'), `${rel} missing --dump-config self-check`);
    assert(text.includes('excludedSkills'), `${rel} missing the 0.6.0 excludedSkills documentation`);
    assert(text.includes('npm i -g @deepseek-ai/dsh@0.3.0-rc.1'), `${rel} missing explicit rc.1 install hint`);
    return `install + rc.1 target + ${pkg().version} + RC1_INSTALL + new gates + verify + dump-config`;
  });
}

// ---------------------------------------------------------------------------
// extra cross-file consistency checks
// ---------------------------------------------------------------------------
record('i1 每个 preset 的 plugins[0] 为 persona 且 delegation group 正确', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const personas = text.match(/name:\s*'@deepseek-ai\/dsh-persona'/g) || [];
  assert(personas.length === 5, `expected 5 persona plugins, found ${personas.length}`);
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(/^ {10}- id: persona$/m.test(chunk), `${preset.rowId}: plugins[0] must be persona`);
    assert(/^ {14}prefix:\s*\|\s*$/m.test(chunk), `${preset.rowId}: persona prefix block missing`);
    assert(/isolate:[ \t]*\n[ \t]+workflowEngine:[ \t]*true/.test(chunk), `${preset.rowId}: delegation isolate missing`);
    assert(/^ {10}- id: delegation$/m.test(chunk), `${preset.rowId}: delegation group missing`);
  }
  return '5/5';
});

record('i2 order 为 10/11/12/13/14', () => {
  const text = read('cordis.patch.yml');
  const orders = [...text.matchAll(/^ {8}order:\s*(\d+)\s*$/gm)].map((m) => Number(m[1]));
  assert(orders.length === 5, `expected 5 order values, found ${orders.length}`);
  const expected = PRESETS.map((p) => p.order);
  assert(orders.every((v, i) => v === expected[i]), `order mismatch: ${orders.join(', ')}`);
  return orders.join(', ');
});

record('i3 通用工具子集与 compaction group 齐全（官方包名）', () => {
  const text = read('cordis.patch.yml');
  const packages = [
    '@deepseek-ai/dsh-agent-instructions', '@deepseek-ai/dsh-time-context',
    '@deepseek-ai/dsh-tool-bash', '@deepseek-ai/dsh-tool-pwsh',
    '@deepseek-ai/dsh-tool-fs', '@deepseek-ai/dsh-tool-fs-search',
    '@deepseek-ai/dsh-tool-jobs', '@deepseek-ai/dsh-skill-filesystem',
    '@deepseek-ai/dsh-tool-skill', '@deepseek-ai/dsh-tool-todo',
    '@deepseek-ai/dsh-tool-web', '@deepseek-ai/dsh-tool-present',
    '@deepseek-ai/dsh-compaction-basic', '@deepseek-ai/dsh-command-compact',
    '@deepseek-ai/dsh-compaction-tool-result-pruner',
  ];
  for (const name of packages) {
    const count = (text.match(new RegExp(`name: '${name}'`, 'g')) || []).length;
    assert(count === 5, `${name} expected in all 5 presets, found ${count}`);
  }
  assert(/maxBytes:\s*65536/.test(text), 'agent-instructions maxBytes missing');
  assert(/applyPatch:\s*false/.test(text), 'tool-fs applyPatch false missing');
  assert(/sampleOverCapGlobResults:\s*false/.test(text), 'tool-fs-search sampleOverCapGlobResults missing');
  assert(/allowParallelInProgress:\s*true/.test(text), 'tool-todo allowParallelInProgress missing');
  assert(/fetch:\s*true/.test(text), 'tool-web fetch true missing');
  assert(/searchTimeoutMs:\s*60000/.test(text), 'tool-web searchTimeoutMs missing');
  assert((text.match(/thresholdChars:\s*8192/g) || []).length === 5, 'compaction-tool-result-pruner thresholdChars missing');
  assert((text.match(/headChars:\s*4096/g) || []).length === 5, 'compaction-tool-result-pruner headChars missing');
  assert((text.match(/tailChars:\s*1024/g) || []).length === 5, 'compaction-tool-result-pruner tailChars missing');
  return `${packages.length} packages x 5 presets`;
});

record('i4 所有插件包名命中官方白名单（禁止按模式推断）', () => {
  const text = read('cordis.patch.yml');
  // Child and group entry names live at indentation >= 12 and are single-quoted;
  // the preset declaration (indent 6) and the display name (indent 8) are excluded.
  const names = [...text.matchAll(/^ {12,}name:\s*'([^']+)'\s*$/gm)].map((m) => m[1].trim());
  assert(names.length > 0, 'no child plugin names found');
  const unknown = [...new Set(names)].filter((name) => !ALLOWED_PLUGIN_NAMES.has(name));
  assert(unknown.length === 0, `package names outside authoritative list: ${unknown.join(', ')}`);
  return `${new Set(names).size} unique names all whitelisted`;
});

record('i5 shell 工具按宿主平台条件禁用（与官方 standard 一致）', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const bashRe = /disabled:\s*!!js\s+process\.platform\s*===\s*'win32'/;
  const pwshRe = /disabled:\s*!!js\s+process\.platform\s*!==\s*'win32'/;
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(bashRe.test(chunk), `${preset.rowId}: tool-bash platform-conditional disabled missing`);
    assert(pwshRe.test(chunk), `${preset.rowId}: tool-pwsh platform-conditional disabled missing`);
  }
  assert((text.match(/!!js process\.platform === 'win32'/g) || []).length === 5, 'tool-bash disabled expr count != 5');
  assert((text.match(/!!js process\.platform !== 'win32'/g) || []).length === 5, 'tool-pwsh disabled expr count != 5');
  return 'bash/pwsh conditional in 5/5 presets';
});

record('i6 compaction-tool-result-pruner 出现 5 次且无旧包名', () => {
  const text = read('cordis.patch.yml');
  const count = (text.match(/name:\s*'@deepseek-ai\/dsh-compaction-tool-result-pruner'/g) || []).length;
  assert(count === 5, `expected 5 compaction-tool-result-pruner, found ${count}`);
  assert(!text.includes(`'@deepseek-ai/dsh-tool-result-pruner'`), 'legacy @deepseek-ai/dsh-tool-result-pruner package name still present');
  return `${count}`;
});

record('i7 compaction group 均含 isolate（compaction + toolResultPruner）', () => {
  const lines = read('cordis.patch.yml').split('\n');
  const starts = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] === '          - id: compaction') {
      starts.push(i);
    }
  }
  assert(starts.length === 5, `expected 5 compaction groups, found ${starts.length}`);
  for (const start of starts) {
    const block = lines.slice(start, start + 10);
    assert(block.includes('            group: true'), `compaction at line ${start + 1}: group: true missing`);
    assert(block.includes('            isolate:'), `compaction at line ${start + 1}: isolate block missing`);
    assert(block.includes('              compaction: true'), `compaction at line ${start + 1}: isolate.compaction missing`);
    assert(block.includes('              toolResultPruner: true'), `compaction at line ${start + 1}: isolate.toolResultPruner missing`);
    assert(block.indexOf('            isolate:') < block.indexOf('            config:'), `compaction at line ${start + 1}: isolate must precede config`);
  }
  return '5/5 compaction groups isolated';
});

record('i8 delegation group 均含 isolate.workflowEngine', () => {
  const lines = read('cordis.patch.yml').split('\n');
  const starts = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] === '          - id: delegation') {
      starts.push(i);
    }
  }
  assert(starts.length === 5, `expected 5 delegation groups, found ${starts.length}`);
  for (const start of starts) {
    const block = lines.slice(start, start + 10);
    assert(block.includes('            isolate:'), `delegation at line ${start + 1}: isolate block missing`);
    assert(block.includes('              workflowEngine: true'), `delegation at line ${start + 1}: isolate.workflowEngine missing`);
  }
  return '5/5 delegation groups isolated';
});

record('j1 仅 lead 挂 tool-ask-user，成员 0 个', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const askRe = /name:\s*'@deepseek-ai\/dsh-tool-ask-user'/g;
  const total = (text.match(askRe) || []).length;
  assert(total === 1, `expected exactly 1 tool-ask-user in the patch, found ${total}`);
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    const count = (chunk.match(askRe) || []).length;
    if (preset.lead) {
      assert(count === 1, `lead must declare exactly 1 tool-ask-user, found ${count}`);
      assert(/^ {10}- id: tool-ask-user$/m.test(chunk), 'lead: tool-ask-user row id missing');
      assert(/^ {10}- id: tool-present$/m.test(chunk), 'lead: tool-present row id missing');
    } else {
      assert(count === 0, `${preset.rowId}: member preset must NOT declare tool-ask-user`);
      assert(!/tool-ask-user/.test(chunk), `${preset.rowId}: member preset must not mention tool-ask-user`);
    }
  }
  return 'lead=1, members=0';
});

record('j2 5 个 tool-subagent-control 均显式声明 interrupt（lead true / 成员 false）', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const controlRe = /- id: tool-subagent-control\n\s+name: '@deepseek-ai\/dsh-tool-subagent-control'\n\s+config:\n\s+interrupt: (true|false)/g;
  const all = [...text.matchAll(controlRe)];
  assert(all.length === 5, `expected 5 explicit interrupt declarations, found ${all.length}`);
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    const matches = [...chunk.matchAll(controlRe)];
    assert(matches.length === 1, `${preset.rowId}: tool-subagent-control must declare interrupt exactly once, found ${matches.length}`);
    const expected = preset.lead ? 'true' : 'false';
    assert(matches[0][1] === expected, `${preset.rowId}: interrupt must be ${expected}, found ${matches[0][1]}`);
    const declared = (chunk.match(/interrupt:\s*(true|false)/g) || []).length;
    assert(declared === 1, `${preset.rowId}: expected exactly 1 interrupt key, found ${declared}`);
  }
  return 'lead=true, members=false (5/5 explicit)';
});

// ---------------------------------------------------------------------------
// (k) approved capability-enablement matrix (0.3.0)
// ---------------------------------------------------------------------------
const DOCUMENT_ROWS = {
  'software-company-lead': 0,
  'software-company-product-manager': 1,
  'software-company-architect': 0,
  'software-company-engineer': 1,
  'software-company-qa-engineer': 0,
};

record('k1 能力矩阵：goal 仅 lead、document 仅 PM+engineer、编排类与 tool-cordis 零启用', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  const rowCount = (scope, id) => (scope.match(new RegExp(`^ {10}- id: ${id}$`, 'gm')) || []).length;
  const nameCount = (scope, id) => (scope.match(new RegExp(`name: '@deepseek-ai/dsh-${id}'`, 'g')) || []).length;

  for (const id of ['command-goal', 'tool-goal']) {
    const rows = rowCount(text, id);
    const names = nameCount(text, id);
    assert(rows === 1, `${id}: expected exactly 1 row id in the patch, found ${rows}`);
    assert(names === 1, `${id}: expected exactly 1 package name in the patch, found ${names}`);
    for (const preset of PRESETS) {
      const chunk = blocks.get(preset.rowId);
      assert(chunk, `missing preset block: ${preset.rowId}`);
      const found = rowCount(chunk, id);
      if (preset.lead) {
        assert(found === 1, `lead must declare exactly 1 ${id}, found ${found}`);
      } else {
        assert(found === 0, `${preset.rowId}: member preset must NOT declare ${id}`);
        assert(!chunk.includes(id), `${preset.rowId}: preset block must not mention ${id}`);
      }
    }
  }

  const documentRows = rowCount(text, 'tool-document');
  const documentNames = nameCount(text, 'tool-document');
  assert(documentRows === 2, `tool-document: expected exactly 2 rows globally, found ${documentRows}`);
  assert(documentNames === 2, `tool-document: expected exactly 2 package names globally, found ${documentNames}`);
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    const expected = DOCUMENT_ROWS[preset.presetId];
    const found = rowCount(chunk, 'tool-document');
    assert(found === expected, `${preset.rowId}: expected ${expected} tool-document rows, found ${found}`);
    if (expected === 0) {
      assert(!chunk.includes('tool-document'), `${preset.rowId}: preset block must not mention tool-document`);
    }
  }

  for (const forbidden of ['plan-mode', 'tool-schedule', 'workflow-ptc', 'tool-workflow', 'tool-cordis']) {
    const found = (text.match(new RegExp(forbidden, 'g')) || []).length;
    assert(found === 0, `${forbidden} must not appear in cordis.patch.yml, found ${found}`);
  }
  return 'goal=lead only; document=PM+engineer only; plan/schedule/workflow/cordis=0 occurrences';
});

// ---------------------------------------------------------------------------
// (l) 0.3.1 additions: CI gate, .gitignore hygiene, lead fallback section
// ---------------------------------------------------------------------------
record('l1 .github/workflows/verify.yml 存在且扫描范围覆盖 patch 与 verify 命令', () => {
  const rel = '.github/workflows/verify.yml';
  const text = readRepoOnly(rel);
  assert(text.includes('cordis.patch.yml'), `${rel} must scan cordis.patch.yml (persona prefixes live there)`);
  assert(text.includes('node scripts/verify.mjs'), `${rel} must run node scripts/verify.mjs`);
  return 'exists + scan scope + verify command';
});

record('l2 .gitignore 存在且忽略 .tmp/', () => {
  const text = readRepoOnly('.gitignore');
  assert(text.includes('.tmp/'), '.gitignore must ignore .tmp/');
  return '.tmp/ ignored';
});

record('l3 lead 兜底节存在（prefix 与 agents MD 均含「失败与超时兜底」）', () => {
  const prefixes = extractPrefixes(read('cordis.patch.yml'));
  assert(prefixes.length === PRESETS.length, `prefix count ${prefixes.length} != ${PRESETS.length}`);
  assert(prefixes[0].body.includes('失败与超时兜底'), 'lead prefix missing 失败与超时兜底 section');
  assert(read(PRESETS[0].file).includes('失败与超时兜底'), 'agents/software-team-lead.md missing 失败与超时兜底 section');
  return 'present in prefix + agents md';
});

// ---------------------------------------------------------------------------
// (m) 0.5.0 / alpha.4 adaptation: compatibility metadata + honest verification
// ---------------------------------------------------------------------------
record('m1 compatibility.json 版本与目标宿主字段对齐 rc.1', () => {
  const meta = JSON.parse(read('compatibility.json'));
  const version = pkg().version;
  assert(meta.pluginVersion === version, `pluginVersion mismatch: ${meta.pluginVersion} != package.json ${version}`);
  assert(meta.targetHostVersion === '0.3.0-rc.1', `targetHostVersion mismatch: ${meta.targetHostVersion}`);
  assert(meta.targetHostTag === 'dsh-v0.3.0-rc.1', `targetHostTag mismatch: ${meta.targetHostTag}`);
  assert(meta.engines.dsh === '>=0.3.0-rc.1', `engines.dsh floor mismatch: ${meta.engines.dsh}`);
  assert(meta.changeSummaryFrom.to === `${version} / dsh-v0.3.0-rc.1`, `changeSummaryFrom.to mismatch: ${meta.changeSummaryFrom.to}`);
  assert(meta.previousChangeSummary && meta.previousChangeSummary.to === '0.5.0 / dsh-v0.2.3-alpha.4',
    'previousChangeSummary (remote history structure) must be preserved');
  return `plugin=${version} target=0.3.0-rc.1 tag=dsh-v0.3.0-rc.1 floor=rc.1`;
});

record('m2 runtimeVerification 如实标注 rc.3 + alpha.4 实测、rc.5 与 rc.1 仅静态自检', () => {
  const meta = JSON.parse(read('compatibility.json'));
  const text = typeof meta.runtimeVerification === 'string' ? meta.runtimeVerification : '';
  assert(text.includes('0.2.2-rc.3'), 'runtimeVerification missing rc.3 kernel marker');
  assert(text.includes('0.2.2-rc.5'), 'runtimeVerification missing rc.5 history marker');
  assert(text.includes('0.2.3-alpha.4'), 'runtimeVerification missing alpha.4 target marker');
  assert(text.includes('0.3.0-rc.1'), 'runtimeVerification missing rc.1 target marker');
  assert(/STATIC SELF-CHECK/i.test(text), 'runtimeVerification missing static self-check marker');
  assert(!/rc\.5[^.]*(verified on|passed)/i.test(text), 'runtimeVerification must not claim rc.5 runtime verification');
  // alpha.4 gained real-host evidence (remote 0.6.0 achievement); preserve that fact.
  assert(/alpha\.4[^.]*verified on/i.test(text), 'runtimeVerification must record the alpha.4 real-host run');
  assert(!/alpha\.4[^.]*PENDING/i.test(text), 'runtimeVerification still marks alpha.4 as PENDING');
  // rc.1 is static-only: no runtime claim, PENDING retained.
  assert(/NO 0\.3\.0-rc\.1 real-host verification/i.test(text), 'runtimeVerification must deny rc.1 real-host verification');
  assert(!/0\.3\.0-rc\.1[^.]*(verified on|passed)/i.test(text), 'runtimeVerification must not claim rc.1 runtime verification');
  return 'rc.3 + alpha.4 verified / rc.5 + rc.1 static-only';
});

record('m3 两版 README 含 rc.5 搜索路由关键术语', () => {
  const terms = ['llmProvider', 'requestContext()', 'searchProvider', 'Search API', 'Messages'];
  for (const rel of ['README.md', 'README.en.md']) {
    const text = read(rel);
    const hits = terms.filter((term) => text.includes(term));
    assert(hits.length >= 4, `${rel} rc.5 search terms hit ${hits.length}/5: ${hits.join(', ')}`);
  }
  return 'zh + en >= 4/5 search terms';
});

// ---------------------------------------------------------------------------
// (n) 0.5.0 / alpha.4 additions: prompt semantics, wording correctness,
//     migration completeness, and honest verification status
// ---------------------------------------------------------------------------
record('n1 lead SOP 语义锚点完整（prefix 与 agents MD 双侧）', () => {
  const leadPrefix = extractPrefixes(read('cordis.patch.yml'))[0].body;
  const leadMd = read(PRESETS[0].file);
  const anchors = [
    '工作流路由', '快速模式', 'BugFix', '标准 SOP', '部分工作流',
    'IS_PASS', '最多 2 轮', 'TL;DR', '交付概览', '文件清单', '用户下一步建议',
    '消息中转', '失败与超时兜底', '横向协商绕行', '成员结论为准', '严禁行为',
    'delegate_to_pm', 'delegate_to_architect', 'delegate_to_engineer', 'delegate_to_qa',
  ];
  for (const anchor of anchors) {
    assert(leadPrefix.includes(anchor), `lead prefix missing SOP anchor: ${anchor}`);
    assert(leadMd.includes(anchor), `agents/software-team-lead.md missing SOP anchor: ${anchor}`);
  }
  return `${anchors.length} anchors x 2 sides`;
});

record('n2 全文不再断言 send_message 仅父/子或宿主禁止成员直连', () => {
  const targets = [
    'cordis.patch.yml', 'skills/software-company-sop/SKILL.md', 'README.md', 'README.en.md',
    ...PRESETS.map((p) => p.file),
  ];
  const banned = [
    '仅支持直接父/子', '只支持直接父/子', '天然保证成员之间不能互相直连',
    '成员之间天然不能互相直连', '也不能互相直连', '无法互相直连',
    'only supports direct parent/child', 'cannot message each other',
  ];
  for (const rel of targets) {
    const text = read(rel);
    for (const phrase of banned) {
      assert(!text.includes(phrase), `${rel} still asserts the wrong send_message scope: ${phrase}`);
    }
  }
  return `${targets.length} files clean`;
});

record('n3 成员直连纪律约束的新措辞已落地', () => {
  const leadPrefix = extractPrefixes(read('cordis.patch.yml'))[0].body;
  const leadMd = read(PRESETS[0].file);
  // W1/W3 canonical wording bolds 不得 as **不得**; tolerate 0-2 asterisks.
  const disciplineRe = /不得\*{0,2}互相直连/;
  for (const [label, text] of [['lead prefix', leadPrefix], ['lead md', leadMd]]) {
    assert(disciplineRe.test(text), `${label} missing 不得互相直连`);
    assert(/同一 subagent 树|同树/.test(text), `${label} missing subagent-tree scope statement`);
    assert(text.includes('maxDepth: 1'), `${label} missing maxDepth: 1 isolation basis`);
  }
  for (const preset of PRESETS.filter((p) => !p.lead)) {
    assert(disciplineRe.test(read(preset.file)), `${preset.file} missing 不得互相直连`);
  }
  const skill = read('skills/software-company-sop/SKILL.md');
  assert(skill.includes('纪律约束'), 'SKILL.md missing 纪律约束');
  for (const rel of ['README.md', 'README.en.md']) {
    assert(/纪律约束|discipline/.test(read(rel)), `${rel} missing discipline-constraint wording`);
  }
  return 'lead + 4 members + SKILL + 2 READMEs';
});

record('n4 list_agents 容量语义与根代理说明已落地', () => {
  const leadPrefix = extractPrefixes(read('cordis.patch.yml'))[0].body;
  const leadMd = read(PRESETS[0].file);
  for (const [label, text] of [['lead prefix', leadPrefix], ['lead md', leadMd]]) {
    assert(text.includes('running') && text.includes('limit'), `${label} missing running/limit`);
    assert(text.includes('根代理'), `${label} missing root-agent note`);
  }
  return 'running/limit + 根代理 in prefix + md';
});

record('n5 wait_agent 超时合法区间与默认值已写明', () => {
  const leadPrefix = extractPrefixes(read('cordis.patch.yml'))[0].body;
  const leadMd = read(PRESETS[0].file);
  for (const [label, text] of [['lead prefix', leadPrefix], ['lead md', leadMd]]) {
    assert(text.includes('10000') && text.includes('3600000'), `${label} missing 10000-3600000 range`);
    assert(text.includes('30000'), `${label} missing default 30000`);
    assert(text.includes('WAIT_INVALID_TIMEOUT'), `${label} missing WAIT_INVALID_TIMEOUT`);
    assert(!text.includes('30–60 分钟'), `${label} still uses the vague 30–60 分钟 phrasing`);
  }
  return 'range + default + error code in prefix + md';
});

record('n6 兜底节错误分类含 CONTENT_REFUSED 与 INVALID_TOOL_ARGUMENTS', () => {
  const leadPrefix = extractPrefixes(read('cordis.patch.yml'))[0].body;
  const leadMd = read(PRESETS[0].file);
  for (const [label, text] of [['lead prefix', leadPrefix], ['lead md', leadMd]]) {
    assert(text.includes('CONTENT_REFUSED'), `${label} missing CONTENT_REFUSED`);
    assert(text.includes('INVALID_TOOL_ARGUMENTS'), `${label} missing INVALID_TOOL_ARGUMENTS`);
    assert(/默认.*重试|默认可重试|默认重试策略/.test(text), `${label} must note INVALID_TOOL_ARGUMENTS is retryable by default`);
  }
  return 'CONTENT_REFUSED + INVALID_TOOL_ARGUMENTS + retryable note';
});

record('n7 tool-fs applyPatch: false 恰好 5 次（alpha.4 起删键即等于开启）', () => {
  const text = read('cordis.patch.yml');
  const count = (text.match(/applyPatch:\s*false/g) || []).length;
  assert(count === 5, `expected exactly 5 applyPatch: false, found ${count}`);
  return `${count}`;
});

record('n8 tool-office 零残留、tool-document 恰好 2 行（PM + engineer）', () => {
  const text = read('cordis.patch.yml');
  assert(!text.includes('tool-office'), 'cordis.patch.yml still references tool-office');
  for (const legacy of ['office_render', 'office_convert', 'office_recalculate']) {
    assert(!text.includes(legacy), `cordis.patch.yml still references legacy tool ${legacy}`);
  }
  const rows = (text.match(/^ {10}- id: tool-document$/gm) || []).length;
  const names = (text.match(/name: '@deepseek-ai\/dsh-tool-document'/g) || []).length;
  assert(rows === 2, `expected 2 tool-document rows, found ${rows}`);
  assert(names === 2, `expected 2 tool-document package names, found ${names}`);
  return `tool-office=0, tool-document rows=${rows} names=${names}`;
});

// n9 keeps the verification-status wording honest in BOTH directions: alpha.4 now
// has real-host evidence (so stale "not yet verified / PENDING" wording must be gone),
// while rc.5 never got its own run (so no rc.5 runtime claim may appear).
record('n9 验证状态表述与事实一致（alpha.4 已真机 / rc.5 仍仅静态）', () => {
  const targets = [
    'compatibility.json', 'README.md', 'README.en.md', 'cordis.patch.yml',
    'skills/software-company-sop/SKILL.md', ...PRESETS.map((p) => p.file),
  ];
  const stale = [
    /alpha\.4[^。\n]{0,30}(尚未|没有|无)[^。\n]{0,10}(真机|实测|验证)/,
    /alpha\.4[^.\n]{0,30}(not verified|no real-host|PENDING)/i,
  ];
  const unsupported = [
    /rc\.5[^。\n]{0,40}(已实测|实测通过|已验证|真机验证通过)/,
    /rc\.5[^.\n]{0,40}(verified on|has been verified)/i,
  ];
  for (const rel of targets) {
    const text = read(rel);
    for (const re of stale) {
      assert(!re.test(text), `${rel} still marks alpha.4 as unverified`);
    }
    for (const re of unsupported) {
      assert(!re.test(text), `${rel} claims rc.5 runtime verification`);
    }
  }
  return `${targets.length} files consistent`;
});

record('n10 CI node-version 与 engines 一致（仓库专属文件）', () => {
  const wf = readRepoOnly('.github/workflows/verify.yml');
  assert(!wf.includes('24.9.0'), '.github/workflows/verify.yml still pins 24.9.0');
  assert(wf.includes('24.22.3'), '.github/workflows/verify.yml must pin 24.22.3');
  assert(!wf.includes('@deepseek-ai/dsh@0.2.2-rc.3'), 'commented e2e job still installs rc.3');
  assert(wf.includes('@deepseek-ai/dsh@0.3.0-rc.1'), 'commented e2e job must reference rc.1');
  return 'CI=24.22.3, e2e job pinned to rc.1';
});

record('n11 engines 与 README 无过期兼容声明', () => {
  const pkgJson = pkg();
  assert(pkgJson.engines.node === '^24.22.3 || >=26.13.1', `engines.node mismatch: ${pkgJson.engines.node}`);
  assert(pkgJson.engines.dsh === '>=0.3.0-rc.1', `engines.dsh mismatch: ${pkgJson.engines.dsh}`);
  for (const rel of ['README.md', 'README.en.md']) {
    const text = read(rel);
    for (const stale of ['rc.3 / rc.4 宿主继续兼容', 'rc.3 / rc.4 宿主仍兼容',
      'rc.3 / rc.4 hosts remain compatible', 'alpha.4 宿主继续兼容', 'alpha.4 hosts remain compatible']) {
      assert(!text.includes(stale), `${rel} still claims rc.3/rc.4/alpha.4 compatibility: ${stale}`);
    }
  }
  return 'engines aligned, no stale compatibility claim';
});

record('n12 tool-skill 按 preset 收窄技能目录（excludedSkills 矩阵）', () => {
  const text = read('cordis.patch.yml');
  const blocks = splitPresets(text);
  // Host contract being relied on: @deepseek-ai/dsh-tool-skill Config.excludedSkills
  // omits exact skill names from that agent's catalog, its named `skill` loads, and
  // user `/name` invocations. The catalog is emitted per agent scope, so a per-preset
  // row config is the only way to stop a member from loading a skill whose tools the
  // preset does not enable (e.g. `office` -> document_* on a preset without tool-document).
  const EXPECTED = {
    'software-company-lead': ['office'],
    'software-company-product-manager': ['software-company-sop'],
    'software-company-architect': ['office', 'software-company-sop'],
    'software-company-engineer': ['software-company-sop'],
    'software-company-qa-engineer': ['office', 'software-company-sop'],
  };
  const rowRe = /^ {10}- id: tool-skill\n {12}name: '@deepseek-ai\/dsh-tool-skill'\n {12}config:\n {14}excludedSkills:\n((?: {16}- \S+\n?)+)/m;
  let configured = 0;
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    const m = chunk.match(rowRe);
    assert(m, `${preset.rowId}: tool-skill row must carry an explicit excludedSkills config`);
    configured += 1;
    const listed = [...m[1].matchAll(/- (\S+)/g)].map((x) => x[1]);
    assert(new Set(listed).size === listed.length, `${preset.rowId}: duplicate entries in excludedSkills`);
    const expected = EXPECTED[preset.presetId];
    assert(listed.length === expected.length && expected.every((n) => listed.includes(n)),
      `${preset.rowId}: excludedSkills ${JSON.stringify(listed)} != expected ${JSON.stringify(expected)}`);
    // A preset that omits a skill from its catalog must not enable that skill's tools either.
    if (!listed.includes('office')) {
      assert(/^ {10}- id: tool-document$/m.test(chunk), `${preset.rowId}: keeps office but has no tool-document row`);
    } else {
      assert(!/^ {10}- id: tool-document$/m.test(chunk), `${preset.rowId}: excludes office yet still enables tool-document`);
    }
    // The SOP card is a lead-side aid: no member prompt may instruct loading it
    // (the host-level exclusion already blocks the load; this keeps the prose honest).
    if (!preset.lead) {
      const prose = extractPrefixes(chunk);
      for (const block of prose) {
        assert(!block.body.includes('software-company-sop'),
          `${preset.rowId}: member persona prefix must not name the optional SOP skill`);
      }
    }
  }
  assert((text.match(/^ {10}- id: tool-skill$/gm) || []).length === 5, 'expected exactly 5 tool-skill rows');
  assert(configured === 5, `only ${configured}/5 tool-skill rows configured`);
  return '5/5 rows configured; office follows tool-document distribution';
});

record('n13 rc.1 破坏性字段零出现且 4 委派实例四字段不变', () => {
  const text = read('cordis.patch.yml');
  // 精确匹配 YAML 键（含行内值，如 "persona: xxx"），不得用 includes('persona')（会命中 dsh-persona 包名与 prose）
  assert(!/^[ \t]*(persona|toolFilter)[ \t]*:/m.test(text),
    'cordis.patch.yml reintroduced rc.1-removed field persona:/toolFilter:');
  const blocks = splitPresets(text);
  for (const preset of PRESETS) {
    const chunk = blocks.get(preset.rowId);
    assert(chunk, `missing preset block: ${preset.rowId}`);
    if (preset.lead) {
      for (const [label, re] of [
        ['provider: spawn', /^ {18}provider:\s*spawn\s*$/gm],
        ['toolName', /^ {18}toolName:\s*\S+\s*$/gm],
        ['agentPreset', /^ {18}agentPreset:\s*\S+\s*$/gm],
        ['maxDepth: 1', /^ {18}maxDepth:\s*1\s*$/gm],
      ]) {
        assert((chunk.match(re) || []).length === 4, `lead ${label} must appear exactly 4 times`);
      }
    } else {
      assert(!/^ {18}provider:\s*spawn\s*$/gm.test(chunk), `${preset.rowId}: no spawn instance`);
    }
  }
  return 'persona=0 toolFilter=0 lead-spawn-fields=4x4 members=0';
});

record('n14 rc.1 运行时结论零命中 + 环境诚实性标注落地', () => {
  const targets = ['compatibility.json', 'README.md', 'README.en.md', 'cordis.patch.yml',
    'skills/software-company-sop/SKILL.md', ...PRESETS.map((p) => p.file)];
  const banned = [
    /0\.3\.0-rc\.1[^。\n]{0,40}(已实测|实测通过|已验证|真机验证通过|已适配并实测)/,
    /0\.3\.0-rc\.1[^.\n]{0,40}(verified on|has been verified|runtime[- ]tested|passed on real)/i,
    /rc\.1[^。\n]{0,40}(已实测|真机验证通过)/,
  ];
  for (const rel of targets) {
    const text = read(rel);
    for (const re of banned) {
      assert(!re.test(text), `${rel} claims rc.1 runtime verification: ${re}`);
    }
  }
  // 正向：如实标注必须落地（缺一即 FAIL）
  const meta = JSON.parse(read('compatibility.json'));
  const rv = typeof meta.runtimeVerification === 'string' ? meta.runtimeVerification : '';
  assert(rv.includes('0.3.0-rc.1') && /STATIC SELF-CHECK/i.test(rv),
    'runtimeVerification must mark rc.1 STATIC SELF-CHECK');
  assert(/NO 0\.3\.0-rc\.1 real-host verification/i.test(rv) && /PENDING/i.test(rv),
    'runtimeVerification must deny rc.1 real-host verification');
  assert(read('README.md').includes('无 rc.1 真机验证'), 'README.md limitation #1 missing rc.1 honest note');
  assert(/NO 0\.3\.0-rc\.1 real-host verification/i.test(read('README.en.md')),
    'README.en.md limitation #1 missing rc.1 honest note');
  return `${targets.length} files clean + honest notes present`;
});

record('n15 两版 README 首行跨语言链接为可点击行内链接', () => {
  const cases = [
    ['README.md', 'README.en.md', '[README.en.md](README.en.md)'],
    ['README.en.md', 'README.md', '[README.md](README.md)'],
  ];
  for (const [rel, target, inline] of cases) {
    const text = read(rel);
    assert(text.includes(inline), `${rel}:3 must use inline link ${inline}`);
    // 禁止残留无定义的引用式链接 [README.xx.md]（后面不跟 '('）
    const ref = new RegExp(`\\[${target.replace('.', '\\.')}\\](?!\\()`);
    assert(!ref.test(text), `${rel} still has undefined reference-style link [${target}]`);
    assert(exists(target), `${rel} link target ${target} missing`);
  }
  return 'zh + en inline cross-links';
});

record('n16 5 成员关键能力锚点双侧存在', () => {
  const prefixes = extractPrefixes(read('cordis.patch.yml'));
  const anchorsByPreset = {
    'software-company-product-manager': ['PRD 分档', '简单 PRD', '完整 PRD', 'quadrantChart', 'Open Questions', '团队协作', 'send_message'],
    'software-company-architect': ['Part A', 'Part B', 'classDiagram', 'sequenceDiagram', '不超过 5 个任务', 'Output Format', '团队协作', '能力边界'],
    // 工程师正文用英文标题 "Global Consistency Review" 与 "max 2 iterations"；
    // 「全局一致性审查」/「最多 2 轮」仅出现在 frontmatter 或 lead，正文两侧未命中，故按实测词表定稿。
    'software-company-engineer': ['ALL-AT-ONCE', 'IS_PASS', 'Global Consistency Review', 'max 2 iterations', 'Cross-platform shell', '团队协作', '能力边界'],
    'software-company-qa-engineer': ['Smart Routing', 'Engineer', 'NoOne', 'Known Issues', 'MAX 2 ROUNDS', 'Test Report', '团队协作', '能力边界'],
  };
  for (let i = 0; i < PRESETS.length; i += 1) {
    const preset = PRESETS[i];
    const anchors = anchorsByPreset[preset.presetId];
    if (!anchors) continue; // lead -> n1
    const prefix = prefixes[i].body;
    const md = read(preset.file);
    for (const a of anchors) {
      assert(prefix.includes(a), `${preset.presetId} prefix missing anchor: ${a}`);
      assert(md.includes(a), `${preset.file} missing anchor: ${a}`);
    }
  }
  return '4 members x anchors x 2 sides';
});

// ---------------------------------------------------------------------------
// report
// ---------------------------------------------------------------------------
let passed = 0;
let skipped = 0;
for (const item of results) {
  const tag = item.skipped ? 'SKIP' : item.ok ? 'PASS' : 'FAIL';
  const suffix = item.detail ? ` - ${item.detail}` : '';
  console.log(`[${tag}] ${item.name}${suffix}`);
  if (item.skipped) {
    skipped += 1;
  }
  if (item.ok) {
    passed += 1;
  }
}
console.log('');
console.log(`Summary: ${passed}/${results.length} checks passed (${skipped} skipped: repository-only files)`);
if (passed !== results.length) {
  console.log('RESULT: FAIL');
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS');
}
