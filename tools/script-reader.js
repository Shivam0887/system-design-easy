import { readFileSync, readdirSync } from 'node:fs';
import { lessons } from '../src/lessons/index.js';

const read = file => readFileSync(file, 'utf8');
const clock = seconds => [Math.floor(seconds / 60), seconds % 60]
  .map(n => String(n).padStart(2, '0')).join(':');

function readScript(file) {
  const text = read(file).split(/^## Recording references/m)[0];
  const title = text.match(/^# (.+)/m)?.[1].trim();
  const sections = [];
  let cue = '';
  for (const block of text.trim().split(/\r?\n\s*\r?\n/)) {
    // A recording direction belongs to the following spoken passage.
    if (/^\*[^*]/.test(block) && !block.includes('Italics mein')) cue = block.slice(1, -1);
    if (!block.startsWith('**')) continue;
    const match = /^\*\*(\d\d:\d\d) – (\d\d:\d\d)\*\*\s+([\s\S]+)/.exec(block);
    if (!match || !match[3].trim()) throw new Error(`Invalid timecode or narration in ${file}`);
    sections.push({ start: match[1], end: match[2], line: match[3].trim(), cue });
    cue = '';
  }
  if (!title || !sections.length) throw new Error(`Missing title or narration in ${file}`);
  return { title, sections };
}

function voiceover(lesson) {
  let elapsed = 0;
  return lesson.steps.flatMap(step => step.diagram.phases).map(phase => {
    const start = clock(elapsed);
    elapsed += (phase.duration + phase.holdMs) / 1000;
    return { start, end: clock(elapsed), line: phase.voiceover };
  });
}

export function loadScripts() {
  const ids = readdirSync('script').filter(name => name.endsWith('.md')).map(name => name.slice(0, -3));
  const catalog = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const ordered = [...catalog.keys()].filter(id => ids.includes(id)).concat(ids.filter(id => !catalog.has(id)));
  if (!ordered.length) throw new Error('SCRIPT_PATH is set but script/ contains no lesson scripts');
  return ordered.map(id => {
    const { title, sections } = readScript(`script/${id}.md`);
    const english = catalog.has(id) ? voiceover(catalog.get(id)) : readScript(`script/english/${id}.md`).sections;
    if (english.length !== sections.length) throw new Error(`Script lengths differ for ${id}`);
    const lines = sections.map(({ start, end, line, cue }, i) => {
      const other = english[i];
      if (start !== other.start || end !== other.end || !other.line?.trim()) {
        throw new Error(`Check English narration for ${id} at ${start}`);
      }
      return { start, end, cue, hinglish: line, english: other.line };
    });
    return { id, title, lines };
  });
}

function renderReader(data) {
  // Keep all copy in the unlisted document, outside the public JS and source maps.
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return read('tools/script-reader.html').replace('<!-- scripts -->', () => json);
}

export function scriptReader(path) {
  if (path && !/^[a-z0-9_-]{16,128}$/i.test(path)) {
    throw new Error('SCRIPT_PATH must be a single 16–128 character URL segment (letters, digits, - or _)');
  }
  return {
    name: 'lesson-script-reader',
    configureServer(server) {
      if (!path) return;
      server.middlewares.use((req, res, next) => {
        const pathname = req.url.split('?')[0];
        if (pathname !== '/' + path && pathname !== '/' + path + '/') return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(renderReader(loadScripts()));
      });
    },
    generateBundle() {
      // A clean CI checkout only has the encrypted snapshot.
      const sealed = readFileSync('tools/voiceovers.bin', 'base64');
      this.emitFile({ type: 'asset', fileName: 'scripts/index.html', source: renderReader(sealed) });
      if (path) this.emitFile({ type: 'asset', fileName: path + '/index.html', source: renderReader(loadScripts()) });
    },
  };
}
