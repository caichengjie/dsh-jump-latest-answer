window.__ModuleLoader__.load({
  id: '@local/dsh-jump-latest-answer',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'jumpLatestAnswer'
    const TOP_SPACE = 24
    const QUESTION_KINDS = '[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]'
    const CLIPPING_OVERFLOW = new Set(['auto', 'scroll', 'hidden', 'clip', 'overlay'])
    const STYLE = `
.dsh-jla-button {
  box-sizing: border-box;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  color: var(--dsw-alias-label-secondary, #77717f);
  background: transparent;
  cursor: pointer;
  appearance: none;
  transition: background-color 120ms ease, color 120ms ease;
}
@media (hover: hover) {
  .dsh-jla-button:hover {
    color: var(--dsw-alias-label-primary, #37313d);
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 115, 154, 0.1));
  }
}
.dsh-jla-button:active {
  background: var(--dsw-alias-interactive-bg-active, rgba(127, 115, 154, 0.16));
}
.dsh-jla-button:focus-visible {
  outline: 2px solid var(--dsw-alias-label-secondary, #77717f);
  outline-offset: -2px;
}
.dsh-jla-button > svg {
  display: block;
  flex: none;
  pointer-events: none;
}
`

    function intersect(first, second) {
      const left = Math.max(first.left, second.left)
      const top = Math.max(first.top, second.top)
      const right = Math.min(first.right, second.right)
      const bottom = Math.min(first.bottom, second.bottom)
      return right > left && bottom > top ? { left, top, right, bottom } : null
    }

    function viewportRect(element) {
      const rect = element.getBoundingClientRect()
      const left = rect.left + element.clientLeft
      const top = rect.top + element.clientTop
      return { left, top, right: left + element.clientWidth, bottom: top + element.clientHeight }
    }

    function isDisplayed(element) {
      const view = element.ownerDocument?.defaultView
      if (view === undefined || view === null) return false
      for (let node = element; node !== null && node.nodeType === 1; node = node.parentElement) {
        if (node.hasAttribute('hidden')) return false
        const style = view.getComputedStyle(node)
        if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.contentVisibility === 'hidden' || style.opacity === '0') return false
      }
      return true
    }

    // Collapsed groups can leave sized bubbles inside zero-height or scrolled-away process bodies.
    function measureBubble(bubble, scroller) {
      if (typeof bubble.getBoundingClientRect !== 'function' || !isDisplayed(bubble)) return null
      const rect = bubble.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return null
      const view = bubble.ownerDocument?.defaultView
      if (view === undefined || view === null) return null
      let inner = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
      for (let node = bubble.parentElement; node !== null && node !== scroller; node = node.parentElement) {
        const style = view.getComputedStyle(node)
        if (!CLIPPING_OVERFLOW.has(style.overflowY) && !CLIPPING_OVERFLOW.has(style.overflowX)) continue
        const clip = viewportRect(node)
        if (!CLIPPING_OVERFLOW.has(style.overflowY)) {
          clip.top = -Infinity
          clip.bottom = Infinity
        }
        if (!CLIPPING_OVERFLOW.has(style.overflowX)) {
          clip.left = -Infinity
          clip.right = Infinity
        }
        inner = intersect(inner, clip)
        if (inner === null) return null
      }
      return { rect, visible: intersect(inner, viewportRect(scroller)) }
    }

    function chatCandidates(doc, sessionId) {
      if (doc === null || doc === undefined || typeof doc.querySelectorAll !== 'function') return []
      const view = doc.defaultView
      const candidates = []
      for (const node of doc.querySelectorAll('[data-conversation-content][data-conversation-region="chat"]')) {
        if (sessionId !== undefined && sessionId !== null && node.getAttribute('data-conversation-session') !== String(sessionId)) continue
        if (node.closest('[hidden], [data-conversation-hidden], [data-side-chat-hidden]') !== null) continue
        if (view !== null && view !== undefined && view.getComputedStyle(node).display === 'none') continue
        const rect = node.getBoundingClientRect()
        const area = rect.width * rect.height
        if (area <= 0) continue
        const scroller = node.querySelector('[data-conversation-scroll]') || node.querySelector('[data-chat-flow]')?.parentElement
        if (scroller === undefined || scroller === null) continue
        const frame = scroller.getBoundingClientRect()
        if (frame.width <= 0 || frame.height <= 0) continue
        candidates.push({ node, area })
      }
      return candidates.sort((a, b) => b.area - a.area)
    }

    function visibleChat(sessionId, doc = globalThis.document, origin) {
      if (doc === null || doc === undefined) return null
      const candidates = chatCandidates(doc, sessionId)
      if (origin !== undefined && origin !== null && typeof origin.parentElement !== 'undefined') {
        for (let ancestor = origin.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
          const owned = candidates.filter(candidate => ancestor.contains(candidate.node))
          if (owned.length > 0) return owned[0].node
        }
      }
      return candidates.find(candidate => Array.from(candidate.node.querySelectorAll(QUESTION_KINDS)).some(row => row.closest(QUESTION_KINDS) === row && !row.closest('[data-turn-process-hidden], [data-turn-trigger], [data-chat-flow-kind="turn-trigger"], [data-chat-motion="collapse"]') && Array.from(row.querySelectorAll('[data-message-bubble]')).some(bubble => bubble.closest(QUESTION_KINDS) === row && bubble.getBoundingClientRect().width > 0 && bubble.getBoundingClientRect().height > 0)))?.node || null
    }

    function visibleQuestions(sessionId, doc = globalThis.document, origin) {
      const chat = visibleChat(sessionId, doc, origin)
      if (chat === null) return []
      const scroller = chat.querySelector('[data-conversation-scroll]') || chat.querySelector('[data-chat-flow]')?.parentElement
      if (scroller === undefined || scroller === null) return []
      const questions = []
      const seenRows = new Set()
      for (const row of chat.querySelectorAll(QUESTION_KINDS)) {
        if (row.closest(QUESTION_KINDS) !== row || seenRows.has(row)) continue
        if (row.closest('[data-turn-process-hidden], [data-turn-trigger], [data-chat-flow-kind="turn-trigger"], [data-chat-motion="collapse"]') !== null) continue
        seenRows.add(row)
        for (const bubble of row.querySelectorAll('[data-message-bubble]')) {
          if (bubble.closest(QUESTION_KINDS) !== row) continue
          if (bubble.closest('[data-submission-echo]') !== null) continue
          const measured = measureBubble(bubble, scroller)
          if (measured === null) continue
          questions.push({ row, bubble, rect: measured.rect, visible: measured.visible, scroller })
          break
        }
      }
      return questions
    }

    function questionOffset(question) {
      const scroller = question.scroller
      return question.rect.top - scroller.getBoundingClientRect().top - scroller.clientTop
    }

    function questionInView(question) {
      return question.visible !== null
    }

    function scrollPositionFor(question) {
      const scroller = question.scroller
      const top = scroller.scrollTop + questionOffset(question) - TOP_SPACE
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      return Math.min(max, Math.max(0, top))
    }

    // DSH only pauses tail-follow after sampling the scroll and its end. Without that sample a streaming resize pulls the transcript back to the bottom.
    // The host reads its own tail-follow flag synchronously on resize. Wait for native scroll events when nothing would overwrite the position; otherwise settle the host after writing.
    function performScroll(scroller, top) {
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const target = Math.min(max, Math.max(0, top))
      if (Math.abs(target - scroller.scrollTop) <= 0.01) return false
      const view = scroller.ownerDocument?.defaultView
      const hostOwnsScrollEnd = typeof scroller.onscrollend === 'function'
      scroller.scrollTop = target
      if (view !== null && view !== undefined && !hostOwnsScrollEnd) {
        scroller.dispatchEvent(new view.Event('scroll'))
        scroller.dispatchEvent(new view.Event('scrollend'))
      }
      return true
    }

    function questionToJump(sessionId, doc = globalThis.document, origin) {
      const questions = visibleQuestions(sessionId, doc, origin).map(question => ({ ...question, offset: questionOffset(question) }))
      if (questions.length === 0) return { question: null, direction: null }
      const visible = questions.filter(question => questionInView(question))
      const pool = visible.length > 0 ? visible : questions
      const nearest = pool.reduce((best, question) => {
        const distance = Math.abs(question.offset - TOP_SPACE)
        return best === null || distance < best.distance ? { question, distance } : best
      }, null).question
      const target = scrollPositionFor(nearest)
      const current = nearest.scroller.scrollTop
      if (Math.abs(target - current) <= 0.75) {
        const index = questions.indexOf(nearest)
        if (index === 0) return { question: null, direction: null }
        return { question: questions[index - 1], direction: 'up' }
      }
      return { question: nearest, direction: target < current ? 'up' : 'down' }
    }

    function jumpToQuestion(sessionId, doc = globalThis.document, origin) {
      const { question } = questionToJump(sessionId, doc, origin)
      if (question === null) return false
      return performScroll(question.scroller, scrollPositionFor(question))
    }

    function questionToJumpDown(sessionId, doc = globalThis.document, origin) {
      const questions = visibleQuestions(sessionId, doc, origin).map(question => ({ ...question, offset: questionOffset(question) }))
      if (questions.length === 0) return { question: null, direction: null }
      const scroller = questions[0].scroller
      const current = scroller.scrollTop
      const next = questions.find(question => question.offset > TOP_SPACE + 0.75)
      if (next !== undefined && scrollPositionFor(next) > current + 0.75) return { question: next, direction: 'down' }
      const bottom = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      if (bottom > current + 0.75) return { question: null, direction: 'down', scroller, bottom }
      return { question: null, direction: null }
    }

    function jumpToNextQuestion(sessionId, doc = globalThis.document, origin) {
      const target = questionToJumpDown(sessionId, doc, origin)
      if (target.direction === null) return false
      if (target.question !== null) return performScroll(target.question.scroller, scrollPositionFor(target.question))
      return performScroll(target.scroller, target.bottom)
    }

    const messages = {
      zh: {
        jump: '跳到最近的提问；如果已经在提问处，再往上找上一条',
        jumpDown: '跳到下一条提问；如果已经是最后一条，跳到会话底部',
      },
      en: {
        jump: 'Jump to the nearest question; if already at a question, go up to the previous one',
        jumpDown: 'Jump to the next question; from the last question, jump to the bottom of the conversation',
      },
    }

    function JumpLatestAnswer({ sessionId, t }) {
      const upLabel = t === undefined ? messages.zh.jump : t('jump')
      const downLabel = t === undefined ? messages.zh.jumpDown : t('jumpDown')
      const icon = path => h('svg', {
        width: 16,
        height: 16,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.35,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d: path }))
      return h(React.Fragment, null,
        h('style', null, STYLE),
        h('button', {
          type: 'button',
          className: 'dsh-jla-button',
          'data-dsh-jump-latest-answer': '',
          'aria-label': upLabel,
          title: upLabel,
          onClick: event => { jumpToQuestion(sessionId, document, event?.currentTarget) },
        }, icon('M8 13V5M4.5 8.5 8 5l3.5 3.5M3 2.5h10')),
        h('button', {
          type: 'button',
          className: 'dsh-jla-button',
          'data-dsh-jump-next-question': '',
          'aria-label': downLabel,
          title: downLabel,
          onClick: event => { jumpToNextQuestion(sessionId, document, event?.currentTarget) },
        }, icon('M8 3v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10')),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, messages), 'jumpLatestAnswer: labels')
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'jump-latest-answer',
          order: -20,
          locale: NS,
        }, JumpLatestAnswer))
      },
      JumpLatestAnswer,
      jumpToLatestQuestion: jumpToQuestion,
      nextQuestion: questionToJump,
      jumpToNextQuestion,
      nextQuestionDown: questionToJumpDown,
    }
  },
})
