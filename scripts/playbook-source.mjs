/* playbook-source: the rendered kit rep-playbook-test reads (W694). It is generated and never committed in
   sylentt-smb-site-generation (worker-reps/scripts/playbook.mjs), so a fresh checkout has none and an old one may be stale. It is
   made fresh from the kit on every run: nothing on disk is trusted. A generator that fails, throws here with its command. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export function freshPlaybook(worker) {
  const file = path.join(worker, 'src/playbook.gen.js');
  const read = () => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
  const before = read();
  const r = spawnSync(process.execPath, ['scripts/playbook.mjs'], { cwd: worker, encoding: 'utf8', timeout: 60000 });
  const after = read();
  if (r.status !== 0 || after === null) {
    const why = r.error?.message || (r.stderr || r.stdout || '').trim().split('\n')[0] || 'it wrote no file';
    throw new Error(`the Playbook could not be generated: run \`node scripts/playbook.mjs\` in ${worker} (${why})`);
  }
  return { file, was: before === null ? 'missing' : before === after ? 'current' : 'stale' };
}
