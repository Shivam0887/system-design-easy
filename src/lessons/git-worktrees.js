import { beat, lesson } from './short-lesson.js';

const shot = (name, seconds, caption, voice) =>
  beat('wt-' + name, seconds, caption, voice, 'wt-' + name);

const phases = [
  shot('skip', 7, 'Three tracks. Hit Next on the last one. Silence.',
    'On the last song, Next should take us from track 3 to track 1. Instead, we get silence.'),
  shot('wip', 8, 'I’m building a queue in the same player.js file.',
    'I’m adding a queue to player.js, the very file with the bug. I’ve already marked queue.js for my next commit.'),
  shot('windows', 7, 'Two editor windows can still point to one file.',
    'Can I open another editor window? Watch what happens when I save. Both windows show the same edit.'),
  shot('switch', 8, 'A branch points to a commit. Switching reuses the folder.',
    'A branch points to a saved snapshot, called a commit. Both branches share this commit, so my edits would come along.'),
  shot('split', 8, 'A worktree is a folder of files you can edit.',
    'Git calls this working folder a worktree. I can create another from main without touching my queue changes.'),
  shot('add', 11, 'Keep app open. Create a sibling folder from main.',
    'Run git worktree add -b loop ../fix main. Git creates loop from main and opens a clean copy in fix, right beside app.'),
  shot('list', 7, 'git worktree list pairs each folder with its branch.',
    'Run git worktree list. The app folder is on queue. The fix folder is on loop. Open fix separately.'),
  beat('wt-shared', 7, 'Both folders share the repository. Each has its own files.',
    'Both folders share Git history, but only player.js in app contains my unfinished queue code.'),
  shot('fail', 8, 'Reproduce the bug in fix. Array indexes start at zero.',
    'The test fails. Our 3 tracks have indexes 0, 1 and 2. Next tries index 3, which doesn’t exist.'),
  shot('pass', 9, 'Wrap the index back to zero with the remainder operator.',
    'We wrap around using the remainder operator, %. With 3 tracks, 3 % 3 gives index 0. Track 1 plays. Test passed!'),
  shot('stage', 8, 'Each worktree has its own staging area.',
    'Each worktree has its own staging area. I stage player.js in fix. In app, queue.js stays staged for later.'),
  shot('commit', 7, 'Committing moves loop to a new snapshot.',
    'I commit the fix. Only loop moves to the new commit. Main and queue stay where they were.'),
  shot('merge', 9, 'In fix, switch to main and merge loop.',
    'In fix, I switch to main and merge loop. Since main hasn’t changed, Git simply moves it to the tested commit. That’s a fast-forward.'),
  shot('clean', 9, 'Check fix for files to keep before removing the worktree.',
    'Back in app, I check fix for anything worth keeping, including ignored files. Removing the worktree deletes that folder. The branch and commit remain.'),
  shot('resume', 8, 'Next works on main. My queue edits are still in app.',
    'Let’s try Next on main. Track 3 goes straight to track 1. And my queue work is right where I left it.'),
];

export const gitWorktrees = {
  ...lesson('git-worktrees', 'Developer Tools', 'Git Worktrees', phases, [
    { term: 'Starting state', summary: 'In app/, queue and local main point to the same commit. On queue, a new queue.js is staged and player.js has unstaged edits. Switching branches can carry edits along. Git normally blocks a switch that would overwrite them. Stashing is another option if you only need one checkout at a time.' },
    { term: 'Create the second checkout', summary: 'From app/, run <code>git worktree add -b loop ../fix main</code>. Here loop and ../fix are new. Use <code>git worktree list</code> to see paths, commit IDs and branches. Open ../fix in another editor window. For an existing free branch named loop, use <code>git worktree add ../fix loop</code> instead.' },
    { term: 'Shared and separate state', summary: 'Both folders use the same repository, commits and local branch names. Each has its own files, HEAD (current checkout) and index (staging area). Git normally prevents checking out the same branch in two worktrees. Install any missing dependencies in the new folder and use different ports for simultaneous dev servers.' },
    { term: 'Reproduce and test', summary: 'Run <code>cd ../fix</code> then <code>node --test</code>. This example project already has a test expecting <code>next(2, 3)</code> to return 0. For a nonempty list of n tracks and a valid index i, change <code>return i + 1</code> to <code>return (i + 1) % n</code> in player.js. Handle an empty list separately. Rerun the test.' },
    { term: 'Commit only the fix', summary: 'In fix/, run <code>git add player.js</code> and <code>git diff --cached</code>. Check that the diff contains only the playback change. Run <code>git commit -m "Loop playback"</code>. The queue work in app/ stays separate.' },
    { term: 'Fast-forward main', summary: 'In the clean fix/ folder, run <code>git switch main</code> and <code>git merge --ff-only loop</code>. This works because main is free and has not diverged. If it has diverged, the merge stops. This example updates local main. Follow your team’s review and deployment process to ship it.' },
    { term: 'Finish and resume', summary: 'From fix/, run <code>cd ../app</code> then <code>git -C ../fix status --ignored</code>. Preserve any files you need, including ignored files. Close that editor and run <code>git worktree remove ../fix</code> when done. This removes the linked folder. The branch remains. Save your queue work before integrating main into queue later.' },
    { term: 'Git reference', summary: '<a href="https://git-scm.com/docs/git-worktree" target="_blank" rel="noreferrer">Worktrees</a> · <a href="https://git-scm.com/docs/git-switch" target="_blank" rel="noreferrer">Switching branches</a> · <a href="https://git-scm.com/docs/git-merge" target="_blank" rel="noreferrer">Fast-forward merges</a>' },
  ]),
  subtitle: 'Fix a playback bug without interrupting a feature',
  singleTake: true,
};
