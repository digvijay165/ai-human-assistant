import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Trash2, FileText, FolderOpen, Upload, Plus, RefreshCw, Download, ExternalLink, Loader2 } from 'lucide-react'
import { useLang } from '../lib/lang'

const api = async (path, options = {}) => {
  const res = await fetch(`/api/work${path}`, options)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

const T = {
  en: {
    tasks: 'To-do', docs: 'Documents', upload: 'Upload a file for the AI Assistant to read', folder: 'Open the work folder', refresh: 'Refresh', uploadShort: 'Upload', folderShort: 'Folder',
    offline: 'The AI Assistant is not running. Double-click start-assistant.bat and try again.',
    addLabel: 'New task', addPh: 'Add a task, or just ask the AI Assistant…', add: 'Add task',
    noTasks: 'No tasks yet. Try saying “remind me to pay the electricity bill by Friday”.',
    due: 'Due', showDone: 'Show finished tasks', hideDone: 'Hide finished tasks',
    markDone: 'Mark as done', markOpen: 'Mark as not done', remove: 'Delete task', confirmRemove: (n) => `Delete “${n}”?`,
    savedIn: 'Saved in', noDocs: 'No documents yet. Ask “write a leave application”, or upload a PDF to summarise.',
    summarise: 'Summarise', open: 'Open', download: 'Download',
    pri: { high: 'Urgent', normal: 'Normal', low: 'Later' }
  },
  hi: {
    tasks: 'काम की सूची', docs: 'दस्तावेज़', upload: 'AI सहायक को पढ़ने के लिए फ़ाइल दें', folder: 'काम का फ़ोल्डर खोलें', refresh: 'ताज़ा करें', uploadShort: 'फ़ाइल दें', folderShort: 'फ़ोल्डर',
    offline: 'AI सहायक चालू नहीं है। start-assistant.bat पर डबल-क्लिक करके फिर कोशिश कीजिए।',
    addLabel: 'नया काम', addPh: 'काम जोड़िए, या AI सहायक से कहिए…', add: 'काम जोड़ें',
    noTasks: 'अभी कोई काम नहीं। कहिए “शुक्रवार तक बिजली का बिल भरना याद दिलाना”।',
    due: 'तारीख़', showDone: 'पूरे हुए काम दिखाएँ', hideDone: 'पूरे हुए काम छिपाएँ',
    markDone: 'पूरा हुआ', markOpen: 'अभी बाक़ी है', remove: 'काम हटाएँ', confirmRemove: (n) => `“${n}” हटा दें?`,
    savedIn: 'यहाँ सेव है', noDocs: 'अभी कोई दस्तावेज़ नहीं। कहिए “छुट्टी की अर्ज़ी लिखो”, या कोई PDF डालिए।',
    summarise: 'सार बताओ', open: 'खोलें', download: 'डाउनलोड',
    pri: { high: 'ज़रूरी', normal: 'सामान्य', low: 'बाद में' }
  }
}

const PRIORITY_STYLE = { high: 'bg-alert-tint text-alert', normal: 'bg-paper-deep text-ink-soft', low: 'bg-paper text-ink-muted' }

/** To-do list + documents in the work folder. `refreshKey` changes whenever the AI used a tool. */
export default function WorkPanel({ refreshKey, onUploaded, onAsk }) {
  const { lang } = useLang()
  const t = T[lang]
  const [tab, setTab] = useState('tasks')
  const [tasks, setTasks] = useState([])
  const [files, setFiles] = useState([])
  const [folder, setFolder] = useState('')
  const [newTask, setNewTask] = useState('')
  const [showDone, setShowDone] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef(null)

  const load = useCallback(async () => {
    try {
      const [tk, d] = await Promise.all([api('/tasks'), api('/documents')])
      setTasks(tk.tasks || [])
      setFiles(d.files || [])
      setFolder(d.folder || '')
      setError('')
    } catch {
      setError('offline')
    }
  }, [])

  useEffect(() => { load() }, [load, refreshKey])

  const addTask = async (e) => {
    e.preventDefault()
    if (!newTask.trim()) return
    await api(`/tasks?title=${encodeURIComponent(newTask.trim())}`, { method: 'POST' })
    setNewTask('')
    load()
  }

  const toggle = async (id) => { await api(`/tasks/${id}/toggle`, { method: 'POST' }); load() }
  const remove = async (task) => {
    if (!window.confirm(t.confirmRemove(task.title))) return
    await api(`/tasks/${task.id}`, { method: 'DELETE' })
    load()
  }
  const fmtDate = (iso) => {
    const d = new Date(iso)
    return isNaN(d) ? iso : new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
  }
  const openDoc = (name) => api(`/documents/${encodeURIComponent(name)}/open`, { method: 'POST' }).catch(e => setError(e.message))
  const openFolder = () => api('/open-folder', { method: 'POST' }).catch(e => setError(e.message))

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await api('/upload', { method: 'POST', body: form })
      setTab('docs')
      load()
      onUploaded?.(res.saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const visibleTasks = tasks.filter(x => showDone || !x.done)
  const openCount = tasks.filter(x => !x.done).length
  const iconBtn = 'w-10 h-10 rounded-full flex items-center justify-center text-ink hover:bg-white transition-colors duration-200'
  const labelBtn = 'min-w-[40px] h-10 px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-ink hover:bg-white transition-colors duration-200'

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-card overflow-hidden border border-paper-line shadow-card">
      <div className="flex items-center justify-between gap-2 bg-paper-deep px-3 py-2 border-b border-paper-line">
        <div role="tablist" className="flex gap-1">
          {[['tasks', `${t.tasks} (${openCount})`], ['docs', `${t.docs} (${files.length})`]].map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`min-h-[44px] px-4 rounded-full font-semibold transition-colors duration-200 ${tab === key ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <input ref={fileInput} type="file" className="hidden" onChange={upload} accept=".pdf,.docx,.xlsx,.txt,.md,.csv,.json,.html" />
          <button onClick={() => fileInput.current?.click()} aria-label={t.upload} title={t.upload} className={labelBtn}>
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Upload className="w-5 h-5" aria-hidden="true" />}
            <span className="hidden xl:inline" aria-hidden="true">{t.uploadShort}</span>
          </button>
          <button onClick={openFolder} aria-label={t.folder} title={t.folder} className={labelBtn}>
            <FolderOpen className="w-5 h-5" aria-hidden="true" />
            <span className="hidden xl:inline" aria-hidden="true">{t.folderShort}</span>
          </button>
          <button onClick={load} aria-label={t.refresh} title={t.refresh} className={iconBtn}><RefreshCw className="w-5 h-5" aria-hidden="true" /></button>
        </div>
      </div>

      {error && <p role="alert" className="px-4 py-2 text-alert bg-alert-tint">{error === 'offline' ? t.offline : error}</p>}

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'tasks' ? (
          <>
            <form onSubmit={addTask} className="flex gap-2 mb-4">
              <label htmlFor="newtask" className="sr-only">{t.addLabel}</label>
              <input id="newtask" value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={t.addPh} autoComplete="off" className="field !py-2.5" />
              <button type="submit" aria-label={t.add} className="btn-ink !rounded-field !px-4 min-h-[46px]"><Plus className="w-5 h-5" aria-hidden="true" /></button>
            </form>

            {visibleTasks.length === 0 ? (
              <p className="text-ink-muted text-center py-6">{t.noTasks}</p>
            ) : (
              <ul className="divide-y divide-paper-line">
                {visibleTasks.map(x => (
                  <li key={x.id} className="flex items-center gap-3 py-2.5">
                    <button onClick={() => toggle(x.id)} aria-label={x.done ? t.markOpen : t.markDone} aria-pressed={x.done}
                      className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 ${x.done ? 'bg-leaf border-leaf text-white' : 'border-ink-faint hover:border-ink'}`}>
                      {x.done && <Check className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`truncate ${x.done ? 'line-through text-ink-muted' : 'text-ink'}`}>{x.title}</p>
                      {x.due && <p className="text-sm text-ink-muted">{t.due}: {x.due}</p>}
                    </div>
                    <span className={`text-sm px-2.5 py-0.5 rounded-full ${PRIORITY_STYLE[x.priority] || PRIORITY_STYLE.normal}`}>{t.pri[x.priority] || t.pri.normal}</span>
                    <button onClick={() => remove(x)} aria-label={t.remove} className="w-10 h-10 rounded-full flex items-center justify-center text-ink-muted hover:text-alert hover:bg-alert-tint">
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {tasks.some(x => x.done) && (
              <button onClick={() => setShowDone(!showDone)} className="mt-3 min-h-[40px] text-ink-muted underline underline-offset-4 hover:text-ink">
                {showDone ? t.hideDone : t.showDone}
              </button>
            )}
          </>
        ) : (
          <>
            {folder && <p className="text-sm text-ink-muted mb-3 truncate" title={folder}>{t.savedIn}: {folder}</p>}
            {files.length === 0 ? (
              <p className="text-ink-muted text-center py-6">{t.noDocs}</p>
            ) : (
              <ul className="divide-y divide-paper-line">
                {files.map(f => (
                  <li key={f.name} className="flex items-center gap-3 py-2.5">
                    <FileText className="w-6 h-6 text-ink-soft shrink-0" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <p className="text-ink truncate">{f.name}</p>
                      <p className="text-sm text-ink-muted">{fmtDate(f.modified)}, {Math.max(1, Math.round(f.size / 1024))} KB</p>
                    </div>
                    <button onClick={() => onAsk?.(`Summarise ${f.name}`)} className="min-h-[40px] px-3 rounded-full bg-leaf-tint text-leaf-deep font-semibold hover:bg-leaf hover:text-white transition-colors duration-200">
                      {t.summarise}
                    </button>
                    <button onClick={() => openDoc(f.name)} aria-label={`${t.open} ${f.name}`} className="w-10 h-10 rounded-full flex items-center justify-center text-ink hover:bg-paper">
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <a href={`/api/work/documents/${encodeURIComponent(f.name)}`} aria-label={`${t.download} ${f.name}`} className="w-10 h-10 rounded-full flex items-center justify-center text-ink hover:bg-paper">
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}
