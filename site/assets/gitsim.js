/* Git simulator for F0 W1 (data-w="gitgraph"): a terminal that accepts real git commands, the four places a change lives
   (working tree, staging area, local repo, GitHub), a commit graph that shows remote-only commits as ghosts,
   a simulated teammate and a pull-request merge on GitHub, and eight quests that walk the everyday workflow. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets;

W.gitgraph = el => {
  const URL = 'github.com/you/drone-network.git';
  const POOL = ['hospitals.py', 'data/hospitals.json', 'notebook.ipynb', 'docs/region.md', '.env', 'tests/test_hospitals.py', 'README.md'];
  const MSG = { 'hospitals.py': 'fix: haversine radius to IUGG mean', 'data/hospitals.json': 'data: cache Overpass download — reproducible', 'notebook.ipynb': 'notebook: add distance matrix', 'docs/region.md': 'docs: record region choice — see score table', 'tests/test_hospitals.py': 'test: fixture for broken geometry', 'README.md': 'docs: how to re-run the analysis' };
  const TEAM = [['docs/region.md', 'docs: add EASA notes'], ['hospitals.py', 'fix: skip hospitals with no name'], ['data/hospitals.json', 'data: refresh Overpass cache']];
  const IGN = new Set(['.env']);
  const hid = n => (Math.imul(n + 11, 2654435761) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
  let S;

  /* ---------- state ---------- */
  function init() {
    const c0 = { id: hid(0), p: [], lane: 0, msg: 'Initial commit: README, .gitignore, hospitals.py', files: ['README.md', '.gitignore', 'hospitals.py'], local: true, remote: true, seq: 0 };
    S = { c: [c0], n: 1, br: { main: c0.id }, head: 'main', lanes: { main: 0 }, nl: 1, tags: {}, T: { main: c0.id }, up: { main: 'main' }, R: { br: { main: c0.id }, tags: {} },
      tracked: new Set(c0.files), mod: new Set(), stg: new Set(), unt: new Set(), conf: new Set(), merging: null, stash: [], team: 0, ed: 0, pr: 0, ign: false,
      cfg: {}, rl: [[c0.id, 'clone: from ' + URL]], f: {}, log: [], hist: [], hi: 0 };
  }
  const C_ = id => S.c.find(c => c.id === id);
  const tip = () => S.br[S.head];
  const ancs = id => { const s = new Set(), st = [id]; while (st.length) { const x = st.pop(); if (!x || s.has(x)) continue; s.add(x); st.push(...C_(x).p) } return s };
  const isAnc = (a, b) => ancs(b).has(a);
  const only = (t, base) => { const B = base ? ancs(base) : new Set(); return [...ancs(t)].filter(x => !B.has(x)).map(C_).sort((a, b) => a.seq - b.seq) };
  const filesOf = list => new Set(list.flatMap(c => c.files));
  const mbase = (a, b) => { const A = ancs(a); return [...ancs(b)].filter(x => A.has(x)).map(C_).sort((x, y) => y.seq - x.seq)[0]?.id };
  const inter = (a, b) => [...a].filter(x => b.has(x));
  const s7 = id => id.slice(0, 7);
  function mk(p, files, msg, extra = {}) { const c = { id: hid(S.n), p, lane: S.lanes[S.head] ?? 0, msg, files: [...files], local: true, remote: false, seq: S.n++, ...extra }; S.c.push(c); return c }
  function move(b, id, why) { S.br[b] = id; if (b === S.head) S.rl.unshift([id, why]) }
  function lane(b) { if (S.lanes[b] === undefined) S.lanes[b] = Math.min(S.nl++, 4) }
  function resolve(r) {
    if (!r) return null; let m;
    if ((m = r.match(/^(HEAD|@)((?:[~^]\d*)*)$/)) || (m = r.match(/^([\w./-]+?)((?:[~^]\d*)+)$/))) {
      let id = m[1] === 'HEAD' || m[1] === '@' ? tip() : resolve(m[1]); if (!id) return null;
      for (const t of m[2].match(/[~^]\d*/g) || []) { const k = t.length > 1 ? +t.slice(1) : 1; for (let i = 0; i < (t[0] === '~' ? k : 1); i++) { id = C_(id)?.p[t[0] === '^' ? k - 1 : 0]; if (!id) return null } }
      return id;
    }
    if (S.br[r]) return S.br[r];
    if (r.startsWith('origin/') && S.T[r.slice(7)]) return S.T[r.slice(7)];
    if (S.tags[r]) return S.tags[r];
    if (r.length >= 4) { const hit = S.c.filter(c => c.local && c.id.startsWith(r)); if (hit.length === 1) return hit[0].id }
    return null;
  }
  const dirty = () => S.mod.size + S.stg.size + S.conf.size > 0;
  const ab = () => { const u = S.up[S.head], t = u && S.T[u]; if (!t) return null; return { u, a: only(tip(), t).length, b: only(t, tip()).length } };

  /* ---------- output ---------- */
  const out = (t, k = '') => S.log.push([k, t]);
  const err = t => out(t, 'e'), hint = t => out(t, 'h'), ok = t => out(t, 'o'), gh = t => out(t, 'g');

  /* ---------- commands ---------- */
  function edit(f) {
    f = f || POOL[S.ed++ % POOL.length];
    if (IGN.has(f)) { S.ign = true; out(`edited ${f}  (your API key lives here)`); hint('.env is listed in .gitignore, so git status will not show it and git add refuses it. That is the point.'); return }
    if (S.conf.has(f)) { out(`edited ${f}: you removed the <<<<<<< ======= >>>>>>> markers and kept the right lines.`); hint(`Now mark it resolved: git add ${f}`); return }
    if (S.tracked.has(f)) S.mod.add(f); else S.unt.add(f);
    out(`edited ${f}`); hint('See where the change lives: git status');
  }
  const G = {
    help() {
      out(`Laptop:   status · add <file>|. · restore [--staged] <file> · commit -m "why" [-a] [--amend] · diff [--staged]
          log [--oneline] [--all] · show <ref> · branch [-a|-vv|-d <b>|<b>] · switch [-c] <b> · checkout [-b] <b>
          merge <b> [--abort] · rebase <b> · cherry-pick <ref> · tag [<name>|-d <name>] · stash [list|pop|apply|drop]
          revert <ref> · reset [--soft|--mixed|--hard] <ref> · reflog · config pull.rebase true|false
Remote:   remote -v · clone · fetch [--prune] · pull [--rebase|--no-rebase|--ff-only] · push [-u origin <b>] [--tags]
          push --force-with-lease · push origin --delete <b>
Not git:  edit [file] (change a file) · clear · ↑ ↓ for history. Refs: HEAD, HEAD~2, main, origin/main, a tag, or 4+ chars of a hash.`);
    },
    init() { out('Reinitialized existing Git repository in ~/drone-network/.git/'); hint('You already cloned. git init starts a repo with no remote; git clone copies one that exists.') },
    clone() {
      out(`Cloning into 'drone-network'...`);
      const reach = new Set(); Object.values(S.R.br).concat(Object.values(S.R.tags)).forEach(id => ancs(id).forEach(x => reach.add(x)));
      const lost = S.c.filter(c => c.local && !reach.has(c.id)).length;
      S.c.forEach(c => c.local = reach.has(c.id));
      S.br = { main: S.R.br.main }; S.head = 'main'; S.lanes = { main: 0 }; S.nl = 1; S.T = { ...S.R.br }; S.up = { main: 'main' }; S.tags = { ...S.R.tags };
      S.mod.clear(); S.stg.clear(); S.unt.clear(); S.conf.clear(); S.merging = null; S.stash = []; S.rl = [[S.br.main, 'clone: from ' + URL]];
      ok('Fresh clone of what GitHub has.'); if (lost) err(`${lost} commit(s) that existed only on your laptop are gone from this copy. Push early.`);
    },
    remote(a) { if (a.includes('-v')) { out(`origin\thttps://${URL} (fetch)\norigin\thttps://${URL} (push)`) } else out('origin') },
    config(a) {
      if (a[0] === '--list' || !a.length) { out(Object.entries(S.cfg).map(([k, v]) => `${k}=${v}`).join('\n') || '(no settings yet)'); return }
      if (a[1] === undefined) { out(S.cfg[a[0]] ?? ''); return }
      S.cfg[a[0]] = a[1]; ok(`${a[0]} = ${a[1]}`);
    },
    status() {
      const L = [`On branch ${S.head}`], x = ab();
      if (x) L.push(!x.a && !x.b ? `Your branch is up to date with 'origin/${x.u}'.` : x.a && x.b ? `Your branch and 'origin/${x.u}' have diverged,\nand have ${x.a} and ${x.b} different commits each, respectively.\n  (use "git pull" to merge the remote branch into yours)` : x.a ? `Your branch is ahead of 'origin/${x.u}' by ${x.a} commit${x.a > 1 ? 's' : ''}.\n  (use "git push" to publish your local commits)` : `Your branch is behind 'origin/${x.u}' by ${x.b} commit${x.b > 1 ? 's' : ''}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`);
      else if (S.up[S.head] === undefined) L.push('(no upstream: the first push needs  git push -u origin ' + S.head + ')');
      if (S.merging) L.push(`\nYou have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)`);
      if (S.stg.size) L.push('\nChanges to be committed:\n' + [...S.stg].map(f => `\t${S.tracked.has(f) ? 'modified' : 'new file'}:   ${f}`).join('\n'));
      if (S.conf.size) L.push('\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n' + [...S.conf].map(f => `\tboth modified:   ${f}`).join('\n'));
      if (S.mod.size) L.push('\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n' + [...S.mod].map(f => `\tmodified:   ${f}`).join('\n'));
      if (S.unt.size) L.push('\nUntracked files:\n' + [...S.unt].map(f => `\t${f}`).join('\n'));
      if (!dirty() && !S.unt.size) L.push('\nnothing to commit, working tree clean');
      out(L.join('\n'));
    },
    add(a) {
      const all = a.includes('.') || a.includes('-A') || a.includes('--all');
      const fs = all ? [...S.mod, ...S.unt, ...S.conf] : a.filter(x => !x.startsWith('-'));
      if (!fs.length && !all) return err('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
      for (const f of fs) {
        if (IGN.has(f)) { if (a.includes('-f')) { err('You forced a secret into the index. git restore --staged .env, now, and rotate the key if it was ever pushed.'); S.stg.add(f); continue } err(`The following paths are ignored by one of your .gitignore files:\n${f}\nhint: Use -f if you really want to add them.`); hint('Do not. A key pushed to a public repo is leaked even if you delete it later.'); continue }
        if (!S.mod.has(f) && !S.unt.has(f) && !S.conf.has(f)) { if (!S.tracked.has(f)) err(`fatal: pathspec '${f}' did not match any files`); continue }
        S.mod.delete(f); S.unt.delete(f); S.conf.delete(f); S.stg.add(f);
      }
      if (S.merging && !S.conf.size) hint('All conflicts fixed. Conclude the merge: git commit');
    },
    restore(a) {
      const st = a.includes('--staged'), fs0 = a.filter(x => !x.startsWith('-')), fs = fs0.includes('.') ? [...(st ? S.stg : S.mod)] : fs0;
      for (const f of fs) { if (st) { if (S.stg.delete(f)) (S.tracked.has(f) ? S.mod : S.unt).add(f) } else if (!S.mod.delete(f)) err(`error: pathspec '${f}' did not match any modified file`); else hint(`Your edit to ${f} is discarded for good: git cannot get it back.`) }
    },
    commit(a) {
      let msg = null; const am = a.includes('--amend');
      for (let i = 0; i < a.length; i++) if (a[i] === '-m' || a[i] === '-am') msg = a[i + 1] ?? '';
      if (a.includes('-a') || a.includes('-am')) { S.mod.forEach(f => S.stg.add(f)); S.mod.clear() }
      if (S.conf.size) return err('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add <file>\'');
      if (S.merging) {
        const c = mk([tip(), S.merging.tip], [...S.stg], msg || `Merge ${S.merging.what} into ${S.head}`); move(S.head, c.id, 'commit (merge)');
        S.stg.forEach(f => S.tracked.add(f)); S.stg.clear(); S.merging = null; S.f.conflict = true; ok(`[${S.head} ${s7(c.id)}] ${c.msg}`); hint('Conflict resolved and recorded. If this branch is pushed: git push'); return;
      }
      if (!S.stg.size && !am) return out(`On branch ${S.head}\n${S.mod.size ? 'no changes added to commit (use "git add" and/or "git commit -a")' : S.unt.size ? 'nothing added to commit but untracked files present (use "git add" to track)\nNote: -a only picks up files git already tracks.' : 'nothing to commit, working tree clean'}`);
      if (msg === null && !am) return err('Aborting commit due to empty commit message.\nhint: in this terminal use  git commit -m "area: what changed — why"');
      if (am) {
        const old = C_(tip()), c = mk(old.p, [...new Set([...old.files, ...S.stg])], msg || old.msg); move(S.head, c.id, 'commit (amend)');
        S.stg.forEach(f => S.tracked.add(f)); S.stg.clear(); ok(`[${S.head} ${s7(c.id)}] ${c.msg}  (amended: a NEW commit replaced ${s7(old.id)})`);
        if (old.remote) err('That commit was already on GitHub. You rewrote shared history: a plain push will now be rejected. Prefer a new commit.');
        return;
      }
      const c = mk([tip()], [...S.stg], msg); move(S.head, c.id, 'commit: ' + msg);
      ok(`[${S.head} ${s7(c.id)}] ${msg}\n ${c.files.length} file${c.files.length > 1 ? 's' : ''} changed`);
      S.stg.forEach(f => S.tracked.add(f)); S.stg.clear(); S.f.commit = true;
      if (!/\S+:\s.+/.test(msg)) hint('Good habit: "area: what changed — why". The why is the part the diff cannot show.');
    },
    diff(a) {
      const set = a.includes('--staged') || a.includes('--cached') ? S.stg : S.mod;
      if (!set.size) return out(a.includes('--staged') ? '(nothing staged)' : '(no unstaged changes; try git diff --staged)');
      out([...set].map(f => `diff --git a/${f} b/${f}\n--- a/${f}\n+++ b/${f}\n@@ -12,7 +12,8 @@  (simulated hunk)\n-    old line\n+    new line`).join('\n'));
    },
    log(a) {
      const roots = a.includes('--all') ? [...Object.values(S.br), ...Object.values(S.T), ...Object.values(S.tags)] : [tip()];
      const set = new Set(); roots.forEach(r => ancs(r).forEach(x => set.add(x)));
      const deco = id => { const d = []; Object.entries(S.br).forEach(([b, x]) => x === id && d.push(b === S.head ? `HEAD -> ${b}` : b)); Object.entries(S.T).forEach(([b, x]) => x === id && d.push('origin/' + b)); Object.entries(S.tags).forEach(([t, x]) => x === id && d.push('tag: ' + t)); return d.length ? ` (${d.join(', ')})` : '' };
      const L = [...set].map(C_).sort((x, y) => y.seq - x.seq).map(c => a.includes('--oneline') || a.includes('--graph') ? `${a.includes('--graph') ? (c.p.length > 1 ? '*   ' : '* ') : ''}${s7(c.id)}${deco(c.id)} ${c.msg}` : `commit ${c.id}${deco(c.id)}\nAuthor: ${c.by || 'you'}\n\n    ${c.msg}\n`);
      out(L.join('\n')); if (a.includes('--graph')) hint('The drawing above is the real --graph.');
    },
    show(a) { const id = resolve(a[0] || 'HEAD'); if (!id) return err(`fatal: ambiguous argument '${a[0]}': unknown revision`); const c = C_(id); out(`commit ${c.id}${c.p.length > 1 ? `\nMerge: ${c.p.map(s7).join(' ')}` : ''}\nAuthor: ${c.by || 'you'}\n\n    ${c.msg}\n\n${c.files.map(f => ' ' + f).join('\n') || ' (no file changes)'}`) },
    branch(a) {
      const d = a.find(x => x === '-d' || x === '-D');
      if (d) {
        const b = a[a.indexOf(d) + 1]; if (!S.br[b]) return err(`error: branch '${b}' not found.`); if (b === S.head) return err(`error: Cannot delete branch '${b}' checked out at '~/drone-network'`);
        if (d === '-d' && !isAnc(S.br[b], tip()) && !(S.T[b] && isAnc(S.br[b], S.T[b]))) return err(`error: The branch '${b}' is not fully merged.\nhint: If you are sure you want to delete it, run 'git branch -D ${b}'`);
        ok(`Deleted branch ${b} (was ${s7(S.br[b])}).`); delete S.br[b]; delete S.up[b]; return;
      }
      const name = a.find(x => !x.startsWith('-'));
      if (name) { if (S.br[name]) return err(`fatal: a branch named '${name}' already exists`); S.br[name] = tip(); lane(name); ok(`Created ${name} at ${s7(tip())}. You are still on ${S.head}: git switch ${name}`); return }
      const L = Object.keys(S.br).map(b => `${b === S.head ? '* ' : '  '}${b}${a.includes('-vv') ? `  ${s7(S.br[b])}${S.up[b] && S.T[S.up[b]] ? ` [origin/${S.up[b]}]` : ''}` : ''}`);
      if (a.includes('-a') || a.includes('-r')) Object.keys(S.T).forEach(b => L.push(`  remotes/origin/${b}`));
      out(L.join('\n'));
    },
    switch(a) {
      const cflag = a.find(x => x === '-c' || x === '-b' || x === '-C'), b = a.find(x => !x.startsWith('-'));
      if (!b) return err('fatal: missing branch or commit argument');
      if (S.merging) return err('fatal: You have not concluded your merge. Commit it, or git merge --abort.');
      if (cflag) { if (S.br[b]) return err(`fatal: a branch named '${b}' already exists`); S.br[b] = tip(); lane(b); const from = S.head; S.head = b; S.rl.unshift([tip(), `checkout: moving from ${from} to ${b}`]); ok(`Switched to a new branch '${b}'`); hint('A branch is a pointer, nothing was copied. Publish it with: git push -u origin ' + b); return }
      if (b === S.head) return out(`Already on '${b}'`);
      if (!S.br[b]) {
        if (S.T[b]) { S.br[b] = S.T[b]; S.up[b] = b; lane(b); out(`branch '${b}' set up to track 'origin/${b}'.`) }
        else if (resolve(b)) return err(`Detached HEAD (checking out a bare commit) is outside this simulator. Make a branch there instead: git switch -c try ${b}`);
        else return err(`fatal: invalid reference: ${b}`);
      }
      const from = S.head; S.head = b; S.rl.unshift([tip(), `checkout: moving from ${from} to ${b}`]);
      ok(`Switched to branch '${b}'`); [...S.mod].forEach(f => out(`M\t${f}`)); if (S.mod.size || S.stg.size) hint('Uncommitted changes come with you when you switch. Commit or stash first if they belong to the other branch.');
      const x = ab(); if (x && x.b) out(`Your branch is behind 'origin/${x.u}' by ${x.b} commit(s). (use "git pull")`);
    },
    checkout(a) { if (a.includes('--') || a.some(x => S.tracked.has(x) && !S.br[x])) return G.restore(a.filter(x => x !== '--')); return G.switch(a.map(x => x === '-b' ? '-c' : x)) },
    merge(a, quiet) {
      if (a.includes('--abort')) { if (!S.merging) return err('fatal: There is no merge to abort (MERGE_HEAD missing).'); S.conf.clear(); S.stg.clear(); S.merging = null; return ok('Merge aborted: back to where you were.') }
      if (S.merging) return err('error: Merging is not possible because you have unmerged files.');
      const r = a.find(x => !x.startsWith('-')), t = resolve(r); if (!t) return err(`merge: ${r} - not something we can merge`);
      if (isAnc(t, tip())) return out('Already up to date.');
      const inc = filesOf(only(t, tip())), clash0 = inter(inc, new Set([...S.mod, ...S.stg]));
      if (clash0.length) return err(`error: Your local changes to the following files would be overwritten by merge:\n\t${clash0.join('\n\t')}\nPlease commit your changes or stash them before you merge.\nAborting`);
      if (isAnc(tip(), t) && !a.includes('--no-ff')) { out(`Updating ${s7(tip())}..${s7(t)}\nFast-forward\n ${[...inc].join('\n ')}`); move(S.head, t, `merge ${r}: Fast-forward`); [...inc].forEach(f => S.tracked.add(f)); return 'ff' }
      if (a.includes('--ff-only')) return err('fatal: Not possible to fast-forward, aborting.');
      const base = mbase(tip(), t), ours = filesOf(only(tip(), base)), theirs = filesOf(only(t, base)), clash = inter(ours, theirs);
      const what = r.startsWith('origin/') ? `branch '${r.slice(7)}' of ${URL}` : `branch '${r}'`;
      if (clash.length) {
        S.merging = { tip: t, what }; clash.forEach(f => S.conf.add(f)); [...theirs].filter(f => !clash.includes(f)).forEach(f => S.stg.add(f));
        out(clash.map(f => `Auto-merging ${f}\nCONFLICT (content): Merge conflict in ${f}`).join('\n')); err('Automatic merge failed; fix conflicts and then commit the result.');
        hint(`You and the other side both changed ${clash.join(', ')}. Git will not guess. Open the file, keep the right lines: edit ${clash[0]}, then git add ${clash[0]}, then git commit.`); S.f.cstart = true; return 'conflict';
      }
      const c = mk([tip(), t], [...theirs], `Merge ${what} into ${S.head}`); move(S.head, c.id, `merge ${r}`); [...theirs].forEach(f => S.tracked.add(f));
      out(`Merge made by the 'ort' strategy.\n ${[...theirs].join('\n ')}`); return 'merge';
    },
    rebase(a) {
      if (a.includes('--abort') || a.includes('--continue')) return out('No rebase in progress? (this simulator refuses conflicting rebases before they start)');
      const r = a.find(x => !x.startsWith('-')) || (S.up[S.head] && 'origin/' + S.up[S.head]), t = resolve(r); if (!t) return err(`fatal: invalid upstream '${r}'`);
      if (dirty()) return err('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.');
      if (isAnc(t, tip())) return out(`Current branch ${S.head} is up to date.`);
      if (isAnc(tip(), t)) { move(S.head, t, `rebase: fast-forward to ${r}`); return ok(`Successfully rebased and updated refs/heads/${S.head}.`) }
      const mine = only(tip(), t), clash = inter(filesOf(mine), filesOf(only(t, tip())));
      if (clash.length) return err(`error: could not apply ${s7(mine[0].id)}... ${mine[0].msg}\nCONFLICT in ${clash.join(', ')}. This simulator only replays clean rebases: use git merge ${r} here (in real git: fix, git add, git rebase --continue).`);
      let p = t; mine.forEach(c => { p = mk([p], c.files, c.msg).id }); const pushed = mine.some(c => c.remote); move(S.head, p, `rebase (finish): onto ${s7(t)}`);
      ok(`Successfully rebased and updated refs/heads/${S.head}.`); hint(`${mine.length} commit(s) were replayed as NEW commits on top of ${r}: same changes, new hashes, straight history.`);
      if (pushed) err('Some of those commits were already on GitHub: you rewrote shared history. Only do this on a branch nobody else uses, then git push --force-with-lease.');
      return 'rebase';
    },
    'cherry-pick'(a) { const id = resolve(a[0]); if (!id) return err(`fatal: bad revision '${a[0]}'`); const o = C_(id); if (o.p.length > 1) return err(`error: commit ${s7(id)} is a merge but no -m option was given.`); const c = mk([tip()], o.files, o.msg); move(S.head, c.id, 'cherry-pick: ' + o.msg); ok(`[${S.head} ${s7(c.id)}] ${o.msg}`); hint('Same change, new commit (new hash) on this branch.') },
    tag(a) {
      const d = a.indexOf('-d'); if (d >= 0) { const t = a[d + 1]; if (!S.tags[t]) return err(`error: tag '${t}' not found.`); delete S.tags[t]; return ok(`Deleted tag '${t}'`) }
      const pos = a.filter((x, i) => !x.startsWith('-') && a[i - 1] !== '-m'), name = pos[0];
      if (!name) return out(Object.keys(S.tags).join('\n') || '(no tags)');
      if (S.tags[name]) return err(`fatal: tag '${name}' already exists`);
      const at = resolve(pos[1]) || tip(); S.tags[name] = at;
      ok(`Tagged ${s7(at)} as ${name}: a baseline that never moves.`); hint('Tags are not pushed by default: git push origin ' + name + '  (or git push --tags)');
    },
    stash(a) {
      const sub = a[0] || 'push';
      if (sub === 'push' || sub === 'save' || sub === '-u') {
        if (!S.mod.size && !S.stg.size && !(a.includes('-u') && S.unt.size)) return out('No local changes to save');
        const e = { mod: [...S.mod, ...S.stg], unt: a.includes('-u') ? [...S.unt] : [], on: S.head, at: tip() }; S.stash.unshift(e); S.mod.clear(); S.stg.clear(); if (e.unt.length) S.unt.clear();
        ok(`Saved working directory and index state WIP on ${S.head}: ${s7(tip())} ${C_(tip()).msg}`); if (S.unt.size) hint('Untracked files stay behind unless you use git stash -u.'); S.f.stashed = true; return;
      }
      if (sub === 'list') return out(S.stash.map((e, i) => `stash@{${i}}: WIP on ${e.on}: ${s7(e.at)}`).join('\n') || '(empty)');
      if (sub === 'drop') { if (!S.stash.length) return err('No stash entries found.'); S.stash.shift(); return ok('Dropped refs/stash@{0}') }
      if (sub === 'pop' || sub === 'apply') {
        if (!S.stash.length) return err('No stash entries found.'); const e = S.stash[0];
        const clash = inter(new Set(e.mod), S.mod); if (clash.length) return err(`error: Your local changes to the following files would be overwritten by merge:\n\t${clash.join('\n\t')}`);
        e.mod.forEach(f => (S.tracked.has(f) ? S.mod : S.unt).add(f)); e.unt.forEach(f => S.unt.add(f)); if (sub === 'pop') S.stash.shift();
        ok(`Restored your work in progress on ${S.head}${sub === 'pop' ? ' and dropped the stash entry' : ' (entry kept)'}.`); if (S.f.stashed && sub === 'pop') S.f.stash = true; return;
      }
      err(`error: unknown subcommand: ${sub}`);
    },
    revert(a) {
      const id = resolve(a.find(x => !x.startsWith('-'))); if (!id) return err('fatal: bad revision');
      const o = C_(id); if (o.p.length > 1 && !a.includes('-m')) return err(`error: commit ${s7(id)} is a merge but no -m option was given.`);
      if (dirty()) return err('error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.');
      const c = mk([tip()], o.files, `Revert "${o.msg}"`); move(S.head, c.id, 'revert'); ok(`[${S.head} ${s7(c.id)}] ${c.msg}`);
      hint('A NEW commit that undoes the old one. History is kept, so it is safe on pushed work: just git push.'); if (o.remote) S.f.revert = true;
    },
    reset(a) {
      const mode = a.find(x => ['--soft', '--mixed', '--hard'].includes(x)) || '--mixed', args = a.filter(x => !x.startsWith('-'));
      if (args.length && args.every(x => S.stg.has(x))) return G.restore(['--staged', ...args]);
      const t = resolve(args[0] || 'HEAD'); if (!t) return err(`fatal: ambiguous argument '${args[0]}': unknown revision`);
      const gone = only(tip(), t), fs = filesOf(gone), had = S.mod.size + S.stg.size;
      move(S.head, t, `reset: moving to ${args[0] || 'HEAD'}`);
      if (mode === '--soft') fs.forEach(f => S.stg.add(f));
      else if (mode === '--mixed') { S.stg.forEach(f => S.mod.add(f)); S.stg.clear(); fs.forEach(f => S.mod.add(f)) }
      else { S.mod.clear(); S.stg.clear(); S.conf.clear(); S.merging = null }
      ok(mode === '--hard' ? `HEAD is now at ${s7(t)} ${C_(t).msg}` : `Unstaged changes after reset:\n${[...S.mod].map(f => 'M\t' + f).join('\n')}`);
      if (gone.length) hint(`${gone.length} commit(s) left this branch. git reflog still remembers them for a while: git reset --hard ${s7(gone[gone.length - 1].id)} brings them back.`);
      if (mode === '--hard' && had) err('--hard also deleted your uncommitted edits. Those are not in the reflog: they are gone.');
      if (gone.some(c => c.remote)) err('Those commits are already on GitHub. Pushing now needs --force and rewrites history your teammates have. For pushed work, use git revert instead.');
    },
    reflog() { out(S.rl.slice(0, 15).map(([id, w], i) => `${s7(id)} HEAD@{${i}}: ${w}`).join('\n')); hint('Your safety net: every place HEAD has been, even after a reset.') },
    fetch(a) {
      const L = []; S.c.forEach(c => { if (c.remote && !c.local) c.local = true });
      Object.entries(S.R.br).forEach(([b, id]) => { if (S.T[b] !== id) { L.push(S.T[b] ? `   ${s7(S.T[b])}..${s7(id)}  ${b.padEnd(10)} -> origin/${b}` : ` * [new branch]      ${b.padEnd(10)} -> origin/${b}`); S.T[b] = id } });
      Object.entries(S.R.tags).forEach(([t, id]) => { if (!S.tags[t]) { S.tags[t] = id; L.push(` * [new tag]         ${t.padEnd(10)} -> ${t}`) } });
      if (a.includes('--prune') || a.includes('-p')) Object.keys(S.T).forEach(b => { if (!S.R.br[b]) { delete S.T[b]; L.push(` - [deleted]         (none)     -> origin/${b}`) } });
      else if (Object.keys(S.T).some(b => !S.R.br[b])) hint('Some origin/* branches were deleted on GitHub. git fetch --prune removes your stale copies.');
      if (L.length) out(`From ${URL.replace('.git', '')}\n` + L.join('\n')); else if (!a.includes('quiet')) out('(nothing new on GitHub)');
      if (L.length && !a.includes('quiet')) hint('fetch only downloads. Your branch did not move; compare with git status, then merge or pull.');
      return L.length;
    },
    pull(a) {
      const u = S.up[S.head];
      if (!u) return err(`There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git branch --set-upstream-to=origin/<branch> ${S.head}\n\nor publish it first with  git push -u origin ${S.head}`);
      G.fetch(['quiet']); if (!S.T[u]) return err(`fatal: couldn't find remote ref ${u}`);
      const t = S.T[u];
      if (isAnc(t, tip())) return out('Already up to date.');
      const ff = isAnc(tip(), t), mode = a.includes('--rebase') || a.includes('-r') ? 'rebase' : a.includes('--no-rebase') ? 'merge' : a.includes('--ff-only') ? 'ff' : S.cfg['pull.rebase'] === 'true' ? 'rebase' : S.cfg['pull.rebase'] === 'false' ? 'merge' : null;
      if (!ff && !mode) return err(`hint: You have divergent branches and need to specify how to reconcile them.\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint: or run  git pull --rebase  /  git pull --no-rebase  once.\nfatal: Need to specify how to reconcile divergent branches.`);
      if (!ff && mode === 'ff') return err('fatal: Not possible to fast-forward, aborting.');
      const r = mode === 'rebase' && !ff ? G.rebase(['origin/' + u]) : G.merge(['origin/' + u]);
      if (r && r !== 'conflict') S.f.pulled = true;
    },
    push(a) {
      const flags = a.filter(x => x.startsWith('-')), pos = a.filter(x => !x.startsWith('-'));
      const force = flags.some(x => x === '-f' || x === '--force'), lease = flags.includes('--force-with-lease'), setu = flags.includes('-u') || flags.includes('--set-upstream');
      if (pos[0] && pos[0] !== 'origin') return err(`fatal: '${pos[0]}' does not appear to be a git repository`);
      const head = `To ${URL}`;
      if (flags.includes('--tags')) { const L = Object.entries(S.tags).filter(([t]) => !S.R.tags[t]).map(([t, id]) => { S.R.tags[t] = id; ancs(id).forEach(x => C_(x).remote = true); return ` * [new tag]         ${t} -> ${t}` }); if (!L.length) return out('Everything up-to-date'); S.f.tagpush = true; return out(head + '\n' + L.join('\n')) }
      if (flags.includes('--delete') || flags.includes('-d')) { const b = pos[1]; if (!S.R.br[b]) return err(`error: unable to delete '${b}': remote ref does not exist`); delete S.R.br[b]; delete S.T[b]; return out(`${head}\n - [deleted]         ${b}`) }
      if (pos[1] && S.tags[pos[1]] && !S.br[pos[1]]) { const t = pos[1]; if (S.R.tags[t]) return out('Everything up-to-date'); S.R.tags[t] = S.tags[t]; ancs(S.tags[t]).forEach(x => C_(x).remote = true); S.f.tagpush = true; return out(`${head}\n * [new tag]         ${t} -> ${t}`) }
      const b = pos[1] || (S.up[S.head] !== undefined ? S.up[S.head] : null);
      if (!b) return err(`fatal: The current branch ${S.head} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${S.head}\n`);
      const src = S.br[pos[1] ? b : S.head]; if (!src) return err(`error: src refspec ${b} does not match any`);
      const rt = S.R.br[b];
      if (S.merging) hint('You are mid-merge: this pushes your last commit, not the merge.');
      if (rt === src) return out('Everything up-to-date');
      let L;
      if (rt && !isAnc(rt, src)) {
        if (lease && S.T[b] !== rt) return err(`${head}\n ! [rejected]        ${b} -> ${b} (stale info)\nerror: GitHub has commits you have not fetched. --force-with-lease refused to overwrite them. Good: fetch and look first.`);
        if (!force && !lease) {
          S.rej = true;
          if (!C_(rt).local) return err(`${head}\n ! [rejected]        ${b} -> ${b} (fetch first)\nerror: failed to push some refs\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. Integrate the remote changes (e.g. 'git pull ...') before pushing again.`);
          return err(`${head}\n ! [rejected]        ${b} -> ${b} (non-fast-forward)\nerror: failed to push some refs\nhint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. Integrate the remote changes (e.g. 'git pull ...') before pushing again.`);
        }
        L = ` + ${s7(rt)}...${s7(src)} ${b} -> ${b} (forced update)`;
        if (b === 'main') err('You force-pushed main. Anyone who pulled the old commits now has history that no longer exists on GitHub. Protect main on GitHub so this cannot happen.');
      } else L = rt ? `   ${s7(rt)}..${s7(src)}  ${b} -> ${b}` : ` * [new branch]      ${b} -> ${b}`;
      ancs(src).forEach(x => { C_(x).remote = true; C_(x).local = true }); S.R.br[b] = src; S.T[b] = src;
      out(`${head}\n${L}`);
      if (!rt && b !== 'main') hint(`GitHub now offers "Compare & pull request" for ${b}. Use the "Merge PR on GitHub" button when it is reviewed.`);
      if (setu) { S.up[pos[1] ? b : S.head] = b; ok(`branch '${S.head}' set up to track 'origin/${b}'.`); S.f.pushu = true }
      if (S.rej) { S.f.rejfix = true; S.rej = false }
      S.lastPushed = b;
    }
  };

  /* ---------- GitHub side (buttons) ---------- */
  function teammate() {
    const [f, m] = TEAM[S.team++ % TEAM.length], c = { id: hid(S.n), p: [S.R.br.main], lane: 0, msg: m, files: [f], local: false, remote: true, seq: S.n++, by: 'Dana (teammate)' };
    S.c.push(c); S.R.br.main = c.id;
    gh(`GitHub · Dana pushed ${s7(c.id)} "${m}" (changes ${f}) to main.\nYour laptop does not know yet: the dashed circle is on GitHub only. Try git push, git fetch, or git pull.`);
  }
  function mergePR() {
    const b = Object.keys(S.R.br).filter(x => x !== 'main').sort((x, y) => (x === S.lastPushed ? -1 : y === S.lastPushed ? 1 : 0))[0];
    if (!b) return gh('GitHub · No branch to open a pull request from. Push a feature branch first:\n  git switch -c region-b   (then edit, add, commit)\n  git push -u origin region-b');
    const t = S.R.br[b], m = S.R.br.main; if (isAnc(t, m)) { delete S.R.br[b]; return gh(`GitHub · ${b} has nothing main does not already have. Branch deleted on GitHub.`) }
    const base = mbase(m, t), clash = inter(filesOf(only(m, base)), filesOf(only(t, base)));
    if (clash.length) return gh(`GitHub · Pull request ${b} → main: "This branch has conflicts that must be resolved" (${clash.join(', ')}).\nFix it on your laptop: git switch ${b} · git pull · git merge origin/main · resolve · git push. Then merge again.`);
    const n = ++S.pr, c = { id: hid(S.n), p: [m, t], lane: 0, msg: `Merge pull request #${n} from you/${b}`, files: [...filesOf(only(t, base))], local: false, remote: true, seq: S.n++, by: 'GitHub' };
    S.c.push(c); S.R.br.main = c.id; delete S.R.br[b]; S.f.prId = c.id;
    gh(`GitHub · PR #${n} "${b}" reviewed, approved and merged into main (${s7(c.id)}). GitHub deleted the ${b} branch.\nNow tidy your laptop: git switch main · git pull · git branch -d ${b} · git fetch --prune`);
  }

  /* ---------- quests ---------- */
  const QUESTS = [
    ['Make a change and commit it', 'edit, git status, git add ., git commit -m "…"', () => S.f.commit],
    ['Publish your branch with an upstream', 'git push -u origin main (once; after that plain git push)', () => S.f.pushu],
    ['A teammate pushed first: get rejected, integrate, push', 'Teammate pushes → commit → git push (rejected) → git pull → git push', () => S.f.rejfix],
    ['Feature branch → pull request → back to main', 'git switch -c region-b, commit, git push -u origin region-b, Merge PR on GitHub, git switch main, git pull', () => S.f.prId && S.br.main && ancs(S.br.main).has(S.f.prId)],
    ['Resolve a merge conflict', 'Press Teammate pushes until Dana changes hospitals.py, commit your own hospitals.py edit, then git pull --no-rebase', () => S.f.conflict],
    ['Tag a baseline and push the tag', 'git tag v0.1-wk01, git push origin v0.1-wk01', () => S.f.tagpush],
    ['Park unfinished work, then bring it back', 'edit, git stash, git switch …, git switch back, git stash pop', () => S.f.stash],
    ['Undo a pushed commit the safe way', 'git revert <hash of a pushed commit>, git push', () => S.f.revert]
  ];

  /* ---------- UI ---------- */
  const QUICK = [['Edit a file', () => 'edit'], ['status', () => 'git status'], ['add .', () => 'git add .'], ['commit', () => `git commit -m "${MSG[[...S.stg][0]] || MSG[[...S.mod][0]] || 'docs: update notes — why it matters'}"`],
    ['push', () => S.up[S.head] !== undefined ? 'git push' : `git push -u origin ${S.head}`], ['fetch', () => 'git fetch'], ['pull', () => 'git pull'], ['log', () => 'git log --oneline --all'],
    ['new branch', () => `git switch -c ${S.br['region-b'] ? 'fix-' + S.n : 'region-b'}`], ['switch main', () => 'git switch main'], ['merge', () => S.head === 'main' ? `git merge ${Object.keys(S.br).find(b => b !== 'main') || 'region-b'}` : 'git merge main'],
    ['stash', () => 'git stash'], ['stash pop', () => 'git stash pop'], ['tag', () => `git tag v0.${Object.keys(S.tags).length + 1}-wk01`], ['revert last', () => 'git revert HEAD'], ['help', () => 'git help']];
  el.innerHTML = `<div class="gsim">
    <div class="gs-areas"></div>
    <div class="scroll"><svg role="img" aria-label="Commit graph: local and GitHub"></svg></div>
    <div class="gs-legend"><span><i class="dot"></i>on your laptop</span><span><i class="dot ghost"></i>on GitHub only (not fetched yet)</span><span><b>origin/main</b> = what your laptop last saw of GitHub</span></div>
    <div class="gs-term"><pre aria-live="polite"></pre><form><label class="ps"></label><input aria-label="Type a git command" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type a git command, e.g. git status"></form></div>
    <div class="gs-btns"><span class="gs-k">Laptop</span>${QUICK.map((q, i) => `<button type="button" data-q="${i}">${esc(q[0])}</button>`).join('')}</div>
    <div class="gs-btns"><span class="gs-k">GitHub</span><button type="button" data-gh="team">Teammate pushes to main</button><button type="button" data-gh="pr">Merge PR on GitHub</button><button type="button" data-gh="reset">Reset everything</button></div>
    <details class="gs-quests" open><summary>Quests <b class="qn"></b></summary><ol></ol></details>
  </div>`;
  const pre = $('.gs-term pre', el), inp = $('.gs-term input', el);

  function areas() {
    const x = ab(), li = (k, f, cls = '') => `<li class="${cls}"><code>${k}</code> ${esc(f)}</li>`;
    const wt = [...[...S.conf].map(f => li('UU', f, 'bad')), ...[...S.mod].map(f => li('M', f)), ...[...S.unt].map(f => li('??', f)), ...(S.ign ? [li('!!', '.env (ignored)', 'mute')] : [])];
    const rb = Object.entries(S.R.br).map(([b, id]) => li(s7(id), b, S.T[b] === id ? '' : 'new')).concat(Object.keys(S.R.tags).map(t => li('tag', t)));
    $('.gs-areas', el).innerHTML = `
      <div><h4>Working tree</h4><small>your files on disk · edit</small><ul>${wt.join('') || '<li class="mute">clean</li>'}</ul></div>
      <div><h4>Staging area</h4><small>next snapshot · git add</small><ul>${[...S.stg].map(f => li('A', f)).join('') || '<li class="mute">empty</li>'}</ul></div>
      <div><h4>Local repo</h4><small>your history · git commit</small><ul>${li(s7(tip()), 'HEAD → ' + S.head)}${x ? `<li class="${x.b ? 'new' : ''}">${x.a || x.b ? `${x.a} ahead, ${x.b} behind origin/${esc(x.u)}` : 'in sync with origin/' + esc(x.u)}</li>` : '<li class="mute">no upstream yet</li>'}${S.stash.length ? `<li>${S.stash.length} stash entr${S.stash.length > 1 ? 'ies' : 'y'}</li>` : ''}${S.merging ? '<li class="bad">merge in progress</li>' : ''}</ul></div>
      <div class="gh"><h4>GitHub (origin)</h4><small>shared · git push ↑ · git fetch/pull ↓</small><ul>${rb.join('')}</ul></div>`;
  }
  function graph() {
    const roots = [...Object.values(S.br), ...Object.values(S.T), ...Object.values(S.tags), ...Object.values(S.R.br), ...Object.values(S.R.tags)];
    const vis = new Set(); roots.forEach(r => ancs(r).forEach(x => vis.add(x)));
    const cs = [...vis].map(C_).sort((a, b) => a.seq - b.seq), rank = new Map(cs.map((c, i) => [c.id, i]));
    const lab = {}; const add = (id, t, k) => (lab[id] = lab[id] || []).push([t, k]);
    Object.entries(S.br).forEach(([b, id]) => add(id, (b === S.head ? 'HEAD → ' : '') + b, b === S.head ? 'h' : 'b'));
    Object.entries(S.T).forEach(([b, id]) => add(id, 'origin/' + b, 'o'));
    Object.entries(S.R.br).forEach(([b, id]) => { if (S.T[b] !== id) add(id, 'GitHub: ' + b, 'g') });
    Object.entries(S.tags).forEach(([t, id]) => add(id, '⌂ ' + t, 't'));
    const mxl = Math.max(1, ...Object.values(lab).map(l => l.length)), mlane = Math.max(0, ...cs.map(c => c.lane));
    const top = 16 + mxl * 15, X = c => 46 + rank.get(c.id) * 86, Y = c => top + c.lane * 58, Wd = Math.max(600, 92 + cs.length * 86), H = top + mlane * 58 + 30;
    let g = '';
    cs.forEach(c => c.p.forEach(pi => { const p = C_(pi); if (!vis.has(pi)) return; g += `<path d="M${X(p)} ${Y(p)} C${X(p) + 43} ${Y(p)} ${X(c) - 43} ${Y(c)} ${X(c)} ${Y(c)}" stroke="var(--mute)" stroke-width="2" fill="none"${c.local ? '' : ' stroke-dasharray="4 4"'}/>` }));
    cs.forEach(c => { const col = c.lane ? 'var(--warn)' : 'var(--teal)'; g += `<g><title>${esc(s7(c.id) + ' ' + c.msg + (c.by ? ' · ' + c.by : '') + (c.local ? '' : ' · on GitHub only'))}</title><circle cx="${X(c)}" cy="${Y(c)}" r="13" fill="${c.local ? col : 'var(--bg)'}" stroke="${col}" stroke-width="2"${c.local ? '' : ' stroke-dasharray="3 3"'}/><text x="${X(c)}" y="${Y(c) + 4}" text-anchor="middle" font-size="10" fill="${c.local ? '#fff' : col}" font-family="JetBrains Mono">${c.id.slice(0, 3)}</text>${c.remote && c.local ? `<circle cx="${X(c) + 11}" cy="${Y(c) + 11}" r="4" fill="var(--ok)"><title>also on GitHub</title></circle>` : ''}</g>` });
    const fill = { h: 'var(--ink)', b: 'var(--ink)', o: 'var(--teal)', g: 'var(--warn)', t: 'var(--mute)' };
    Object.entries(lab).forEach(([id, ls]) => { const c = C_(id); ls.forEach(([t, k], i) => { g += `<text x="${X(c)}" y="${Y(c) - 20 - i * 15}" text-anchor="middle" font-size="12" font-family="Inter" fill="${fill[k]}" font-weight="${k === 'h' ? 700 : 400}"${k === 'o' || k === 'g' ? ' font-style="italic"' : ''}>${esc(t)}</text>` }) });
    const sv = $('svg', el); sv.setAttribute('width', Wd); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${Wd} ${H}`); sv.innerHTML = g;
    const sc = sv.parentElement; sc.scrollLeft = sc.scrollWidth;
  }
  function quests() {
    let n = 0; $('.gs-quests ol', el).innerHTML = QUESTS.map(([t, how, done]) => { const d = !!done(); n += d; return `<li class="${d ? 'done' : ''}"><b>${d ? '✓ ' : ''}${esc(t)}</b><br><small>${esc(how)}</small></li>` }).join('');
    $('.qn', el).textContent = `${n} / ${QUESTS.length}`;
  }
  function draw() {
    pre.innerHTML = S.log.slice(-400).map(([k, t]) => `<span class="${k}">${esc(t)}</span>`).join('\n'); pre.scrollTop = pre.scrollHeight;
    $('.ps', el).textContent = `~/drone-network (${S.head}${S.merging ? '|MERGING' : ''}) $`;
    areas(); graph(); quests();
  }
  function run(line) {
    line = line.trim(); if (!line) return; S.hist.push(line); S.hi = S.hist.length;
    out(`$ ${line}`, 'p');
    const tk = (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(t => t.replace(/^(["'])(.*)\1$/, '$2'));
    try {
      if (tk[0] === 'clear') S.log = [];
      else if (tk[0] === 'edit' || tk[0] === 'vim' || tk[0] === 'code' || tk[0] === 'nano') edit(tk[1]);
      else if (tk[0] === 'help') G.help();
      else if (tk[0] !== 'git') err(`${tk[0]}: command not found. This terminal speaks git (try git help) plus edit <file>.`);
      else if (!tk[1]) G.help();
      else if (G[tk[1]]) G[tk[1]](tk.slice(2));
      else err(`git: '${tk[1]}' is not a git command in this simulator. See 'git help'.`);
    } catch (x) { err('simulator error: ' + x.message) }
    draw();
  }
  $('form', el).onsubmit = e => { e.preventDefault(); run(inp.value); inp.value = '' };
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowUp' && S.hi > 0) { inp.value = S.hist[--S.hi]; e.preventDefault() } else if (e.key === 'ArrowDown') { S.hi = Math.min(S.hist.length, S.hi + 1); inp.value = S.hist[S.hi] || '' } });
  el.addEventListener('click', e => {
    const q = e.target.dataset.q, g = e.target.dataset.gh;
    if (q !== undefined) run(QUICK[+q][1]());
    if (g === 'team') { teammate(); draw() } else if (g === 'pr') { mergePR(); draw() } else if (g === 'reset') { init(); start() }
  });
  function start() { out('You cloned github.com/you/drone-network. Type git commands, or use the buttons (they type the real command for you).\nStart with: edit  →  git status  →  git add .  →  git commit -m "…"  →  git push', 'h'); draw() }
  init(); start();
};
})();
