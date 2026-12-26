# Contributing to MMT

Use the [issue](https://github.com/nirmal-chhetri/MMT/issues) to agree on the
task, the branch to work on it, and the [pull request](https://github.com/nirmal-chhetri/MMT/pulls)
to show what changed. A teammate should be able to pick up the work from those
records without access to a private chat.

## Write a brief

Check existing issues and pull requests for overlap. Add the following to the
issue or use it in a local task brief. Use invented data in every example.

```text
Outcome       Who needs to do what?
Example       Sample input → exact expected result
Edge case     What should happen when something goes wrong?
Scope         What is included and what is deferred?
Acceptance    How can another person tell that it works?
Owner         Who is editing which part, and who will review it?
```

For example, a proposal for a unit converter could say “A cook on a phone can
enter 1.25 kg and read 1,250 g. A blank field shows a prompt, never a zero.
Changing the input updates the result offline. Cover kilograms to grams only.”
This illustrates the level of detail to aim for. The team still needs to
choose MMT’s first tool.

## Start or resume work

If you need a local copy, run these commands in the folder that will contain MMT.

```sh
git clone https://github.com/nirmal-chhetri/MMT.git
cd MMT
```

From the repository root, check your local changes and the latest shared work.

```sh
git status --short --branch
git fetch origin
git rev-parse HEAD
git log -1 --oneline origin/main
```

For a **new task**, start from the latest shared code with a clean working tree.
Replace the example branch name with a short description of the task.

```sh
git switch --no-track -c docs/clarify-input-limits origin/main
```

For a **handoff**, switch to the named branch in a clean checkout. Use
`git switch branch-name` for a local branch or `git switch --track origin/branch-name`
for a shared branch you have yet to check out. Replace `branch-name` with the
actual name. Compare `git rev-parse HEAD` with the handoff. Resolve mismatches
with the previous owner. Give concurrent writers separate branches and separate
checkouts or worktrees.

## Work with an AI assistant

Open the repository root in Antigravity. Its workspace rules include the
root [AGENTS.md](AGENTS.md). For an assistant without repository access, supply
that file, the relevant guide sections and a sanitized brief. A second assistant
needs the current branch or a patch to see another assistant’s edits.
[Antigravity rule discovery](https://antigravity.google/docs/rules/)

Paste this prompt and replace the brackets. Pick one mode per assignment.

```text
Read AGENTS.md and the linked MMT guidance relevant to this task.
Mode [plan only / implement / review only]
Task [issue or brief, including the input and expected result]
Starting point [branch and commit, plus any pending patch]
Scope [files or behavior you own, exclusions and work owned by others]
Checks [what to run or inspect, including an edge case]
Delivery [chat only / local changes / commit / push branch / open pull request]
Flag conflicts with the brief. End with status, branch, commit, pending edits,
decisions, checks, open questions and the next action.
```

**Example for this planning phase**

> Plan only. Read the MMT guides and propose two ways to measure whether a tool
> works after disconnecting. Explain how each would catch an attempted upload.
> Use synthetic data. Return the trade-offs and a recommended test in chat.
> Leave the repository untouched.

## Share and review the change

- For documentation, follow the steps as a newcomer, open links and check that
  examples match the repository. For code, run the checks in the
  [engineering guide](docs/engineering.md#review-a-tool) that apply to the change.
- Inspect `git status --short`, `git diff` and `git diff --cached`. Check new
  files too. Keep unrelated edits out of the pull request.
- When sharing a branch, stage the intended files, review the staged diff and
  commit. Push the task branch to your writable remote. Open a pull request
  against MMT’s `main`, link the issue and include the handoff below.
- For a shared decision such as adding a dependency or changing browser support,
  record the need, options, cost and decision in the pull request. Update the
  affected guide when the team adopts it.
- Ask the reviewer to reproduce the example and one failure case. Flag missing
  evidence explicitly so the next person knows what remains.

## Hand off the work

Use this block in the pull request or pass it directly to the next person or
assistant. Update it when the owner changes. For local work, include a patch
or the changed files if the recipient cannot access your checkout. Check that
new files are included. An ordinary `git diff` omits untracked files.

```text
Task and status    [issue or brief, planned / in progress / blocked / ready for review]
Where to resume    [branch, full commit ID, shared or local, uncommitted files]
Changes            [files, behavior, decision and why]
Verification       [commands or manual steps, environment, actual results, untested cases]
Open questions     [blocker or decision, who can resolve it]
Next action        [one concrete step, owner and expected result]
```

To review someone else’s work, verify the starting point, reproduce the stated
result, and describe any discrepancy with the smallest example that shows it.
