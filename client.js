window.__ModuleLoader__.load({
  id: '@local/dsh-jump-latest-answer',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'jumpLatestAnswer'
    const TOP_SPACE = 24
    const QUESTION_KINDS = '[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]'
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

    function visibleChat(doc, sessionId) {
      if (doc === null || doc === undefined) return null
      const nodes = Array.from(doc.querySelectorAll('[data-conversation-content][data-conversation-region="chat"]'))
      const candidates = []
      for (const node of nodes) {
        if (sessionId !== undefined && sessionId !== null && node.getAttribute('data-conversation-session') !== String(sessionId)) continue
        if (node.closest('[hidden], [data-conversation-hidden], [data-side-chat-hidden]') !== null) continue
        const rect = node.getBoundingClientRect()
        const area = rect.width * rect.height
        if (area <= 0) continue
        candidates.push({ node, rect, area })
      }
      candidates.sort((a, b) => b.area - a.area)
      return candidates.find(candidate => {
        const scroller = candidate.node.querySelector('[data-conversation-scroll]') || candidate.node.querySelector('[data-chat-flow]')?.parentElement
        if (scroller === undefined || scroller === null) return false
        const frame = scroller.getBoundingClientRect()
        if (frame.width <= 0 || frame.height <= 0) return false
        return Array.from(candidate.node.querySelectorAll('[data-message-bubble]')).some(bubble => {
          if (bubble.getBoundingClientRect().width <= 0 || bubble.closest('[data-chat-flow-kind="turn-trigger"], [data-turn-process-hidden], [data-submission-echo], [data-conversation-hidden], [data-side-chat-hidden]') !== null) return false
          const row = bubble.closest(QUESTION_KINDS)
          return row !== null && candidate.node.contains(row) && row.getBoundingClientRect().width > 0
        })
      })?.node || null
    }

    function visibleQuestions(sessionId, doc = globalThis.document) {
      const chat = visibleChat(doc, sessionId)
      if (chat === null) return []
      const rows = chat.querySelectorAll(QUESTION_KINDS)
      const questions = []
      for (const row of rows) {
        if (row.closest('[data-turn-process-hidden], [data-turn-trigger], [data-chat-flow-kind="turn-trigger"]') !== null) continue
        if (row.getBoundingClientRect().width <= 0) continue
        const scroller = row.closest('[data-conversation-scroll]') || row.closest('[data-chat-flow]')?.parentElement
        if (scroller === null || scroller === undefined) continue
        for (const bubble of row.querySelectorAll('[data-message-bubble]')) {
          if (bubble.closest(QUESTION_KINDS) !== row) continue
          const rect = bubble.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) questions.push({ row, bubble, rect, scroller })
        }
      }
      return questions
    }

    function questionOffset(question) {
      const scroller = question.scroller
      return question.bubble.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop
    }

    function questionInView(question) {
      const rect = question.bubble.getBoundingClientRect()
      const frame = question.scroller.getBoundingClientRect()
      const top = frame.top + question.scroller.clientTop
      const bottom = frame.bottom - question.scroller.clientTop
      return rect.bottom > top && rect.top < bottom
    }

    function scrollPositionFor(question) {
      const scroller = question.scroller
      const top = scroller.scrollTop + questionOffset(question) - TOP_SPACE
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      return Math.min(max, Math.max(0, top))
    }

    function questionToJump(sessionId, doc = globalThis.document) {
      const questions = visibleQuestions(sessionId, doc).map(question => ({ ...question, offset: questionOffset(question) }))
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

    function jumpToQuestion(sessionId, doc = globalThis.document) {
      const { question } = questionToJump(sessionId, doc)
      if (question === null) return false
      question.scroller.scrollTop = scrollPositionFor(question)
      return true
    }

    function questionToJumpDown(sessionId, doc = globalThis.document) {
      const questions = visibleQuestions(sessionId, doc).map(question => ({ ...question, offset: questionOffset(question) }))
      if (questions.length === 0) return { question: null, direction: null }
      const scroller = questions[0].scroller
      const current = scroller.scrollTop
      const next = questions.find(question => question.offset > TOP_SPACE + 0.75)
      if (next !== undefined && scrollPositionFor(next) > current + 0.75) return { question: next, direction: 'down' }
      const bottom = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      if (bottom > current + 0.75) return { question: null, direction: 'down', scroller, bottom }
      return { question: null, direction: null }
    }

    function jumpToNextQuestion(sessionId, doc = globalThis.document) {
      const target = questionToJumpDown(sessionId, doc)
      if (target.direction === null) return false
      if (target.question !== null) {
        target.question.scroller.scrollTop = scrollPositionFor(target.question)
      } else {
        target.scroller.scrollTop = target.bottom
      }
      return true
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
          onClick: () => { jumpToQuestion(sessionId, document) },
        }, icon('M8 13V5M4.5 8.5 8 5l3.5 3.5M3 2.5h10')),
        h('button', {
          type: 'button',
          className: 'dsh-jla-button',
          'data-dsh-jump-next-question': '',
          'aria-label': downLabel,
          title: downLabel,
          onClick: () => { jumpToNextQuestion(sessionId, document) },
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
