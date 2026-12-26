import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/store';
import type { JournalSection } from '../portfolio/discoveries';
import { portfolio } from '../portfolio/content';
import { PortfolioContent } from './FieldJournal';
import { Icon } from './Icons';
import { PortfolioName } from './PortfolioName';

const sections: { id: JournalSection; label: string }[] = [
  { id: 'about', label: 'Introduction' }, { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' }, { id: 'contact', label: 'Contact' },
];

export function QuickPortfolio() {
  const open = useGame(s => s.quickOpen);
  const [section, setSection] = useState<JournalSection>('about');
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element?.showModal(); close.current?.focus();
    return () => {
      element?.close();
      requestAnimationFrame(() => {
        const game = useGame.getState();
        if (game.state === 'EXPLORING' && !game.journalSection && !game.quickOpen) document.querySelector('canvas')?.focus({ preventScroll: true });
        else if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
      });
    };
  }, [open]);
  useEffect(() => { content.current?.scrollTo(0, 0); }, [section]);
  if (!open) return null;
  return <dialog className="quick-portfolio" ref={dialog} aria-label="Quick portfolio" onCancel={e => { e.preventDefault(); useGame.getState().closeQuick(); }} onKeyDown={e => {
    if (e.code === 'Escape' || e.code === 'KeyQ') { e.preventDefault(); e.stopPropagation(); useGame.getState().closeQuick(); }
  }}>
    <header className="quick-heading"><div><p className="eyebrow">QUICK PORTFOLIO</p><h2><PortfolioName /></h2><p className="profession">{portfolio.title}</p></div><button ref={close} className="icon-button" aria-label="Close quick portfolio" onClick={() => useGame.getState().closeQuick()}><Icon name="close" /></button></header>
    <nav aria-label="Quick portfolio sections" className="quick-nav">{sections.map(item => <button key={item.id} aria-current={item.id === section ? 'page' : undefined} onClick={() => setSection(item.id)}>{item.label}</button>)}</nav>
    <div className="journal-content quick-content" ref={content}><PortfolioContent section={section} navigate={setSection} /></div>
    <footer className="quick-bottom"><span>Read at your own pace.</span><button onClick={() => useGame.getState().closeQuick()}><kbd>Q</kbd> Return to expedition</button></footer>
  </dialog>;
}
