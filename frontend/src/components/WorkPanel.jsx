import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckSquare, Square, Trash2, FileText, FolderOpen, Upload,
  Plus, RefreshCw, Download, ExternalLink, Loader2
} from 'lucide-react'

const api = async (path, options = {}) => {
  const res = await fetch(`/api/work${path}`, options)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

const PRIORITY_STYLE = {
  high: 'bg-red-500/20 text-red-300',
  normal: 'bg-blue-500/20 text-blue-300',
  low: 'bg-gray-500/20 text-gray-300'
}

/**
 * Live workspace for the work assistant: to-do list + documents in the work folder.
 * `refreshKey` changes whenever the AI used a tool, so the panel reloads.
 */
export default function WorkPanel({ refreshKey, onUploaded, onAsk }) {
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
      const [t, d] = await Promise.all([api('/tasks'), api('/documents')])
      setTasks(t.tasks || [])
      setFiles(d.files || [])
      setFolder(d.folder || '')
      setError('')
    } catch (e) {
      setError('Backend not reachable. Is the server running?')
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
  const remove = async (id) => { await api(`/tasks/${id}`, { method: 'DELETE' }); load() }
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

  const visibleTasks = tasks.filter(t => showDone || !t.done)
  const openCount = tasks.filter(t => !t.done).length

  return (
    <div className="w-full h-full flex flex-col bg-gray-800 rounded-lg overflow-hidden">
      {/* Tabs */}
      <div className="flex items-center justify-between bg-black/40 px-3 py-2">
        <div className="flex space-x-1">
          {[['tasks', `To-do (${openCount})`], ['docs', `Documents (${files.length})`]].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${tab === key ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center space-x-1">
          <input ref={fileInput} type="file" className="hidden" onChange={upload}
            accept=".pdf,.docx,.xlsx,.txt,.md,.csv,.json,.html" />
          <button onClick={() => fileInput.current?.click()} title="Upload a file for the AI to read"
            className="p-2 hover:bg-white/10 rounded-lg text-gray-300">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          </button>
          <button onClick={openFolder} title="Open work folder" className="p-2 hover:bg-white/10 rounded-lg text-gray-300">
            <FolderOpen className="w-4 h-4" />
          </button>
          <button onClick={load} title="Refresh" className="p-2 hover:bg-white/10 rounded-lg text-gray-300">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && <div className="px-4 py-2 text-sm text-red-300 bg-red-500/10">{error}</div>}

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'tasks' ? (
          <>
            <form onSubmit={addTask} className="flex space-x-2 mb-4">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a task… (or just ask the assistant)"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
              <button type="submit" className="px-3 bg-blue-600 hover:bg-blue-500 rounded-lg text-white">
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {visibleTasks.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">
                No tasks yet. Try saying “Add a task to send the report by Friday”.
              </p>
            ) : (
              <ul className="space-y-2">
                {visibleTasks.map(t => (
                  <li key={t.id} className="flex items-center group bg-white/5 rounded-lg px-3 py-2">
                    <button onClick={() => toggle(t.id)} className="mr-3 text-gray-300 hover:text-white">
                      {t.done ? <CheckSquare className="w-5 h-5 text-green-400" /> : <Square className="w-5 h-5" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${t.done ? 'line-through text-gray-500' : 'text-white'}`}>{t.title}</p>
                      {t.due && <p className="text-xs text-gray-400">Due: {t.due}</p>}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded ${PRIORITY_STYLE[t.priority] || PRIORITY_STYLE.normal}`}>{t.priority}</span>
                    <button onClick={() => remove(t.id)} className="ml-2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {tasks.some(t => t.done) && (
              <button onClick={() => setShowDone(!showDone)} className="mt-3 text-xs text-gray-400 hover:text-white">
                {showDone ? 'Hide completed' : 'Show completed'}
              </button>
            )}
          </>
        ) : (
          <>
            {folder && <p className="text-xs text-gray-500 mb-3 truncate" title={folder}>Folder: {folder}</p>}
            {files.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">
                No documents yet. Ask “Write a leave application” or upload a PDF to summarise.
              </p>
            ) : (
              <ul className="space-y-2">
                {files.map(f => (
                  <li key={f.name} className="flex items-center bg-white/5 rounded-lg px-3 py-2">
                    <FileText className="w-5 h-5 text-blue-300 mr-3 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{f.name}</p>
                      <p className="text-xs text-gray-400">{f.modified.replace('T', ' ')} · {Math.max(1, Math.round(f.size / 1024))} KB</p>
                    </div>
                    <button onClick={() => onAsk?.(`Summarise ${f.name}`)} title="Summarise"
                      className="text-xs px-2 py-1 mr-1 rounded bg-purple-500/20 text-purple-200 hover:bg-purple-500/30">
                      Summarise
                    </button>
                    <button onClick={() => openDoc(f.name)} title="Open" className="p-1.5 hover:bg-white/10 rounded text-gray-300">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <a href={`/api/work/documents/${encodeURIComponent(f.name)}`} title="Download"
                      className="p-1.5 hover:bg-white/10 rounded text-gray-300">
                      <Download className="w-4 h-4" />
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
