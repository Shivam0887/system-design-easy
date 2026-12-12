/*============================================================================
  TOPIC REGISTRY
  Central catalog for technical explainers, system design architectures,
  networking guides, and tech news breakdowns. Each topic plugs into the
  sidebar, classroom notes drawer, and 2.5D multi-aspect diagram stage.
============================================================================*/

import { internetLesson } from './internet.js';

export const lessons = [internetLesson];

export function findLesson(id) {
  return lessons.find((lesson) => lesson.id === id) ?? lessons[0];
}
