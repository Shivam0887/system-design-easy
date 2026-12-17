import { beat, lesson } from './short-lesson.js';

const shot = (name, seconds, caption, voice) =>
  beat('wt-' + name, seconds, caption, voice, 'wt-' + name);

const phases = [
  shot('skip', 7, 'Three tracks. Hit Next on the last one. Silence.',
    'A bug report just came in. On track three, Next should loop back to track one. Instead… silence.'),
  shot('wip', 8, 'I’m building a queue in the same player.js file.',
    'I’ve staged queue.js for my next commit. I’m still wiring it into player.js, the file with the bug.'),
  shot('windows', 7, 'Two editor windows can still point to one file.',
    'What if I open app twice? I save in one window. Both still read the same file.'),
  shot('switch', 8, 'A branch points to a commit. Switching reuses the folder.',
    'Queue and main point to the same commit. Switching to main here would bring my edits along. I need a clean copy.'),
  shot('split', 8, 'A worktree is a folder of files you can edit.',
    'I stay on queue. The app folder is already a worktree. Git can create another one from main, with clean files.'),
  shot('add', 11, 'Keep app open. Create a sibling folder from main.',
    'From app, run git worktree add. Dash b loop creates a branch named loop. Dot dot slash fix puts the folder beside app. Main gives us the starting commit.'),
  shot('list', 7, 'git worktree list pairs each folder with its branch.',
    'Look at the two paths. App is still on queue. Fix is on loop. Open fix in the second editor.'),
  beat('wt-shared', 7, 'Both folders share the repository. Each has its own files.',
    'Both folders see the same commits. Only the copy of player.js in app has my queue edits.'),
  shot('fail', 8, 'Reproduce the bug in fix. Array indexes start at zero.',
    'In fix, I run the test. Our indexes are zero, one and two. Two plus one lands outside the array.'),
  shot('pass', 9, 'Wrap the index back to zero with the remainder operator.',
    'N is the track count. Percent gives the remainder. Three divided by three leaves zero. That’s track one. Run the test again. It passes!'),
  shot('stage', 8, 'Each worktree has its own staging area.',
    'In fix, I stage player.js. Watch the left side. Queue.js stays there. Only the playback change goes into this commit.'),
  shot('commit', 7, 'Committing moves loop to a new snapshot.',
    'I commit in fix. Follow the loop label to the new commit. Main and queue still point to the original.'),
  shot('merge', 9, 'In fix, switch to main and merge loop.',
    'Main is free, so I switch to it in fix. Since main hasn’t moved, a fast-forward merge takes it straight to the tested commit.'),
  shot('clean', 9, 'Check fix for files to keep before removing the worktree.',
    'Back in app, I check fix for files to keep, even ignored ones. Removing the folder deletes its contents. The branch and commit stay.'),
  shot('resume', 8, 'Next works on main. My queue edits are still in app.',
    'Here’s the replay on main. Three, then one! Back in app, queue.js is still staged. Right where I left it.'),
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
