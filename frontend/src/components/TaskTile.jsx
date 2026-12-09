import React from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/lang'
import { TONE } from '../lib/tasks'

/** A big picture-button for one everyday job. Opens the call with that request (or runs onPick on the call page). */
export default function TaskTile({ task, onPick, compact = false }) {
  const { pick, lang } = useLang()
  const Icon = task.icon
  const cls = `group flex items-center gap-4 w-full text-left bg-white rounded-card border border-paper-line shadow-card
    hover:border-ink/30 hover:-translate-y-0.5 transition duration-200 ${compact ? 'p-3 sm:p-4' : 'p-5 sm:p-6'}`
  const body = (
    <>
      <span className={`shrink-0 rounded-2xl flex items-center justify-center ${TONE[task.tone]} ${compact ? 'w-12 h-12' : 'w-14 h-14'}`}>
        <Icon className={compact ? 'w-6 h-6' : 'w-7 h-7'} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className={`block font-display font-semibold text-ink leading-tight ${compact ? 'text-lg' : 'text-xl'}`}>{pick(task.title)}</span>
        <span className="block text-sm text-ink-muted mt-0.5 truncate">{pick(task.hint)}</span>
      </span>
    </>
  )
  if (onPick) return <button type="button" onClick={() => onPick(task.say[lang])} className={cls}>{body}</button>
  return <Link to={`/assistant?say=${encodeURIComponent(task.say[lang])}`} className={cls}>{body}</Link>
}
