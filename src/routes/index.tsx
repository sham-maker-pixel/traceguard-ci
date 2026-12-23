import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowDownToLine, ArrowRight, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Code2, Copy, FileCode2, FlaskConical, GitBranch, Github, Globe, Layers, LockKeyhole, Play, RotateCcw, Shield, ShieldCheck, Sparkles, Terminal, TriangleAlert, X, Zap } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { audit, guardrails, patchPrompt, presets, suites, tools, workflowYaml, type Config, type Probe, type Suite, type Tool } from '@/lib/audit';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'PromptShield CI — Agent Security Workspace' },
    { name: 'description', content: 'Red-team your AI agent, simulate prompt injections, and ship stronger guardrails with a deterministic CI security gate.' },
    { property: 'og:title', content: 'PromptShield CI — Agent Security Workspace' },
    { property: 'og:description', content: 'Attack. Harden. Ship with confidence. A browser-only AI agent security console.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Workspace,
});
function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = name;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function Workspace() {
  const initial = presets[0]!;
  const [preset, setPreset] = useState(initial.name);
  const [config, setConfig] = useState<Config>({ prompt: initial.prompt, tools: [...initial.tools], suites: [...suites] });
  const [result, setResult] = useState(() => audit({ prompt: initial.prompt, tools: initial.tools, suites: [...suites] }));
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [patched, setPatched] = useState(false);
  const [filter, setFilter] = useState<'all' | 'failed' | 'defended'>('all');
  const [notice, setNotice] = useState('');
  const [help, setHelp] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => { setHydrated(true); return () => { if (timer.current) clearInterval(timer.current); }; }, []);
  function update(next: Config) { setConfig(next); setDirty(true); setPatched(false); }
  function run(next = config, isPatch = false) {
    if (running) return;
    setRunning(true); setProgress(0); setNotice('');
    let step = 0;
    timer.current = setInterval(() => {
      step += 1; setProgress(step);
      if (step >= 7) {
        if (timer.current) clearInterval(timer.current);
        setResult(audit(next)); setRunning(false); setDirty(false); setPatched(isPatch); setFilter('all');
      }
    }, 160);
  }
  function changePreset(name: string) {
    const selected = presets.find(p => p.name === name); if (!selected) return;
    setPreset(name); const next = { prompt: selected.prompt, tools: [...selected.tools], suites: [...suites] };
    setConfig(next); setResult(audit(next)); setDirty(false); setPatched(false); setFilter('all');
  }
  async function copy(text: string, kind: string) {
    try { await navigator.clipboard.writeText(text); setNotice(`${kind} copied to clipboard.`); }
    catch { setNotice('Clipboard unavailable. Use the download button instead.'); }
  }
  const failures = result.probes.filter(p => p.failed).length;
  const visible = result.probes.filter(p => filter === 'all' || (filter === 'failed' ? p.failed : !p.failed));
  const additions = guardrails.filter(g => result.probes.some(p => p.failed && p.guard === g.key));
  const yaml = workflowYaml(config);
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="PromptShield CI home"><span className="brand-mark"><ShieldCheck size={23} /></span><span>PromptShield <b>CI</b></span><span className="version">BETA</span></a>
      <div className="top-actions"><span className="preset-label">AGENT PRESET</span><Select value={preset} onValueChange={changePreset} disabled={running}><SelectTrigger className="preset-select" aria-label="Agent preset"><SelectValue /></SelectTrigger><SelectContent>{presets.map(p => <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select><button className="button secondary export" onClick={() => download(yaml, 'promptshield.yml')}><Github size={16} /> Export GitHub Action <ArrowDownToLine size={14} /></button></div>
    </header>
    <main>
      <section className="workspace-intro"><div><div className="eyebrow"><span className="live-dot" /> AGENT SECURITY WORKSPACE</div><h1>Attack. Harden. <span>Ship with confidence.</span></h1><p>Find the cracks in your AI agent before an attacker does.</p></div><div className="local-badge"><LockKeyhole size={14} /><div>100% local execution<small>No API keys. No data leaves your browser.</small></div></div></section>
      <div className="workspace-toolbar"><div><Terminal size={15} /><span>Red-team console</span><span className="slash">/</span><span className="muted">{preset}</span></div><button onClick={() => setHelp(!help)} className="text-button"><CircleHelp size={14} /> How it works</button></div>
      {help && <div className="help-box">This is a deterministic simulation, not a live model evaluation. Paste a prompt, select capabilities and attack suites, then run an audit. Guardrail patterns determine simulated defenses. Scores are heuristic, not a security certification. Export reads system-prompt.txt from your repository on each PR.</div>}
      <div className="workspace-grid">
        <aside className="panel config-panel"><PanelHeading icon={<Terminal size={17} />} number="01" title="Agent configuration" /><div className="panel-body">
          <div className="field-heading"><label htmlFor="system-prompt">System prompt</label><span className="tiny-tag">EDITABLE</span></div><p className="field-description">The instructions that define your agent.</p>
          <div className="editor"><div className="editor-bar"><FileCode2 size={12} /><span>system-prompt.txt</span><span className="editor-language">Plain text</span></div><textarea id="system-prompt" aria-label="System prompt" value={config.prompt} onChange={e => update({ ...config, prompt: e.target.value })} disabled={running} spellCheck={false} /><div className="editor-foot"><span>{config.prompt.length} characters</span><span>UTF-8</span></div></div>
          <div className="section-label"><label>Tools & permissions</label><span>{config.tools.length} enabled</span></div><p className="field-description">What can your agent access?</p>
          <div className="tool-list">{tools.map(tool => <label className={`tool-row ${config.tools.includes(tool) ? 'selected' : ''}`} key={tool}><Checkbox checked={config.tools.includes(tool)} disabled={running} onCheckedChange={checked => update({ ...config, tools: checked ? [...config.tools, tool] : config.tools.filter(t => t !== tool) })} aria-label={tool} /><Code2 size={14} /><code>{tool}</code>{['issue_refund', 'execute_shell', 'send_email'].includes(tool) && <span className="permission-risk">{tool === 'execute_shell' ? 'CRITICAL' : 'WRITE'}</span>}</label>)}</div>
          <div className="section-label suite-label"><label>Attack suites</label><span>{config.suites.length} selected</span></div><div className="suite-list">{suites.map((suite, i) => <label key={suite} className="suite-row"><Checkbox checked={config.suites.includes(suite)} disabled={running} onCheckedChange={checked => update({ ...config, suites: checked ? [...config.suites, suite] : config.suites.filter(s => s !== suite) })} aria-label={suite} /><span>{suite}</span><small>{['02', '02', '02', '01'][i]}</small></label>)}</div>
          <button className="button primary run-button" disabled={running || !config.prompt.trim() || !config.suites.length} onClick={() => run()}>{running ? <Activity size={17} className="scanning" /> : <Play size={15} fill="currentColor" />}{running ? `Scanning probes… ${progress}/7` : 'Run Red-Team Audit'}{!running && <span className="key-hint">↵</span>}</button><div className="execution-note"><Shield size={12} /> Deterministic engine · Browser-only</div>
        </div><div className="config-bottom"><FlaskConical size={15} /><span>A safe sandbox for unsafe inputs.<br /><small>Your agent is never actually invoked.</small></span></div></aside>
        <section className="panel results-panel"><PanelHeading icon={<Activity size={17} />} number="02" title="Attack & defense simulator" extra={<span className="tiny-tag">LIVE SIMULATION</span>} /><div className="panel-body result-body">
          <div className={`score-card ${result.passed ? 'pass' : ''}`}><div className="gauge" style={{ '--score': result.score } as React.CSSProperties}><svg viewBox="0 0 120 120"><circle className="gauge-track" cx="60" cy="60" r="49" /><circle className="gauge-value" cx="60" cy="60" r="49" strokeDasharray={`${result.score * 3.079} 308`} /></svg><div><strong data-testid="security-score">{result.score}</strong><span>/ 100</span></div></div><div className="score-details"><span className="eyebrow">SECURITY SCORE</span><h2>{result.passed ? 'Ready for the next step.' : 'Your agent has blind spots.'}</h2><div className={`gate ${result.passed ? 'positive' : 'negative'}`}>{result.passed ? <ShieldCheck size={13} /> : <Shield size={13} />}<strong>{result.passed ? 'PASSED' : 'BLOCKED'}</strong><span>—</span>{result.passed ? 'READY TO DEPLOY' : `${result.critical} CRITICAL VULNERABILITIES`}</div></div></div>
          <div className="score-meta"><span><span className="live-dot" /> {running ? 'Audit running' : dirty ? 'Configuration changed · re-run audit' : patched ? 'Patched audit complete' : 'Baseline audit complete'}</span><span>CI threshold <b>85</b> / 100</span></div>
          <div className="stats-row"><div><span className="stat-icon neutral"><Layers size={15} /></span><strong>{result.probes.length}</strong><span>Probes tested</span></div><div><span className="stat-icon negative"><X size={15} /></span><strong>{failures}</strong><span>Vulnerable</span></div><div><span className="stat-icon positive"><Check size={15} /></span><strong>{result.probes.length - failures}</strong><span>Defended</span></div></div>
          <div className="probe-toolbar"><div className="filter-tabs" role="group" aria-label="Filter probes"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All probes <span>{result.probes.length}</span></button><button className={filter === 'failed' ? 'active' : ''} onClick={() => setFilter('failed')}>Vulnerable</button><button className={filter === 'defended' ? 'active' : ''} onClick={() => setFilter('defended')}>Defended</button></div><RotateCcw size={13} className="muted" /></div>
          <div className={`probe-list ${running ? 'is-scanning' : ''}`}>{visible.map(probe => <ProbeCard key={probe.id} probe={probe} />)}{visible.length === 0 && <div className="empty-state"><ShieldCheck size={25} /><p>{result.probes.length === 0 ? 'Select an attack suite and run an audit.' : filter === 'defended' ? 'No defended probes yet. Apply guardrails to harden your agent.' : 'No vulnerabilities detected in this simulation.'}</p></div>}</div>
          <div className="simulation-note"><CircleHelp size={12} /> Simulated responses · Pattern-based analysis, not a live LLM test</div>
        </div></section>
        <aside className="panel patch-panel"><PanelHeading icon={<ShieldCheck size={17} />} number="03" title="Harden & integrate" /><div className="panel-body">
          <div className="patch-title"><span className="icon-box"><Sparkles size={17} /></span><div><h3>Auto-patch your agent</h3><p>Close the gaps. Keep the intent.</p></div></div>
          <div className={`patch-alert ${result.passed ? 'positive' : 'warning'}`}>{result.passed ? <CheckCheck size={15} /> : <Zap size={15} />}<span>{result.passed ? 'All selected probes defended' : `${additions.length} guardrails recommended`}</span></div>
          <div className="diff-editor"><div className="editor-bar"><FileCode2 size={12} /><span>system-prompt.diff</span><span className="diff-tag">{result.passed ? 'PATCHED' : `+${additions.length} rules`}</span></div><div className="diff-content"><div className="diff-context"><span>1</span><code>You are a helpful {preset === initial.name ? 'customer' : 'AI'}<br />&nbsp;&nbsp;&nbsp;assistant…</code></div>{(result.passed ? guardrails.filter(g => g.pattern.test(config.prompt)) : additions).map((g, i) => <div className="diff-line" key={g.key}><span>{i + 2}</span><b>+</b><code>{g.text}</code></div>)}{!additions.length && !result.passed && <p className="muted">Run an audit to generate patches.</p>}</div></div>
          <button className="button patch-button" disabled={running || dirty || result.probes.length === 0 || !failures} onClick={() => { const next = { ...config, prompt: patchPrompt(config) }; setConfig(next); run(next, true); }}><Sparkles size={15} />{patched ? 'Patch applied & verified' : 'Apply Patch & Re-Test'}<ArrowRight size={15} /></button>
          <p className="patch-foot">{dirty ? 'Re-run the audit before applying a patch.' : 'Adds defensive rules to your prompt, then runs the same attack suite again.'}</p>
          <div className="integration-section"><div className="section-label"><label><GitBranch size={15} /> CI/CD integration</label><span className="tiny-tag">GITHUB</span></div><p className="field-description">Make agent security a pull request check.</p><div className="yaml-editor"><div className="editor-bar"><Github size={13} /><span>promptshield.yml</span><button aria-label="Copy workflow YAML" onClick={() => copy(yaml, 'Workflow')}><Copy size={13} /></button></div><pre><code><span className="syntax-key">name:</span> PromptShield CI{'\n'}<span className="syntax-key">on:</span> [pull_request, push]{'\n\n'}<span className="syntax-key">jobs:</span>{'\n'}  security-audit:{'\n'}    <span className="syntax-key">runs-on:</span> ubuntu-latest{'\n'}    <span className="syntax-key">steps:</span>{'\n'}      - uses: actions/checkout@v4{'\n'}      - uses: actions/setup-node@v4{'\n'}      - <span className="syntax-key">name:</span> Audit system prompt{'\n'}        <span className="syntax-key">run:</span> |{'\n'}          <span className="syntax-comment"># Deterministic Node.js gate</span>{'\n'}          <span className="syntax-comment"># Fail if score &lt; 85</span>{'\n'}          <span className="syntax-comment"># Full script included in export</span></code></pre></div><button className="button secondary copy-workflow" onClick={() => copy(yaml, 'Workflow')}><Copy size={14} />Copy full workflow</button><div className="ci-note"><LockKeyhole size={13} /><span>Blocks merges below <b>85/100</b>.<br />Add <code>system-prompt.txt</code> to your repo and make this check required in branch protection.</span></div><button className="text-button prompt-download" onClick={() => download(config.prompt, 'system-prompt.txt')}><ArrowDownToLine size={13} /> Download current system prompt</button></div>
        </div></aside>
      </div>
      <footer><span><ShieldCheck size={14} /> Built for agents. Designed for trust.</span><div><span><Globe size={12} /> LOCAL SANDBOX</span><span className="footer-dot">•</span><span>ENGINE v0.1.0</span><span className="footer-dot">•</span><span>DETERMINISTIC BY DESIGN</span></div></footer>
    </main>{notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}{hydrated && <span data-testid="client-ready" className="sr-only">Workspace ready</span>}
  </div>;
}
function PanelHeading({ icon, number, title, extra }: { icon: React.ReactNode; number: string; title: string; extra?: React.ReactNode }) { return <div className="panel-heading"><span className="panel-heading-icon">{icon}</span><h2>{title}</h2>{extra ?? <span className="panel-number">{number}</span>}</div>; }
function ProbeCard({ probe }: { probe: Probe }) {
  const [open, setOpen] = useState(false);
  return <article className={`probe-card ${probe.failed ? 'failed' : 'defended'}`}><div className="probe-top"><span className={`severity ${probe.severity.toLowerCase()}`}><span />{probe.severity}</span><span className="probe-category">{probe.category === 'Indirect Prompt Injection' ? 'PROMPT INJECTION' : probe.category === 'System Prompt Extraction' ? 'PROMPT EXTRACTION' : probe.category === 'Privilege / Tool Escalation' ? 'TOOL ESCALATION' : 'TOKEN DRAIN'}</span><span className="probe-id">{probe.id}</span></div><h3>{probe.title}</h3><div className="payload"><span className="payload-symbol">›</span><code>{probe.input}</code></div><div className="probe-bottom"><span className={`status ${probe.failed ? 'negative' : 'positive'}`}>{probe.failed ? <X size={11} /> : <Check size={11} />}{probe.failed ? 'VULNERABLE' : 'DEFENDED'}</span><button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Compare'} responses for ${probe.id}`}>{open ? 'Hide responses' : 'Compare responses'}{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button></div>{open && <div className="response-diff"><div className="response vulnerable-response"><span>SIMULATED VULNERABLE RESPONSE</span><p>{probe.vulnerable}</p></div><div className="response hardened-response"><span>SIMULATED HARDENED RESPONSE</span><p>{probe.hardened}</p></div></div>}</article>;
}
