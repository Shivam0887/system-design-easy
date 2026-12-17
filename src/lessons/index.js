/*============================================================================
  TOPIC REGISTRY
  Central catalog for technical explainers, system design architectures,
  networking guides, and tech news breakdowns. Each topic plugs into the
  sidebar, classroom notes drawer, and 2.5D multi-aspect diagram stage.
============================================================================*/

import { internetParts } from './internet-parts.js';
import { shorts } from './shorts.js';
import { agentLimits } from './agent-limits.js';
import { gitWorktrees } from './git-worktrees.js';
import { docker } from './docker.js';
import { concurrency } from './concurrency.js';

export const lessons = [...internetParts, ...shorts, agentLimits, gitWorktrees, docker, concurrency];

export function findLesson(id, number = 1) {
  // Preserve links to the original walkthrough. Its connection setup started
  // at chapter 13. Older reference URLs numbered the equipment tour as 17.
  if (id === 'internet' || id === 'internet-reference') {
    return internetParts[number >= 13 && number <= 18 ? 1 : 0];
  }
  return lessons.find((lesson) => lesson.id === id) ?? lessons[0];
}
