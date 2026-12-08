import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

// Rendering each route catches missing component imports that a Vite build alone
// cannot detect. Effects and browser-only interactions still need browser tests.
test('all main pages render without throwing', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  const originalError = console.error
  console.error = (...args) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) {
      originalError(...args)
    }
  }

  try {
    for (const name of ['HomePage', 'AssistantPage', 'SetupPage']) {
      const { default: Page } = await vite.ssrLoadModule(`/src/pages/${name}.jsx`)
      const html = renderToString(React.createElement(MemoryRouter, null, React.createElement(Page)))
      assert.ok(html.length > 100, `${name} should render content`)
    }
  } finally {
    console.error = originalError
    await vite.close()
  }
})
