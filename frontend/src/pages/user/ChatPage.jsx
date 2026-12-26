import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Artwork from '../../components/art/Artwork.jsx'
import Button from '../../components/common/Button.jsx'
import Icon from '../../components/common/Icon.jsx'
import RichText from '../../components/common/RichText.jsx'
import ConfirmDialog from '../../components/feedback/ConfirmDialog.jsx'
import Modal from '../../components/feedback/Modal.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { Alert, ErrorState } from '../../components/feedback/States.jsx'
import { TextField } from '../../components/forms/Fields.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import {
  clearChatMessages,
  closeConversation,
  createConversation,
  deleteConversation,
  fetchConversations,
  openConversation,
  regenerateReply,
  renameConversation,
  sendChatMessage,
} from '../../redux/user/chatSlice.js'
import { formatDate } from '../../utils/format.js'

const MAX_LENGTH = 10000

// Ways to begin. Choosing one only fills the box, so the student can change it.
const STARTERS = [
  'How do I choose a faculty?',
  'What can I study if I like computers?',
  'How can I prepare for university?',
]

function ConversationList({ activeId, onNew, className }) {
  const dispatch = useDispatch()
  const { conversations, listStatus, listError, busy } = useSelector((state) => state.chat)

  return (
    <div className={`flex flex-col rounded-2xl border border-line bg-card ${className}`}>
      <div className="border-b border-line p-3">
        <Button icon="plus" className="w-full" disabled={busy} onClick={onNew}>
          New chat
        </Button>
      </div>
      <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto p-2">
        {listStatus === 'loading' && <LoadingBlock />}
        {listStatus === 'failed' && (
          <div className="p-2 text-sm">
            <p className="text-danger">{listError?.message}</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => dispatch(fetchConversations())}>
              Try again
            </Button>
          </div>
        )}
        {listStatus === 'succeeded' && conversations.length === 0 && (
          <p className="p-2 text-sm text-muted">No conversations yet.</p>
        )}
        <ul className="space-y-1">
          {conversations.map((item) => (
            <li key={item._id}>
              <Link
                to={`/chat/${item._id}`}
                aria-current={item._id === activeId ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2 text-sm ${item._id === activeId ? 'bg-primary text-on-primary' : 'hover:bg-raised'}`}
              >
                <span className="block truncate font-medium">{item.title}</span>
                <span className="block text-xs opacity-75">{formatDate(item.lastMessageAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

function RenameDialog({ id, title, onClose }) {
  const dispatch = useDispatch()
  const [value, setValue] = useState(title)

  async function submit(event) {
    event.preventDefault()
    const next = value.trim()
    if (!next) return
    try {
      await dispatch(renameConversation({ id, title: next })).unwrap()
      onClose()
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
  }

  return (
    <Modal title="Rename conversation" size="sm" onClose={onClose}>
      <form onSubmit={submit}>
        <TextField label="Name" required maxLength={100} value={value} onChange={(event) => setValue(event.target.value)} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!value.trim()}>Rename</Button>
        </div>
      </form>
    </Modal>
  )
}

function Avatar() {
  return (
    <span aria-hidden="true" className="chip flex size-8 shrink-0 items-center justify-center rounded-full">
      <Icon name="spark" size={15} />
    </span>
  )
}

function Message({ role, content }) {
  const mine = role === 'user'
  return (
    <li className={`rise flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
      {!mine && <Avatar />}
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${mine ? 'rounded-br-sm bg-primary text-on-primary' : 'rounded-bl-sm border border-line bg-card'}`}>
        <span className="sr-only">{mine ? 'You said:' : 'HAGE AI said:'}</span>
        {mine ? <p className="whitespace-pre-wrap break-words text-sm leading-6">{content}</p> : <RichText>{content}</RichText>}
      </div>
    </li>
  )
}

export default function ChatPage() {
  useDocumentTitle('AI chat')
  const { conversationId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const store = useStore()
  const { title, messages, threadStatus, threadError, busy, pendingMessage, replyError } = useSelector((state) => state.chat)
  const [draft, setDraft] = useState(location.state?.draft || '')
  const [dialog, setDialog] = useState(null)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  // Both ids are undefined on a new chat, so a message must actually be pending.
  const waiting = busy && Boolean(pendingMessage) && pendingMessage.id === conversationId
  const ready = !conversationId || threadStatus === 'succeeded'

  useEffect(() => {
    dispatch(fetchConversations())
  }, [dispatch])

  const open = useCallback(() => {
    dispatch(openConversation(conversationId))
  }, [conversationId, dispatch])

  useEffect(() => {
    const { activeId } = store.getState().chat
    if (!conversationId) dispatch(closeConversation())
    else if (activeId !== conversationId) open()
  }, [conversationId, dispatch, open, store])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length, waiting])

  async function newChat() {
    try {
      const conversation = await dispatch(createConversation()).unwrap()
      navigate(`/chat/${conversation._id}`)
      return conversation._id
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
      return null
    }
  }

  async function send(event) {
    event?.preventDefault()
    const message = draft.trim()
    if (!message || busy) return
    const id = conversationId || (await newChat())
    if (!id) return
    setDraft('')
    try {
      await dispatch(sendChatMessage({ id, message })).unwrap()
    } catch {
      // Put the text back so it is not lost.
      setDraft((current) => current || message)
    }
  }

  async function confirm(action) {
    try {
      await dispatch(action).unwrap()
      if (dialog === 'delete') navigate('/chat', { replace: true })
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setDialog(null)
  }

  const last = messages.at(-1)

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[28rem] flex-col sm:h-[calc(100dvh-9.5rem)]">
      <div className="mb-3">
        <h1 className="text-2xl font-semibold">AI chat</h1>
        <p className="mt-1 text-sm text-muted">
          A general AI assistant. It does not read HAGE’s university records, so check names, fees and requirements.
        </p>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[16rem_1fr]">
        <ConversationList
          activeId={conversationId}
          onNew={newChat}
          className={conversationId ? 'max-md:hidden' : 'max-md:max-h-40'}
        />

        <section aria-label="Conversation" className="flex min-h-0 flex-col rounded-2xl border border-line">
          {conversationId && (
            <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
              <Link to="/chat" className="text-sm font-semibold text-primary md:hidden">All chats</Link>
              <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
              {threadStatus === 'succeeded' && (
                <div className="flex gap-1">
                  {[
                    ['rename', 'edit', 'Rename conversation'],
                    ['clear', 'refresh', 'Clear messages'],
                    ['delete', 'trash', 'Delete conversation'],
                  ].map(([key, icon, label]) => (
                    <button
                      key={key}
                      type="button"
                      className="rounded-lg p-2 text-muted hover:bg-card hover:text-ink disabled:opacity-40"
                      aria-label={label}
                      title={label}
                      disabled={busy && key !== 'rename'}
                      onClick={() => setDialog(key)}
                    >
                      <Icon name={icon} size={16} />
                    </button>
                  ))}
                </div>
              )}
            </header>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite">
            {conversationId && threadStatus === 'failed' ? (
              <ErrorState error={threadError} onRetry={open} actions={<Button to="/chat">All chats</Button>} />
            ) : !ready ? (
              <LoadingBlock />
            ) : messages.length === 0 && !waiting ? (
              <div className="mx-auto flex max-w-md flex-col items-center py-4 text-center">
                <Artwork name="questions" className="w-full max-w-60 max-sm:hidden [@media(max-height:760px)]:hidden" />
                <p className="mt-3 text-sm leading-6 text-muted">
                  Ask about subjects, study habits or careers. Your first message becomes the start of the conversation.
                </p>
                <ul className="mt-4 flex flex-wrap justify-center gap-2">
                  {STARTERS.map((text) => (
                    <li key={text}>
                      <button
                        type="button"
                        className="rounded-full border border-line bg-raised px-3.5 py-2 text-[13px] font-medium transition hover:border-primary hover:text-primary"
                        onClick={() => {
                          setDraft(text)
                          inputRef.current?.focus()
                        }}
                      >
                        {text}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="space-y-4">
                {messages.map((message, index) => (
                  <Message key={index} role={message.role} content={message.content} />
                ))}
                {waiting && <Message role="user" content={pendingMessage.content} />}
                {busy && (
                  <li className="flex items-center gap-2 text-sm text-muted">
                    <Avatar />
                    <span className="typing" aria-hidden="true"><i /><i /><i /></span>
                    <span className="sr-only">Writing a reply…</span>
                  </li>
                )}
              </ul>
            )}
            <Alert tone="error" className="mt-4">{replyError?.message}</Alert>
            {conversationId && ready && !busy && last && (
              <Button
                variant="ghost"
                size="sm"
                icon="refresh"
                className="mt-2"
                onClick={() => dispatch(regenerateReply(conversationId))}
              >
                {last.role === 'assistant' ? 'Write the reply again' : 'Get a reply'}
              </Button>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={send} className="border-t border-line p-3">
            <div className="field-box">
              <textarea
                ref={inputRef}
                className="block max-h-40 w-full resize-none bg-transparent px-3.5 pt-3 text-sm leading-6 outline-none"
                rows={2}
                aria-label="Message"
                placeholder="Write a message"
                maxLength={MAX_LENGTH}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event)
                }}
              />
              <div className="flex items-center justify-between gap-3 py-2 pl-3.5 pr-2">
                <p className="text-xs text-muted">
                  <span className="max-sm:hidden">Enter sends, Shift and Enter starts a new line. </span>
                  {draft && <span className="tabular-nums">{draft.length}/{MAX_LENGTH}</span>}
                </p>
                <Button type="submit" size="sm" icon="send" disabled={!draft.trim() || busy || !ready} aria-label="Send message">
                  Send
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>

      {dialog === 'rename' && <RenameDialog id={conversationId} title={title} onClose={() => setDialog(null)} />}
      {dialog === 'clear' && (
        <ConfirmDialog title="Clear this conversation?" confirmLabel="Clear messages" destructive onClose={() => setDialog(null)} onConfirm={() => confirm(clearChatMessages(conversationId))}>
          All messages in it will be deleted. The conversation itself stays.
        </ConfirmDialog>
      )}
      {dialog === 'delete' && (
        <ConfirmDialog title="Delete this conversation?" confirmLabel="Delete conversation" destructive onClose={() => setDialog(null)} onConfirm={() => confirm(deleteConversation(conversationId))}>
          This cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}
