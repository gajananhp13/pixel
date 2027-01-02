"use client";

import { useEffect, useRef, useState } from "react";
import { Code2, Globe, SquareTerminal, Wrench, GitBranch } from "lucide-react";
import { ACHIEVEMENTS, EMAIL, EXPERIENCE, LINKS, PROFILE, PROJECTS, RESUME, SKILLS } from "@/portfolio/content";
import { ensureGithub, getGithub, GH_USER, streaks, subscribeGithub, timeAgo } from "@/portfolio/github";
import { SkillsSection } from "./Engineering";

type Tab = "terminal" | "browser" | "editor" | "github" | "skills";
const TABS: { id: Tab; label: string; icon: typeof Code2 }[] = [
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
  { id: "browser", label: "Browser", icon: Globe },
  { id: "editor", label: "Editor", icon: Code2 },
  { id: "github", label: "GitHub", icon: GitBranch },
  { id: "skills", label: "Skills", icon: Wrench },
];

function useGithub() {
  const [g, setG] = useState(getGithub());
  useEffect(() => {
    void ensureGithub();
    return subscribeGithub(() => setG({ ...getGithub() }));
  }, []);
  return g;
}

/** The workstation computer: a real terminal, browser, editor and live GitHub feed. */
export function ComputerSection({ focus }: { focus?: string }) {
  const [tab, setTab] = useState<Tab>((TABS.find((t) => t.id === focus)?.id as Tab) ?? "terminal");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`g-btn ${tab === t.id ? "g-btn-gold" : "g-btn-stone"} px-3 py-1.5 text-sm`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "terminal" && <TerminalTab />}
      {tab === "browser" && <BrowserTab />}
      {tab === "editor" && <EditorTab />}
      {tab === "github" && <GithubTab />}
      {tab === "skills" && <SkillsSection />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function TerminalTab() {
  const g = useGithub();
  const [lines, setLines] = useState<string[]>(["Gajanan OS 1.0 · type `help`"]);
  const [input, setInput] = useState("");
  const hist = useRef<string[]>([]);
  const hi = useRef(-1);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [lines]);

  const run = (raw: string): string[] => {
    const [cmd, ...rest] = raw.trim().split(/\s+/);
    const arg = rest.join(" ");
    switch (cmd.toLowerCase()) {
      case "":
        return [];
      case "help":
        return ["whoami  skills  projects  experience  achievements  github  contact  resume  neofetch  ls  cat <file>  clear", "(there may be a few hidden commands…)"];
      case "whoami":
        return [`${PROFILE.name} · ${PROFILE.role} @ ${PROFILE.company}`, PROFILE.location, PROFILE.intro];
      case "skills":
        return SKILLS.map((s) => `${s.title.padEnd(18)} ${s.skills.map((k) => k.name).join(", ")}`);
      case "projects":
        return PROJECTS.map((p) => `${p.number}  ${p.name.padEnd(12)} [${p.statusLabel}]  ${p.tagline}`);
      case "experience":
        return EXPERIENCE.map((e) => `${e.company} · ${e.role}`);
      case "achievements":
        return ACHIEVEMENTS.map((a) => `★ ${a.title} — ${a.event}`);
      case "github":
        if (!g.commits.length) return [g.status === "loading" ? "fetching from api.github.com…" : "no recent public commits found"];
        return g.commits.slice(0, 6).map((c) => `${c.sha}  ${c.repo}@${c.branch}  ${c.message}  (${timeAgo(c.at)})`);
      case "contact":
        return [EMAIL, ...LINKS.filter((l) => l.kind !== "email").map((l) => `${l.label}: ${l.href}`)];
      case "resume":
        window.open(RESUME.url, "_blank", "noopener");
        return ["opening resume.pdf…"];
      case "ls":
        return ["README.md  skills.txt  projects/  resume.pdf  .secrets"];
      case "cat":
        if (arg === "README.md") return [`# ${PROFILE.name}`, PROFILE.intro];
        if (arg === "skills.txt") return SKILLS.flatMap((s) => s.skills.map((k) => `- ${k.name}`));
        if (arg === ".secrets") return ["nice try. The secret is: ship early, ship often."];
        return [`cat: ${arg || "(missing)"}: no such file`];
      case "neofetch":
        return ["  ▄▄▄▄▄   gajanan@portfolio", " █ ▀▀▀ █  OS: Gajanan OS (React 19 + Canvas)", " █ ▄▄▄ █  Host: Pune, India", `  ▀▀▀▀▀   Shell: portfolio-sh · ${PROJECTS.length} projects · ${ACHIEVEMENTS.length} achievements`];
      case "sudo":
        return arg.includes("coffee") ? ["☕ brewing… done. Chai is better though."] : ["gajanan is not in the sudoers file. This incident will be reported."];
      case "rm":
        return ["rm: refusing to delete the portfolio. Nice try."];
      case "coffee":
        return ["☕ 418: I'm a teapot."];
      case "hello":
      case "hi":
        return ["Hello! Try `projects` or `github`."];
      default:
        return [`${cmd}: command not found. Try \`help\``];
    }
  };

  const submit = () => {
    const cmd = input;
    hist.current.unshift(cmd);
    hi.current = -1;
    if (cmd.trim() === "clear") setLines([]);
    else setLines((l) => [...l, `$ ${cmd}`, ...run(cmd)]);
    setInput("");
  };

  return (
    <div className="h-[55vh] overflow-auto rounded border-2 border-[#2a2350] bg-[#020a06] p-3 font-mono text-xs text-green-400" onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}>
      {lines.map((l, i) => (
        <div key={i} className="whitespace-pre-wrap break-words">
          {l}
        </div>
      ))}
      <div className="flex items-center gap-2">
        <span>$</span>
        <input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") submit();
            else if (e.key === "ArrowUp") {
              hi.current = Math.min(hist.current.length - 1, hi.current + 1);
              setInput(hist.current[hi.current] ?? "");
              e.preventDefault();
            } else if (e.key === "ArrowDown") {
              hi.current = Math.max(-1, hi.current - 1);
              setInput(hist.current[hi.current] ?? "");
              e.preventDefault();
            }
          }}
          className="flex-1 bg-transparent text-green-300 outline-none"
          spellCheck={false}
          aria-label="terminal input"
        />
      </div>
      <div ref={end} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function BrowserTab() {
  const sites = [
    ...PROJECTS.flatMap((p) => p.links.filter((l) => l.kind === "live").map((l) => ({ label: p.name, href: l.href }))),
    ...LINKS.filter((l) => l.kind === "portfolio").map((l) => ({ label: "Portfolio", href: l.href })),
  ];
  const [url, setUrl] = useState(sites[0]?.href ?? "https://gpatange.vercel.app");
  const [draft, setDraft] = useState(url);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {sites.map((s) => (
          <button key={s.href} className="g-btn g-btn-stone px-2 py-1 text-xs" onClick={() => { setUrl(s.href); setDraft(s.href); setLoaded(false); }}>
            {s.label}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const u = /^https?:\/\//.test(draft) ? draft : `https://${draft}`;
          setUrl(u);
          setLoaded(false);
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className="min-w-0 flex-1 rounded border-2 border-[#2a2350] bg-ink-900 px-2 py-1 text-xs" aria-label="address bar" />
        <button className="g-btn g-btn-gold px-3 py-1 text-xs">Go</button>
        <a href={url} target="_blank" rel="noopener noreferrer" className="g-btn g-btn-stone px-3 py-1 text-xs">Open tab</a>
      </form>
      <div className="relative h-[52vh] overflow-hidden rounded border-2 border-[#2a2350] bg-white">
        <iframe key={url} src={url} title="browser" className="h-full w-full" onLoad={() => setLoaded(true)} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />
        {!loaded && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-white/70 text-xs text-slate-500">Loading… (if it stays blank, the site blocks embedding: use Open tab)</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function EditorTab() {
  const g = useGithub();
  const [repo, setRepo] = useState<string>("");
  const [files, setFiles] = useState<{ name: string; path: string; type: string; download_url: string | null }[]>([]);
  const [open, setOpen] = useState<{ name: string; text: string } | null>(null);
  const [err, setErr] = useState("");
  const repos = g.repos.map((r) => r.name);
  useEffect(() => {
    if (!repo && repos[0]) setRepo(repos[0]);
  }, [repo, repos]);
  useEffect(() => {
    if (!repo) return;
    setFiles([]);
    setOpen(null);
    setErr("");
    fetch(`https://api.github.com/repos/${GH_USER}/${repo}/contents`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`GitHub ${r.status}`))))
      .then((list) => setFiles(list))
      .catch((e: Error) => setErr(e.message));
  }, [repo]);
  const view = async (f: { name: string; download_url: string | null }) => {
    if (!f.download_url) return;
    const text = await fetch(f.download_url).then((r) => r.text());
    setOpen({ name: f.name, text: text.slice(0, 12000) });
  };
  return (
    <div className="grid h-[55vh] grid-cols-[170px_1fr] overflow-hidden rounded border-2 border-[#2a2350] bg-[#0d1117] text-xs text-slate-200">
      <div className="overflow-auto border-r border-slate-700 p-2">
        <select value={repo} onChange={(e) => setRepo(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className="mb-2 w-full rounded bg-slate-800 p-1" aria-label="repository">
          {repos.length ? repos.map((r) => <option key={r}>{r}</option>) : <option>loading…</option>}
        </select>
        {err && <div className="text-amber-400">{err}</div>}
        {files.map((f) => (
          <button key={f.path} onClick={() => void view(f)} disabled={f.type !== "file"} className="block w-full truncate rounded px-1 py-0.5 text-left hover:bg-slate-800 disabled:opacity-50">
            {f.type === "dir" ? "📁" : "📄"} {f.name}
          </button>
        ))}
      </div>
      <pre className="overflow-auto p-3 font-mono leading-relaxed">
        {open ? (
          <>
            <div className="mb-2 text-sky-400">{repo}/{open.name}</div>
            {open.text}
          </>
        ) : (
          <span className="text-slate-500">Pick a file: this loads the real source from github.com/{GH_USER}/{repo || "…"}</span>
        )}
      </pre>
    </div>
  );
}

// ---------------------------------------------------------------------------

function GithubTab() {
  const g = useGithub();
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-2 text-xs text-ink-500">
        <span className={`h-2 w-2 rounded-full ${g.status === "ready" ? "bg-green-500" : g.status === "error" ? "bg-amber-500" : "bg-sky-400"}`} />
        {g.status === "ready" ? `Live from api.github.com · updated ${timeAgo(g.fetchedAt)}` : g.status === "error" ? `Could not reach GitHub (${g.error}); showing cached data` : "Fetching…"}
      </div>
      {g.calendar.length > 0 && (
        <div className="g-well p-3">
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-ink-600">
            <span><b>{g.calendarTotal}</b> contributions in the last year</span>
            <span>Current streak <b>{streaks(g.calendar).current}d</b> · longest <b>{streaks(g.calendar).longest}d</b></span>
          </div>
          <div className="overflow-x-auto">
            <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateRows: "repeat(7, 10px)" }}>
              {Array.from({ length: new Date(g.calendar[0].date + "T12:00:00").getDay() }, (_, i) => <span key={`p${i}`} className="h-[10px] w-[10px]" />)}
              {g.calendar.map((d) => (
                <span key={d.date} title={`${d.count} on ${d.date}`} className="h-[10px] w-[10px] rounded-[2px]" style={{ background: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"][d.level] ?? "#ebedf0" }} />
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="g-well divide-y divide-ink-200">
        {g.commits.slice(0, 12).map((c) => (
          <div key={c.sha + c.at} className="flex items-baseline gap-2 px-3 py-1.5">
            <code className="text-xs text-sky-700">{c.sha}</code>
            <span className="min-w-0 flex-1 truncate">{c.message}</span>
            <span className="shrink-0 text-xs text-ink-500">{c.repo}@{c.branch} · {timeAgo(c.at)}</span>
          </div>
        ))}
        {!g.commits.length && <div className="px-3 py-4 text-ink-500">No recent public commits found.</div>}
      </div>
    </div>
  );
}
