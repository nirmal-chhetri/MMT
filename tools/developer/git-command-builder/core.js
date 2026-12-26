(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["git-command-builder"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const CMDS = [
    ['Undo last commit (keep staged)','git reset --soft HEAD~1','Moves HEAD back 1 commit, keeping changes staged'],
    ['Unstage file','git restore --staged <file>','Removes file from index without losing working edits'],
    ['Discard unstaged edits','git restore <file>','Reverts working tree file to HEAD'],
    ['Amend commit message','git commit --amend -m "<msg>"','Rewrites last local commit message'],
    ['Interactive squash last N','git rebase -i HEAD~3','Squash, fixup, or reorder recent local commits'],
    ['Stash including untracked','git stash push -u -m "<note>"','Saves tracked and untracked changes safely'],
    ['Apply and drop latest stash','git stash pop','Restores latest stash and removes it from stack'],
    ['Create and switch branch','git switch -c <branch>','Modern replacement for checkout -b'],
    ['Cherry-pick single commit','git cherry-pick <sha>','Applies one commit onto current branch'],
    ['Safe force push','git push --force-with-lease','Refuses overwrite if remote moved unexpectedly'],
    ['Recover lost commit','git reflog','Lists recent HEAD positions for recovery'],
    ['Add linked worktree','git worktree add ../<dir> <branch>','Check out second branch in parallel directory'],
    ['Binary search regression','git bisect start && git bisect bad && git bisect good <tag>','Finds first bad commit in O(log n)'],
    ['Annotated release tag','git tag -a v1.0.0 -m "Release v1.0.0"','Creates signed/annotated Git tag'],
    ['Compact graph log','git log --oneline --graph --decorate -n 20','Visual branch history overview']
  ].map(([task, command, note]) => ({ task, command, note }));
  function lookupGit(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return CMDS;
    const hits = CMDS.filter(c => `${c.task} ${c.command} ${c.note}`.toLowerCase().includes(q));
    if (!hits.length) throw new Error(`No Git command matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const rows = mode === 'All commands' ? CMDS : lookupGit(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return rows.map(r => `${r.task}\n  $ ${r.command}\n  # ${r.note}`).join('\n\n');
  }
  return { MAX_INPUT_BYTES, CMDS, lookupGit, run, panelConfig: {
    sample: 'undo', modes: ['Search', 'All commands', 'JSON'], code: true,
    placeholder: 'Search Git task (undo, stash, rebase, worktree, bisect, force)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
