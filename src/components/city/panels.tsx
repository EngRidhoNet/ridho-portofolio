import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  awardItems,
  featuredGithubRepos,
  projectCaseStudies,
  storeReleases,
  writingPosts,
  type CareerEntry,
} from '../../data/portfolioData';
import { certifications, education } from '../../data/experience';
import { skillCategories } from '../../data/skills';
import { StoreBadges } from '../bento/StoreBadges';
import { CLASSES, FLOORS } from './career';
import { HOUSES, STOPS } from './layout';
import type { Focus } from './routes';

export const EMAIL = 'ridho.aulia7324@gmail.com';

interface PanelProps {
  go: (hash: string) => void;
}

/* ── Building blocks ─────────────────────────────────────────────────────── */

const Title: React.FC<{ children: React.ReactNode; note?: React.ReactNode }> = ({ children, note }) => (
  <header>
    <h2 className="text-balance text-[clamp(1.7rem,3vw,2.35rem)] font-semibold leading-[1.05] tracking-[-0.02em]">{children}</h2>
    {note && <p className="mt-2 text-sm leading-relaxed text-[#5b6473]">{note}</p>}
  </header>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-7">
    <h3 className="text-base font-semibold">{title}</h3>
    <div className="mt-2 text-[0.92rem] leading-relaxed text-[#444d5c]">{children}</div>
  </section>
);

const Tags: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="flex flex-wrap gap-1.5">
    {items.map((item) => (
      <li key={item} className="rounded-full bg-[#eef1f5] px-2.5 py-1 text-xs font-medium text-[#39424f]">
        {item}
      </li>
    ))}
  </ul>
);

const Bullets: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5 marker:text-[#1768e5]">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const Out: React.FC<{ href: string; children: React.ReactNode; strong?: boolean }> = ({ href, children, strong }) => (
  <a
    href={href}
    {...(href.startsWith('http') || href.endsWith('.pdf') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-[0.8rem] font-semibold transition active:scale-95 ${
      strong ? 'bg-[#1768e5] text-white hover:bg-[#1d2330]' : 'bg-[#eef1f5] text-[#1d2330] hover:bg-[#1d2330] hover:text-white'
    }`}
  >
    {children}
    <ArrowUpRight className="size-3.5" aria-hidden="true" />
  </a>
);

/** One of several things in the same place: picking one moves the scene too. */
const Choice: React.FC<{ on: boolean; onClick: () => void; color: string; title: string; note: string }> = ({ on, onClick, color, title, note }) => (
  <button
    type="button"
    aria-current={on || undefined}
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${on ? 'bg-[#1d2330] text-white' : 'hover:bg-[#eef1f5]'}`}
  >
    <span aria-hidden="true" className="size-8 shrink-0 rounded-xl" style={{ backgroundColor: color }} />
    <span className="min-w-0">
      <span className="block truncate text-sm font-semibold">{title}</span>
      <span className={`block truncate text-xs ${on ? 'text-white/70' : 'text-[#5b6473]'}`}>{note}</span>
    </span>
  </button>
);

const PrevNext: React.FC<{ onPrev: () => void; onNext: () => void; prev: string; next: string }> = ({ onPrev, onNext, prev, next }) => (
  <nav aria-label="Neighbours" className="mt-8 grid grid-cols-2 gap-2 border-t border-black/10 pt-4">
    <button type="button" onClick={onPrev} className="rounded-2xl bg-[#eef1f5] px-4 py-3 text-left transition hover:bg-[#dfe5ec]">
      <span className="block text-xs text-[#5b6473]">Previous</span>
      <span className="block truncate text-sm font-semibold">{prev}</span>
    </button>
    <button type="button" onClick={onNext} className="rounded-2xl bg-[#eef1f5] px-4 py-3 text-right transition hover:bg-[#dfe5ec]">
      <span className="block text-xs text-[#5b6473]">Next</span>
      <span className="block truncate text-sm font-semibold">{next}</span>
    </button>
  </nav>
);

/* ── What each place holds ───────────────────────────────────────────────── */

const caseStudy = (slug: string) => projectCaseStudies.find((p) => p.slug === slug)!;

const ProjectPanel: React.FC<PanelProps & { slug: string }> = ({ slug, go }) => {
  const project = caseStudy(slug);
  const app = storeReleases.find((r) => r.caseSlug === slug);
  const i = HOUSES.findIndex((h) => h.slug === slug);
  const near = (step: number) => caseStudy(HOUSES[(Math.max(i, 0) + step + HOUSES.length) % HOUSES.length].slug);
  return (
    <>
      <Title note={`${project.category}. ${project.role}, ${project.period}.`}>
        <span className="flex items-center gap-3">
          {app && <img src={app.icon} alt="" className="size-12 rounded-[14px] border border-black/10" />}
          {project.title}
        </span>
      </Title>
      {project.awardBadge && (
        <p className="mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: project.surface }}>
          {project.awardBadge}
        </p>
      )}
      <p className="mt-4 text-[1.02rem] leading-relaxed">{project.summary}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {app && <StoreBadges appStoreUrl={app.appStoreUrl} playStoreUrl={app.playStoreUrl} inReview={app.status === 'review'} />}
        {project.linkUrl && project.linkUrl !== app?.appStoreUrl && <Out href={project.linkUrl}>{project.linkLabel}</Out>}
        {project.githubUrl && project.githubUrl !== project.linkUrl && <Out href={project.githubUrl}>GitHub</Out>}
      </div>
      {app && (
        <ul className="mt-6 grid grid-cols-3 gap-2" aria-label={`${app.name} screenshots`}>
          {app.shots.map((shot, n) => (
            <li key={shot}>
              <img src={shot} alt={`${app.name}, screen ${n + 1}`} loading="lazy" className="w-full rounded-2xl border border-black/10" />
            </li>
          ))}
        </ul>
      )}
      <Section title="The problem">{project.problem}</Section>
      <Section title="What I did">{project.contribution}</Section>
      <Section title="How it works">
        <ol className="space-y-3">
          {project.flow.map((step, n) => (
            <li key={step.label} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold text-[#1d2330]" style={{ backgroundColor: project.surface }}>
                {n + 1}
              </span>
              <span>
                <strong className="font-semibold text-[#1d2330]">{step.label}.</strong> {step.detail}
              </span>
            </li>
          ))}
        </ol>
      </Section>
      {project.challenges.length > 0 && <Section title="What made it hard"><Bullets items={project.challenges} /></Section>}
      {project.decisions.length > 0 && <Section title="What I decided"><Bullets items={project.decisions} /></Section>}
      <Section title="Under the hood">
        {project.architecture && <p className="mb-3">{project.architecture}</p>}
        <ul className="space-y-1.5">
          {project.features.map((f) => (
            <li key={f.title}>
              <strong className="font-semibold text-[#1d2330]">{f.title}.</strong> {f.detail}
            </li>
          ))}
        </ul>
        <div className="mt-4"><Tags items={project.stack} /></div>
      </Section>
      <Section title="Where it stands">{project.outcome}</Section>
      <PrevNext
        prev={near(-1).title}
        next={i < 0 ? caseStudy(HOUSES[0].slug).title : near(1).title}
        onPrev={() => go(`#project/${near(-1).slug}`)}
        onNext={() => go(`#project/${i < 0 ? HOUSES[0].slug : near(1).slug}`)}
      />
    </>
  );
};

const WritingPanel: React.FC<PanelProps & { id?: string }> = ({ id, go }) => {
  const post = writingPosts.find((p) => p.id === id);
  if (!post) {
    return (
      <>
        <Title note="Six notes from building these things. Pull one off the shelf.">The library</Title>
        <ul className="mt-5 space-y-1">
          {writingPosts.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => go(`#writing/${p.id}`)} className="w-full rounded-2xl p-3 text-left transition hover:bg-[#eef1f5]">
                <span className="block font-semibold leading-snug">{p.title}</span>
                <span className="mt-1 block text-sm text-[#5b6473]">{p.date}, {p.readTime}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }
  const i = writingPosts.indexOf(post);
  const near = (step: number) => writingPosts[(i + step + writingPosts.length) % writingPosts.length];
  return (
    <article>
      <Title note={`${post.date}, ${post.readTime}`}>{post.title}</Title>
      <p className="mt-5 text-[1.05rem] font-medium leading-relaxed">{post.excerpt}</p>
      <div className="mt-4 space-y-4 text-[0.96rem] leading-[1.75] text-[#39424f]">
        {post.content.map((p) => <p key={p}>{p}</p>)}
      </div>
      <div className="mt-6"><Tags items={post.tags} /></div>
      <button type="button" onClick={() => go('#writing')} className="mt-6 text-sm font-semibold text-[#1768e5] hover:underline">
        All six notes
      </button>
      <PrevNext prev={near(-1).title} next={near(1).title} onPrev={() => go(`#writing/${near(-1).id}`)} onNext={() => go(`#writing/${near(1).id}`)} />
    </article>
  );
};

/** Some award links used to point at pages; send them to the matching building. */
const awardLink = (id: string, url: string) =>
  url === '#work' ? (id.startsWith('aura') ? '#project/aura-plus' : '#project/angkutkita') : url;

const AwardsPanel: React.FC<PanelProps & { id?: string }> = ({ id, go }) => {
  const award = awardItems.find((a) => a.id === id) ?? awardItems[0];
  return (
    <>
      <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
        {awardItems.map((a) => (
          <Choice key={a.id} on={a === award} onClick={() => go(`#awards/${a.id}`)} color={a.surface} title={a.project.split(' — ')[0]} note={a.date} />
        ))}
      </div>
      <div className="mt-6 border-t border-black/10 pt-6">
        <Title note={`${award.placement}. ${award.organizer}, ${award.date}.`}>{award.title}</Title>
        <p className="mt-4 text-[1.02rem] leading-relaxed">{award.summary}</p>
        <Section title="Highlights"><Bullets items={award.highlights} /></Section>
        <Section title={award.teamName}>
          <ul className="space-y-1">
            {award.team.map((m) => (
              <li key={m.name}><strong className="font-semibold text-[#1d2330]">{m.name}</strong>{m.role && `, ${m.role}`}</li>
            ))}
          </ul>
        </Section>
        <div className="mt-6 flex flex-wrap gap-2">
          {award.links.map((l) => <Out key={l.url + l.label} href={awardLink(award.id, l.url)}>{l.label}</Out>)}
        </div>
      </div>
    </>
  );
};

const Job: React.FC<{ job: CareerEntry }> = ({ job }) => (
  <>
    <Title note={`${job.organization}, ${job.location}. ${job.period}, ${job.employmentType.toLowerCase()}.`}>{job.role}</Title>
    <div className="mt-4 text-[0.98rem] leading-relaxed text-[#39424f]"><Bullets items={job.highlights} /></div>
  </>
);

const ExperiencePanel: React.FC<PanelProps & { id?: string }> = ({ id, go }) => {
  const job = FLOORS.find((f) => f.id === id) ?? FLOORS[0];
  return (
    <>
      <Job job={job} />
      <section className="mt-8 border-t border-black/10 pt-5">
        <h3 className="text-base font-semibold">Pick a floor</h3>
        <p className="mt-1 text-sm text-[#5b6473]">The oldest job is on the ground floor.</p>
        <div className="mt-3 space-y-0.5">
          {[...FLOORS].reverse().map((f) => (
            <Choice key={f.id} on={f === job} onClick={() => go(`#experience/${f.id}`)} color={f.surface} title={f.organization} note={`Floor ${FLOORS.indexOf(f) + 1}, ${f.period}`} />
          ))}
        </div>
      </section>
    </>
  );
};

const TeachingPanel: React.FC<PanelProps & { id?: string; onWipe: () => void }> = ({ id, go, onWipe }) => {
  const job = CLASSES.find((c) => c.id === id) ?? CLASSES[0];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#24513f] p-4 text-white">
        <p className="text-sm font-medium">The blackboard works. Drag across it and the class will answer.</p>
        <button type="button" onClick={onWipe} className="rounded-full bg-white/15 px-4 py-2 text-xs font-semibold transition hover:bg-white hover:text-[#24513f]">
          Wipe the board
        </button>
      </div>
      <Job job={job} />
      <section className="mt-8 border-t border-black/10 pt-5">
        <h3 className="text-base font-semibold">The rooms I’ve taught and led</h3>
        <div className="mt-3 space-y-0.5">
          {CLASSES.map((c) => (
            <Choice key={c.id} on={c === job} onClick={() => go(`#teaching/${c.id}`)} color={c.surface} title={c.organization} note={`${c.role}, ${c.period}`} />
          ))}
        </div>
      </section>
    </>
  );
};

const AboutPanel: React.FC<PanelProps> = ({ go }) => (
  <>
    <Title note={`${education.degree}, ${education.university}. GPA ${education.gpa}.`}>What I’m about</Title>
    <div className="mt-5 flex items-start gap-4">
      <img src="/assets/profile.jpeg" alt="Ridho Aulia Rahman" className="size-28 shrink-0 rounded-3xl object-cover" />
      <p className="text-[1.02rem] leading-relaxed">
        I’m a Full Stack AI Engineer and product builder. I take products from idea to release: design, backend, AI features, deployment, and launch on the App Store and Google Play.
      </p>
    </div>
    <Section title="What I do now">
      I build internal healthcare apps for Hospital Penawar in Malaysia, and AI agents, RAG pipelines and WhatsApp automation for international clients, all remotely. My own six apps are on the App Store.
    </Section>
    <Section title="Where I’m from">
      Malang, East Java. Big enough for a lively engineering and AI research community, calm enough to think deeply and build with focus.
    </Section>
    <Section title="How I think">
      The best systems feel invisible. I care about clean boundaries, clear database schemas, and knowing when AI is the right tool and when a plain deterministic system wins.
    </Section>
    <Section title="What I’m looking for">
      Products that solve real operational or human problems, with people who care about engineering craft and shipping.
    </Section>
    <Section title="At university"><Bullets items={education.achievements} /></Section>
    <Section title="Tools I ship with">
      <dl className="space-y-3">
        {skillCategories.map((c) => (
          <div key={c.category}>
            <dt className="mb-1.5 text-sm font-medium text-[#1d2330]">{c.category}</dt>
            <dd><Tags items={c.skills} /></dd>
          </div>
        ))}
      </dl>
    </Section>
    <Section title={`${certifications.length} certifications`}>
      <ul className="space-y-1.5">
        {certifications.map((c) => (
          <li key={c.credentialId}><strong className="font-semibold text-[#1d2330]">{c.name}</strong>, {c.issuer}</li>
        ))}
      </ul>
    </Section>
    <div className="mt-7 flex flex-wrap gap-2">
      <Out href="/ridho-cv.pdf" strong>Open my CV</Out>
      <button type="button" onClick={() => go('#contact')} className="rounded-full bg-[#eef1f5] px-4 py-2 text-[0.8rem] font-semibold transition hover:bg-[#1d2330] hover:text-white">
        Get in touch
      </button>
    </div>
  </>
);

const ReposPanel: React.FC = () => (
  <>
    <Title note="Every window in the old town stands for a repository, 90 and counting. These nine are worth opening first.">Open source, stacked and labelled</Title>
    <ul className="mt-5 space-y-2.5">
      {featuredGithubRepos.map((r) => (
        <li key={r.name} className="rounded-3xl p-4" style={{ backgroundColor: r.surface }}>
          <h3 className="font-semibold">{r.name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#333c49]">{r.tagline}</p>
          <p className="mt-2 text-xs text-[#4b5462]">{r.language}</p>
          <div className="mt-3 flex flex-wrap gap-2 [&_a]:bg-white/80">
            <Out href={r.url}>GitHub</Out>
            {r.liveUrl && <Out href={r.liveUrl}>npm</Out>}
          </div>
        </li>
      ))}
    </ul>
    <div className="mt-6"><Out href="https://github.com/EngRidhoNet" strong>All repositories</Out></div>
  </>
);

const ContactPanel: React.FC<PanelProps> = ({ go }) => (
  <>
    <Title>The whole town is lit. Thank you for riding along.</Title>
    <p className="mt-4 text-[1.02rem] leading-relaxed">
      If you have an interesting problem and good people around it, I’d like to hear about it. Email is the fastest way to reach me.
    </p>
    <a href={`mailto:${EMAIL}`} className="mt-6 block break-all rounded-3xl bg-[#1768e5] p-5 text-lg font-semibold text-white transition hover:bg-[#1d2330] sm:text-xl">
      {EMAIL}
    </a>
    <div className="mt-3 flex flex-wrap gap-2">
      <Out href="/ridho-cv.pdf">Open my CV</Out>
      <Out href="https://linkedin.com/in/ridho-aulia-rahman">LinkedIn</Out>
      <Out href="https://github.com/EngRidhoNet">GitHub</Out>
    </div>
    <button type="button" onClick={() => go('#home')} className="mt-8 text-sm font-semibold text-[#1768e5] hover:underline">
      Ride again from the first stop
    </button>
  </>
);

/** The town's directory: every place and everything inside it, one tap away. */
export const Directory: React.FC<PanelProps> = ({ go }) => {
  const inside: Record<string, { label: string; hash: string }[]> = {
    home: [],
    campus: [
      { label: 'About me', hash: '#about' },
      { label: 'The library, six notes', hash: '#writing' },
      { label: 'Marbot, the mosque platform', hash: '#project/marbot-app' },
    ],
    office: FLOORS.map((f) => ({ label: f.organization, hash: `#experience/${f.id}` })),
    arena: awardItems.map((a) => ({ label: a.title.replace(/\.$/, ''), hash: `#awards/${a.id}` })),
    class: CLASSES.map((c) => ({ label: c.organization, hash: `#teaching/${c.id}` })),
    street: HOUSES.map((h) => ({ label: caseStudy(h.slug).title, hash: `#project/${h.slug}` })),
    harbour: [
      { label: 'Contact and CV', hash: '#contact' },
      { label: 'Open source', hash: '#repos' },
    ],
  };
  return (
    <>
      <Title note="Drag the town to turn it. Pick a place to fly there.">Map</Title>
      <ol className="mt-5 space-y-5">
        {STOPS.map((stop) => (
          <li key={stop.id}>
            <button
              type="button"
              onClick={() => go(stop.id === 'home' ? '#home' : `#stop/${stop.id}`)}
              className="flex items-center gap-2.5 text-left font-semibold hover:text-[#1768e5]"
            >
              <span aria-hidden="true" className="size-4 rounded-full border-2 border-[#1d2330]" style={{ backgroundColor: stop.ground }} />
              {stop.name}
              <span className="text-sm font-normal text-[#5b6473]">{stop.id === 'home' ? '' : stop.year}</span>
            </button>
            {inside[stop.id].length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5 pl-[26px]">
                {inside[stop.id].map((item) => (
                  <li key={item.hash}>
                    <button
                      type="button"
                      onClick={() => go(item.hash)}
                      className="rounded-full bg-[#eef1f5] px-3 py-1.5 text-left text-xs font-medium transition hover:bg-[#1d2330] hover:text-white"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
};

export const FocusPanel: React.FC<PanelProps & { focus: Focus; onWipe: () => void }> = ({ focus, go, onWipe }) => {
  switch (focus.kind) {
    case 'project':
      return <ProjectPanel slug={focus.id} go={go} />;
    case 'writing':
      return <WritingPanel id={focus.id} go={go} />;
    case 'awards':
      return <AwardsPanel id={focus.id} go={go} />;
    case 'experience':
      return <ExperiencePanel id={focus.id} go={go} />;
    case 'teaching':
      return <TeachingPanel id={focus.id} go={go} onWipe={onWipe} />;
    case 'about':
      return <AboutPanel go={go} />;
    case 'repos':
      return <ReposPanel />;
    case 'contact':
      return <ContactPanel go={go} />;
  }
};
