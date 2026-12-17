import { copyTextToClipboard } from './modules/clipboard'
import { hideOverlay, renderOverlay, showToast } from './modules/overlay'
import { getElementAtMouse, getRect, getHTMLSnippet, getLocatorData } from './modules/dom'
import { updateConfig, getConfig } from './modules/config'
import {
  normalizeKey,
  getDefaultHotkey,
  isComboPressed,
  pressedKeys,
  lastKeyDownTimestamps,
} from './modules/hotkeys'
import type { Options } from './types'

export * from './types'

// Bundlers replace `process.env.NODE_ENV` textually; declared here so no Node types are needed.
declare const process: { env?: { NODE_ENV?: string } } | undefined

let activeCleanup: (() => void) | null = null

/**
 * True only in a development build. Vite sets `import.meta.env.DEV`; other bundlers fall back to NODE_ENV.
 * Vue sets `__vueParentComponent` and `__file` in development only, so outside it the tool is half-blind anyway.
 */
const isDevelopment = (): boolean => {
  const viteDev = (import.meta as { env?: { DEV?: boolean } }).env?.DEV
  if (typeof viteDev === 'boolean') return viteDev
  return typeof process !== 'undefined' && process?.env?.NODE_ENV !== 'production'
}

export const init = (options: Options = {}) => {
  if (options.enabled === false) return () => {}
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  if (!isDevelopment() && !options.allowProduction) {
    console.warn('vue-grab: not started, this is not a development build.')
    return () => {}
  }
  
  // Add global CSS to prevent focus outlines on page
  if (!document.head.querySelector('style[data-vue-grab-global]')) {
    const style = document.createElement('style')
    style.setAttribute('data-vue-grab-global', 'true')
    style.textContent = `
      body:focus, body:focus-visible, html:focus, html:focus-visible {
        outline: none !important;
      }
      :focus-visible {
        outline: none !important;
      }
    `
    document.head.appendChild(style)
  }
  
  const resolved: Options = {
    ...options,
    hotkey: options.hotkey ?? getDefaultHotkey(),
    enabled: options.enabled ?? true,
    keyHoldDuration: options.keyHoldDuration ?? 500,
  }

  // Apply runtime UI/behavior configuration
  updateConfig({
    highlight: {
      color: options.highlightColor,
      labelTextColor: options.labelTextColor,
    },
    filter: {
      ignoreSelectors: options.filter?.ignoreSelectors,
      ignoreTags: options.filter?.ignoreTags,
      skipCommonComponents: options.filter?.skipCommonComponents,
    },
    showTagHint: options.showTagHint ?? true,
    includeLocatorTag: options.includeLocatorTag ?? true,
  })

  // If already initialized, clean up previous listeners to avoid duplicates
  try {
    activeCleanup?.()
  } catch {}

  let mouseX = -1000
  let mouseY = -1000
  let hovered: Element | null = null
  let rafPending = false
  let rafId = 0
  let lastRenderKey = ''
  let lastMouseMoveTime = 0
  const MOUSE_MOVE_THROTTLE_MS = 50 // 50ms throttle for mouse move
  let isCurrentlyActive = false

  const updateActiveState = () => {
    const wasActive = isCurrentlyActive
    isCurrentlyActive = isComboPressed(resolved.hotkey!, resolved.keyHoldDuration!)
    
    if (wasActive && !isCurrentlyActive) hideOverlay()
  }

  const onMouseMove = (e: MouseEvent) => {
    const now = performance.now()
    if (now - lastMouseMoveTime < MOUSE_MOVE_THROTTLE_MS) {
      return // Skip if called too soon
    }
    lastMouseMoveTime = now
    
    mouseX = e.clientX
    mouseY = e.clientY
    
    // Update active state
    updateActiveState()
    
    // Only process if active (hotkey is pressed)
    if (!isCurrentlyActive) {
      return
    }
    
    if (!rafPending) {
      rafPending = true
       rafId = requestAnimationFrame(() => {
        rafPending = false
        const el = getElementAtMouse(mouseX, mouseY)
        hovered = el
        
        if (el && isCurrentlyActive) {
          const rect = getRect(el)
          const key = `${rect.x}|${rect.y}|${rect.width}|${rect.height}|${el.tagName}`
          if (key !== lastRenderKey) {
            lastRenderKey = key
            const locator = getLocatorData(el)
            const names = (locator.vue ?? []).map((c: any) => c?.name || 'Anonymous')
            const chain = names.length ? names.join(' > ') : ''
            
            renderOverlay(
              rect,
              el.tagName.toLowerCase(),
              { x: mouseX, y: mouseY },
              chain,
              undefined // No session ID for hover highlighting
            )
          }
        } else if (!isCurrentlyActive) {
          lastRenderKey = ''
          hideOverlay() // Hide hover overlay when hotkey is released
        }
      })
    }
  }

  const onClick = async (e: MouseEvent) => {
    if (!hovered) return
    
    if (!isComboPressed(resolved.hotkey!, resolved.keyHoldDuration!)) return
    e.stopPropagation()
    e.preventDefault()
    try {
      const htmlSnippet = getHTMLSnippet(hovered)
      const locator = getLocatorData(hovered)
      const locatorJSON = JSON.stringify(locator, null, 2)
      const cfg = getConfig()
      const locatorBlock = `\n\n<vue_grab_locator>\n${locatorJSON}\n</vue_grab_locator>`
      const refBlock = `\n\n<referenced_element>\n${htmlSnippet}\n</referenced_element>`
      const combined = `${cfg.includeLocatorTag ? locatorBlock : ''}${refBlock}`
      await copyTextToClipboard(combined)
      hideOverlay()
      const tag = hovered.tagName.toLowerCase()
      showToast(tag)
      resolved.adapter?.open?.(locatorJSON)
    } catch {}
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const k = normalizeKey(e.key)
    pressedKeys.add(k as any)
    lastKeyDownTimestamps.set(k, Date.now())
    
    updateActiveState()

    if (hovered && isCurrentlyActive) {
      const locator = getLocatorData(hovered)
      const names = (locator.vue ?? []).map((c: any) => c?.name || 'Anonymous')
      const chain = names.length ? names.join(' > ') : ''
      
      renderOverlay(
        getRect(hovered),
        hovered.tagName.toLowerCase(),
        { x: mouseX, y: mouseY },
        chain,
        undefined // No session ID for hover highlighting
      )
    }
  }

  const onKeyUp = (e: KeyboardEvent) => {
    pressedKeys.delete(normalizeKey(e.key) as any)
    updateActiveState()
    if (!isCurrentlyActive) hideOverlay() // Hide hover overlay when no hotkey is pressed
  }

  window.addEventListener('mousemove', onMouseMove)
  document.addEventListener('click', onClick)
  document.addEventListener('keydown', onKeyDown)
  document.addEventListener('keyup', onKeyUp)

  // Clean up pressed keys on blur to prevent stuck keys
  const onBlur = () => {
    pressedKeys.clear()
    updateActiveState()
    hideOverlay()
  }
  window.addEventListener('blur', onBlur)

  const cleanup = () => {
    window.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKeyDown)
    document.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    if (rafId) cancelAnimationFrame(rafId)
    hideOverlay()
  }
  activeCleanup = cleanup
  return cleanup
}
