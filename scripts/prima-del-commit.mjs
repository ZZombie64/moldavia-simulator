// Da fare prima di ogni commit: `npm run controllo`. Guarda se si sta per pestare il lavoro di altri e se
// c'è la voce nel diario (docs/diario). Claude Code lo lancia da solo a ogni `git commit`
// (.claude/settings.json, con --hook): se qualcosa non va il commit non parte e il perché lo legge Claude.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const hook = process.argv.includes('--hook');
let cwd = process.cwd();
if (hook) {
  const call = JSON.parse(readFileSync(0, 'utf8'));
  // anche in mezzo ad altri comandi: git add -A && git -c x=y commit …
  const commit = /(^|[\n;&|(]\s*)git(\s+-[cC]\s+\S+|\s+--?[\w-]+(=\S+)?)*\s+commit(\s|$)/;
  if (!commit.test(call.tool_input?.command ?? '')) process.exit(0);
  cwd = call.cwd ?? cwd;
}
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return '';
  }
};
const list = (text) => text.split('\n').filter(Boolean);
cwd = git('rev-parse', '--show-toplevel');

const stop = [];
const warn = [];
try {
  execFileSync('git', ['fetch', '--quiet', '--prune', 'origin'], {
    cwd,
    stdio: 'pipe',
    timeout: 20_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
} catch {
  warn.push('Non riesco a leggere GitHub: il confronto usa l’ultima versione scaricata.');
}

const MAIN = 'origin/main';
const me = tryGit('config', 'user.email');
const branch = tryGit('branch', '--show-current');
const base = git('merge-base', 'HEAD', MAIN);
/** i file cambiati da noi: quelli non ancora nel commit e quelli già nei commit di questo ramo */
const now = [
  ...list(git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', 'HEAD')),
  ...list(git('-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard')),
];
const mine = new Set([
  ...now,
  ...list(git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', base, 'HEAD')),
]);
const changedIn = (ref) =>
  list(
    git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', `HEAD...${ref}`),
  ).filter((f) => mine.has(f));
const who = (range, f) => tryGit('log', '-1', '--format=%an, «%s»', range, '--', f);

if (branch === 'main') stop.push('Sei su main: crea un ramo tuo (git switch -c nome-della-cosa).');

// durante la fusione con main i file in comune sono proprio quelli che si stanno sistemando
if (!tryGit('rev-parse', '-q', '--verify', 'MERGE_HEAD')) {
  const clash = changedIn(MAIN);
  if (clash.length)
    stop.push(
      'Su main qualcuno ha cambiato gli stessi file dopo che sei partito:',
      ...clash.map((f) => `  ${f} (${who(`HEAD..${MAIN}`, f)})`),
      'Metti al sicuro il tuo lavoro (git stash -u), poi git merge origin/main e git stash pop. Nei',
      'conflitti tieni anche le modifiche degli altri; se due cose non stanno insieme, chiedi.',
    );
}

// chi sta lavorando adesso sugli stessi file, in un ramo non ancora unito
const month = Date.now() / 1000 - 30 * 24 * 3600;
for (const line of list(
  git('for-each-ref', '--format=%(refname:short)|%(committerdate:unix)', 'refs/remotes/origin/'),
)) {
  const [ref, date] = line.split('|');
  if (ref === 'origin' || ref === 'origin/HEAD' || ref === MAIN || ref === `origin/${branch}`)
    continue;
  if (Number(date) < month || tryGit('cherry', MAIN, ref) === '') continue;
  const files = changedIn(ref);
  if (files.length)
    warn.push(
      `Anche il ramo ${ref} (${tryGit('log', '-1', '--format=%an', ref)}) tocca: ${files.join(', ')}`,
    );
}

for (const f of now) {
  if (!tryGit('ls-tree', 'HEAD', '--', f)) continue;
  const [mail, name] = tryGit('log', '-1', '--format=%ae|%an', 'HEAD', '--', f).split('|');
  if (mail === me) continue;
  const gone = Number(tryGit('diff', '--numstat', '--no-renames', 'HEAD', '--', f).split('\t')[1]);
  if (gone) warn.push(`${f}: togli o cambi ${gone} righe; l’ultima mano è di ${name}.`);
}

if (![...mine].some((f) => /^docs\/diario\/\d{4}-\d\d-\d\d-.+\.md$/.test(f)))
  stop.push(
    'Manca la voce nel diario: docs/diario/AAAA-MM-GG-nome.md (modello in docs/diario/README.md).',
  );

const advice = warn.length
  ? ['Da guardare, riga per riga (git diff), prima di andare avanti:', ...warn].join('\n')
  : '';
if (stop.length) {
  console.error(['COMMIT FERMATO', ...stop, advice].filter(Boolean).join('\n'));
  process.exit(hook ? 2 : 1); // 2: per Claude Code vuol dire «blocca e riferisci»
}
if (hook) {
  if (advice)
    console.log(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: advice },
      }),
    );
} else console.log(advice || 'Tutto a posto: non tocchi il lavoro di nessuno e il diario c’è.');
