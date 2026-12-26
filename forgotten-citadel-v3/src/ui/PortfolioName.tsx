import { portfolio } from '../portfolio/content';

export function PortfolioName() {
  const split = portfolio.name.lastIndexOf(' ');
  if (split < 0) return <>{portfolio.name}</>;
  return <>{portfolio.name.slice(0, split)} <span className="initials">{portfolio.name.slice(split + 1)}</span></>;
}
