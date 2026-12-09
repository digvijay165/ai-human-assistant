import React from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Mic } from 'lucide-react'
import { useLang, LangSwitch } from '../lib/lang'

export default function Navbar() {
  const { pick } = useLang()
  const onCall = useLocation().pathname === '/assistant'

  const link = ({ isActive }) =>
    `min-h-[44px] inline-flex items-center px-3 rounded-full font-semibold transition-colors duration-200 ${
      isActive ? 'text-ink bg-paper-deep' : 'text-ink-muted hover:text-ink'}`

  return (
    <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-paper-line">
      <nav className="page h-16 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 mr-auto rounded-lg" aria-label="AI Assistant home">
          <img src="/favicon.svg" alt="" width="36" height="36" className="w-9 h-9" />
          <span translate="no" className="font-display font-bold text-xl sm:text-2xl text-ink leading-none pt-1 whitespace-nowrap">AI Assistant</span>
        </Link>

        <div className="hidden sm:flex items-center gap-1">
          <NavLink to="/" end className={link}>{pick({ en: 'Home', hi: 'होम' })}</NavLink>
          <NavLink to="/help" className={link}>{pick({ en: 'Help', hi: 'मदद' })}</NavLink>
        </div>

        <LangSwitch />

        {!onCall && (
          <Link to="/assistant" className="btn-call !px-4 !py-2 !text-base hidden md:inline-flex">
            <Mic className="w-4 h-4" aria-hidden="true" />
            {pick({ en: 'Start talking', hi: 'बात शुरू करें' })}
          </Link>
        )}
      </nav>

      {/* Mobile: simple second row so Help is never hidden */}
      <div className="sm:hidden flex justify-center gap-2 pb-2">
        <NavLink to="/" end className={link}>{pick({ en: 'Home', hi: 'होम' })}</NavLink>
        <NavLink to="/help" className={link}>{pick({ en: 'Help', hi: 'मदद' })}</NavLink>
        {!onCall && <NavLink to="/assistant" className={link}>{pick({ en: 'Talk', hi: 'बात करें' })}</NavLink>}
      </div>
    </header>
  )
}
