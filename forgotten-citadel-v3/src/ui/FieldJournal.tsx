import { useEffect, useId, useRef, useState } from 'react';
import { useGame } from '../game/store';
import { portfolio } from '../portfolio/content';
import { nearbyDiscovery, type JournalSection } from '../portfolio/discoveries';
import { chapters, chapterClues } from '../portfolio/expedition';
import { runtime } from '../game/runtime';
import { Icon } from './Icons';
import { missionBrief } from '../mission/brief';
import { ClockControls } from './ClockControls';
import { clockClue,nearClockStation } from '../mission/clock';

const sections: { id: JournalSection; label: string; icon: string }[] = [
  { id: 'about', label: 'My story', icon: 'book' },
  { id: 'skills', label: 'Skills', icon: 'chip' },
  { id: 'projects', label: 'Projects', icon: 'layers' },
  { id: 'contact', label: 'Contact', icon: 'mail' },
];

export function ContactLinks({ compact = false }: { compact?: boolean }) {
  return <div className={compact ? 'contact-links compact' : 'contact-links'}>
    <a className="primary action" href={`mailto:${portfolio.contact.email}`}><Icon name="mail" size={18} />Get in touch</a>
    <a className="action" href={portfolio.resume} download><Icon name="download" size={18} />Download resume</a>
    <div className="social-links"><a href={portfolio.contact.github} target="_blank" rel="noreferrer"><Icon name="github" size={19} />GitHub</a><a href={portfolio.contact.linkedin} target="_blank" rel="noreferrer"><Icon name="linkedin" size={19} />LinkedIn</a></div>
  </div>;
}

function About({ navigate }: { navigate: (section: JournalSection) => void }) {
  return <>
    <div className="journal-heading"><p className="eyebrow">ABOUT</p><h2>What I build.</h2></div>
    <p className="journal-lead">{portfolio.introduction}</p>
    <p>I designed and deployed a multi-agent retrieval-augmented generation platform on the Groq API, with sentence-transformer embeddings and ChromaDB vector search. My work covers prompt engineering, semantic retrieval and LLM-based output verification, served behind REST APIs with authentication and role-based access.</p>
    <div className="credentials">
      <h3>Education</h3>
      <ul>{portfolio.education.map(item => <li key={item.qualification}>
        <strong>{item.qualification}</strong><span>{item.institution}</span><span>{item.detail} · {item.period}</span>
      </li>)}</ul>
      <h3>Certificates</h3>
      <ul>{portfolio.certifications.map(item => <li key={item}><strong>{item}</strong></li>)}</ul>
    </div>
    <div className="story-note"><Icon name="compass" size={27} /><div><h3>A portfolio you can explore.</h3><p>Follow the harbor steps to my skills, look inside the clock tower for my projects, and find a place to connect at the summit.</p></div></div>
    <p className="journal-note">Each discovery adds a page to this journal. Follow the clues to uncover the rest of my work.</p>
    <button className="text-button" onClick={() => navigate('projects')}>Explore my projects</button>
  </>;
}

function Skills({ navigate }: { navigate: (section: JournalSection) => void }) {
  return <><div className="journal-heading"><p className="eyebrow">THE ROOFTOP WORKSHOP</p><h2>Skills</h2></div>
    <div className="skill-groups">{portfolio.skills.map(group => <section className="skill-group" key={group.title}><span className="skill-icon"><Icon name={group.icon} size={27} /></span><div><h3>{group.title}</h3><ul className="skill-tags">{group.items.map(item => <li key={item}>{item}</li>)}</ul></div></section>)}</div>
    <button className="text-button" onClick={() => navigate('projects')}>See them in my projects</button>
  </>;
}

function Projects() {
  const tabsId = useId();
  const selectedProject=useGame(s=>s.selectedProject);
  const [selected, setSelected] = useState(selectedProject);
  const [caseStudy, setCaseStudy] = useState(false);
  useEffect(()=>{setSelected(selectedProject);setCaseStudy(false);},[selectedProject]);
  const project = portfolio.projects[selected];
  const architecture = project.flow;
  return <>
    <div className="journal-heading"><p className="eyebrow">THE CLOCKMAKER’S DESK</p><h2>Projects</h2></div>
    <div className="project-tabs" role="tablist" aria-label="Projects">{portfolio.projects.map((p, i) => <button key={p.id} id={`${tabsId}-tab-${p.id}`} role="tab" aria-selected={selected === i} aria-controls={`${tabsId}-project-${p.id}`} onClick={() => { setSelected(i); setCaseStudy(false); }}>{p.name}</button>)}</div>
    <article className="project-detail" role="tabpanel" id={`${tabsId}-project-${project.id}`} aria-labelledby={`${tabsId}-tab-${project.id}`}>
      <div className="project-title"><Icon name={project.icon} size={32} /><h3>{project.name}</h3></div>
      <p className="project-description">{project.description}</p>
      <div className="architecture-flow" aria-label="Application architecture">{architecture.map(([icon, label]) => <div key={label}><Icon name={icon} size={25} /><span>{label}</span></div>)}</div>
      <p className="tech-line">{project.techLine}</p>
      <div className="project-actions">{project.live && <a className="action primary" href={project.live} target="_blank" rel="noreferrer">Open live demo</a>}{project.repository && <a className="action" href={project.repository} target="_blank" rel="noreferrer">View source</a>}<button aria-expanded={caseStudy} onClick={() => setCaseStudy(!caseStudy)}>{caseStudy ? 'Close case study' : 'Read case study'}</button></div>
      {caseStudy && <div className="case-study"><h4>The idea</h4><p>{project.idea}</p><h4>How it works</h4><p>{project.architecture}</p><h4>What to explore</h4><p>{project.explore}</p></div>}
    </article>
  </>;
}

function Contact() {
  return <><div className="journal-heading"><p className="eyebrow">CONTACT</p><h2>Get in touch.</h2></div>
    <p className="journal-lead">A final-year B.E. Computer Science (Cyber Security) student seeking a Generative AI engineer role, to build LLM applications, RAG pipelines and agentic systems.</p>
    <ContactLinks /><a className="email-address" href={`mailto:${portfolio.contact.email}`}>{portfolio.contact.email}</a>
  </>;
}

function LockedChapter({ section }: { section: JournalSection }) {
  const unlocked = useGame(s => s.unlocked);
  const [inscription, setInscription] = useState(false);
  const clue = chapterClues[section];
  const nearby = section==='projects'?nearClockStation(runtime.player.position):nearbyDiscovery(runtime.player.position)?.id === section;
  const skillsRead = useGame(s => s.mission.skillsRead);
  const cipher = section === 'projects' && nearby && skillsRead;
  const missing = chapters.find(chapter => !unlocked.includes(chapter));
  return <section className="locked-chapter" data-testid="locked-chapter">
    <span className="discovery-seal"><Icon name="lock" size={28} /></span>
    <p className="eyebrow">{cipher ? 'THE CLOCKMAKER’S CHALLENGE' : 'AN UNDISCOVERED PAGE'}</p>
    <h2>{clue.title}</h2><p>{clue.hint}</p>
    {cipher ? <>
      <p className="cipher-riddle">“{clockClue.lines.join(' ')}”</p>
      <ClockControls />
      <button className="text-button" onClick={() => setInscription(!inscription)} aria-expanded={inscription}>Read the nearby inscription</button>
      {inscription && <p className="inscription">{clockClue.hint}</p>}
    </> : <>
      {missing && missing !== section && <p className="journal-note">Your next discovery: {chapterClues[missing].title}.</p>}
      <button className="primary" onClick={() => { useGame.getState().closeJournal(); if (useGame.getState().state === 'MENU') useGame.getState().start(); }}>Continue the expedition</button>
    </>}
    <p className="journal-note">{unlocked.length} of 4 pages discovered. Unlocked pages stay in your journal.</p>
  </section>;
}

export function PortfolioContent({ section, navigate }: { section: JournalSection; navigate: (section: JournalSection) => void }) {
  return section === 'about' ? <About navigate={navigate} /> : section === 'skills' ? <Skills navigate={navigate} /> : section === 'projects' ? <Projects /> : <Contact />;
}

export function FieldJournal() {
  const section = useGame(s => s.journalSection);
  const unlocked = useGame(s => s.unlocked);
  const needsClock = useGame(s => s.mission.skillsRead && !s.clockSolved);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!section) return;
    dialog.current?.showModal();
    closeButton.current?.focus();
    const element = dialog.current;
    return () => {
      element?.close();
      // Native modal focus restoration happens after the store subscription;
      // refocus the canvas after the dialog has stopped making it inert.
      requestAnimationFrame(() => {
        const game = useGame.getState();
        if (game.state === 'EXPLORING' && !game.journalSection) document.querySelector('canvas')?.focus({ preventScroll: true });
      });
    };
  }, [Boolean(section)]);
  useEffect(() => { content.current?.scrollTo(0, 0); }, [section]);
  if (!section) return null;
  return <dialog ref={dialog} className="field-journal" data-section={section} aria-label="Field journal" onCancel={event => { event.preventDefault(); useGame.getState().closeJournal(); }} onKeyDown={event => { if (event.code === 'KeyJ') { event.preventDefault(); event.stopPropagation(); useGame.getState().closeJournal(); } }}>
    <header className="journal-top"><div><Icon name="book" size={22} /><span>FIELD JOURNAL</span></div><button className="icon-button" ref={closeButton} aria-label="Close field journal" onClick={() => useGame.getState().closeJournal()}><Icon name="close" /></button></header>
    <nav className="journal-nav" aria-label="Journal sections">{sections.map(s => <button key={s.id} data-unlocked={unlocked.includes(s.id)} aria-current={section === s.id ? 'page' : undefined} onClick={() => useGame.getState().openJournal(s.id)}><Icon name={unlocked.includes(s.id) ? s.icon : 'lock'} size={17} />{s.label}</button>)}</nav>
    <div className="journal-content" ref={content}>{!unlocked.includes(section) ? <LockedChapter key={section} section={section} /> : <>{section === 'projects' && needsClock && nearClockStation(runtime.player.position) && <LockedChapter section="projects" />}{section === 'about' && <blockquote className="engineer-note"><p className="eyebrow">A PAGE LEFT AT THE HARBOR</p>{missionBrief.journalNote}</blockquote>}<PortfolioContent section={section} navigate={next => useGame.getState().openJournal(next)} /></>}</div>
    <footer className="journal-bottom"><span>DINUVISHRUTH NV <span> / AI ENGINEER</span></span><button onClick={() => useGame.getState().closeJournal()}><kbd>Esc</kbd> Continue exploring</button></footer>
  </dialog>;
}
