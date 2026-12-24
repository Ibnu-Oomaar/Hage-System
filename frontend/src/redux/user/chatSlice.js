import { createSlice } from '@reduxjs/toolkit'
import { chatApi } from '../../services/api/user/chatApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

const idle = { condition: (_, { getState }) => !getState().chat.busy }

export const fetchConversations = createApiThunk('chat/list', () => chatApi.list())
export const openConversation = createApiThunk('chat/open', (id) => chatApi.get(id))
export const createConversation = createApiThunk('chat/create', () => chatApi.create(), idle)
export const sendChatMessage = createApiThunk('chat/send', ({ id, message }) => chatApi.sendMessage(id, message), idle)
export const regenerateReply = createApiThunk('chat/regenerate', (id) => chatApi.regenerate(id), idle)
export const renameConversation = createApiThunk('chat/rename', ({ id, title }) => chatApi.rename(id, title))
export const clearChatMessages = createApiThunk('chat/clear', (id) => chatApi.clear(id), idle)
export const deleteConversation = createApiThunk('chat/delete', (id) => chatApi.remove(id), idle)

const initialState = {
  conversations: [],
  listStatus: 'idle',
  listError: null,
  activeId: null,
  title: '',
  messages: [],
  threadStatus: 'idle',
  threadError: null,
  busy: false,
  pendingMessage: null,
  replyError: null,
}

function touch(state, id, lastMessageAt) {
  const index = state.conversations.findIndex((item) => item._id === id)
  if (index < 0) return
  const [item] = state.conversations.splice(index, 1)
  item.lastMessageAt = lastMessageAt
  state.conversations.unshift(item)
}

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    closeConversation(state) {
      state.activeId = null
      state.title = ''
      state.messages = []
      state.threadStatus = 'idle'
      state.threadError = null
      state.replyError = null
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.conversations = action.payload
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(openConversation.pending, (state, action) => {
        state.activeId = action.meta.arg
        state.title = ''
        state.messages = []
        state.threadStatus = 'loading'
        state.threadError = null
        state.replyError = null
      })
      .addCase(openConversation.fulfilled, (state, action) => {
        if (state.activeId !== action.meta.arg) return
        state.title = action.payload.title
        state.messages = action.payload.messages
        state.threadStatus = 'succeeded'
      })
      .addCase(openConversation.rejected, (state, action) => {
        if (state.activeId !== action.meta.arg) return
        state.threadStatus = 'failed'
        state.threadError = action.payload
      })
      .addCase(createConversation.pending, (state) => {
        state.busy = true
      })
      .addCase(createConversation.fulfilled, (state, action) => {
        state.busy = false
        state.conversations.unshift(action.payload)
        // A new conversation is empty, so it can be shown without another request.
        state.activeId = action.payload._id
        state.title = action.payload.title
        state.messages = []
        state.threadStatus = 'succeeded'
        state.threadError = null
        state.replyError = null
      })
      .addCase(createConversation.rejected, (state, action) => {
        if (!action.meta.condition) state.busy = false
      })
      .addCase(sendChatMessage.pending, (state, action) => {
        state.busy = true
        state.replyError = null
        state.pendingMessage = { id: action.meta.arg.id, content: action.meta.arg.message }
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        const { conversationId, userMessage, aiMessage, lastMessageAt } = action.payload
        state.busy = false
        state.pendingMessage = null
        touch(state, conversationId, lastMessageAt)
        if (state.activeId !== conversationId) return
        state.messages.push({ role: 'user', content: userMessage }, { role: 'assistant', content: aiMessage })
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        if (action.meta.condition) return
        state.busy = false
        state.pendingMessage = null
        if (state.activeId === action.meta.arg.id) state.replyError = action.payload
      })
      .addCase(regenerateReply.pending, (state) => {
        state.busy = true
        state.replyError = null
      })
      .addCase(regenerateReply.fulfilled, (state, action) => {
        const { conversationId, aiMessage, lastMessageAt } = action.payload
        state.busy = false
        touch(state, conversationId, lastMessageAt)
        if (state.activeId !== conversationId) return
        const lastUser = state.messages.map((item) => item.role).lastIndexOf('user')
        state.messages = [...state.messages.slice(0, lastUser + 1), { role: 'assistant', content: aiMessage }]
      })
      .addCase(regenerateReply.rejected, (state, action) => {
        if (action.meta.condition) return
        state.busy = false
        state.replyError = action.payload
      })
      .addCase(renameConversation.fulfilled, (state, action) => {
        const item = state.conversations.find((entry) => entry._id === action.meta.arg.id)
        if (item) item.title = action.payload.title
        if (state.activeId === action.meta.arg.id) state.title = action.payload.title
      })
      .addCase(clearChatMessages.fulfilled, (state, action) => {
        if (state.activeId === action.meta.arg) state.messages = []
      })
      .addCase(deleteConversation.fulfilled, (state, action) => {
        state.conversations = state.conversations.filter((item) => item._id !== action.meta.arg)
        if (state.activeId === action.meta.arg) {
          state.activeId = null
          state.messages = []
          state.title = ''
          state.threadStatus = 'idle'
        }
      })
  },
})

export const { closeConversation } = chatSlice.actions
export default chatSlice.reducer
