import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { adminSessionExpired } from './redux/admin/adminAuthSlice.js'
import { store } from './redux/store.js'
import { userSessionExpired } from './redux/user/userAuthSlice.js'
import { registerSessionHandlers } from './services/api/axiosInstance.js'
import './styles/index.css'

registerSessionHandlers({
  onUserExpired: () => store.dispatch(userSessionExpired()),
  onAdminExpired: () => store.dispatch(adminSessionExpired()),
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
