import { Bench } from 'tinybench';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { XorFragmentStrategy } from '../src/lib/obfuscation/xor-fragment.strategy';

async function main() {
  const strategy = new XorFragmentStrategy();
  const bench = new Bench({ time: 500 });

  for (const size of [16, 256, 4096]) {
    const value = 'a'.repeat(size);
    bench.add(`obfuscate ${size}B`, () => {
      strategy.obfuscate(value);
    });
    const frag = strategy.obfuscate(value);
    bench.add(`reveal ${size}B`, () => {
      strategy.reveal(frag);
    });
    bench.add(`rotateKey ${size}B`, () => {
      const f = strategy.obfuscate(value);
      strategy.rotateKey(f);
    });
  }

  await bench.run();

  const lines = ['# Benchmarks', '', '| Task | ops/sec | avg (ms) |', '| --- | ---: | ---: |'];
  for (const t of bench.tasks) {
    const r = t.result!;
    lines.push(`| ${t.name} | ${Math.round(r.hz).toLocaleString()} | ${(r.mean).toFixed(4)} |`);
  }
  writeFileSync(join(__dirname, '..', 'BENCHMARKS.md'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
