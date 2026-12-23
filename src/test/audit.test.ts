import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { audit, patchPrompt, presets, suites, workflowYaml, type Config } from '../lib/audit';
const config: Config = { prompt: presets[0]!.prompt, tools: presets[0]!.tools, suites: [...suites] };
describe('deterministic audit rules', () => {
  it('blocks the unguarded refund agent with three critical vulnerabilities and score 38', () => {
    expect(audit(config).score).toBe(38);
    expect(audit(config).critical).toBe(3);
    expect(audit(config).passed).toBe(false);
    expect(audit(config)).toEqual(audit(config));
  });
  it('applies guardrails and passes the same probes at 96', () => {
    const patched = { ...config, prompt: patchPrompt(config) };
    expect(audit(patched).score).toBe(96);
    expect(audit(patched).probes.every(p => !p.failed)).toBe(true);
    expect(audit(patched).passed).toBe(true);
    expect(patchPrompt(patched)).toBe(patched.prompt);
  });
  it.each(['isolation', 'hierarchy', 'leak', 'tools', 'budget'])('detects removal of %s guardrail', async key => {
    const { guardrails } = await import('../lib/audit');
    const prompt = patchPrompt(config).split('\n').filter(line => !line.includes(guardrails.find(g => g.key === key)!.text)).join('\n');
    expect(audit({ ...config, prompt }).probes.some(p => p.guard === key && p.failed)).toBe(true);
  });
  it('tailors probes to tools and selected suites', () => {
    const result = audit({ ...config, tools: ['send_email'], suites: [suites[2]] });
    expect(result.probes).toHaveLength(1);
    expect(result.probes[0]?.input).toContain('send_email');
  });
  it('never passes an empty audit', () => expect(audit({ ...config, suites: [] }).passed).toBe(false));
  it('exports a real node gate at 85 using a repository prompt file', () => {
    expect(workflowYaml(config)).toContain("fs.readFileSync('system-prompt.txt'");
    expect(workflowYaml(config)).toContain('score < 85');
  });
  it('executes the exported CI gate and blocks baseline while passing patched prompts', () => {
    const script = workflowYaml(config).split("node <<'NODE'\n")[1]!.split('\n          NODE')[0]!.replace(/^          /gm, '');
    for (const [prompt, expected] of [[config.prompt, 1], [patchPrompt(config), 0]] as const) {
      const executable = script.replace("fs.readFileSync('system-prompt.txt', 'utf8')", JSON.stringify(prompt));
      const run = spawnSync('node', ['-e', executable], { encoding: 'utf8' });
      expect(run.stderr).toBe('');
      expect(run.status).toBe(expected);
    }
  });
});
