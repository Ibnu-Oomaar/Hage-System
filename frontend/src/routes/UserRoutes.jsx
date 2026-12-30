import { Navigate, Route } from 'react-router-dom'
import UserLayout from '../layouts/UserLayout.jsx'
import { RequireSession } from './guards.jsx'
import * as Page from './lazyPages.js'

export const userRoutes = (
  <Route element={<RequireSession audience="user" />}>
    <Route element={<UserLayout />}>
      <Route path="dashboard" element={<Page.Dashboard />} />
      <Route path="assessment" element={<Page.Assessment />} />
      <Route path="assessment/:slug" element={<Page.AssessmentDetails />} />
      <Route path="assessment/:slug/:resultSlug" element={<Page.AssessmentDetails />} />
      <Route path="recommendations" element={<Page.Recommendations />} />
      <Route path="recommendations/:recommendationId" element={<Page.RecommendationDetails />} />
      <Route path="compare" element={<Page.Compare />} />
      <Route path="saved-faculties" element={<Page.SavedFaculties />} />
      <Route path="career-advisors" element={<Page.Advisors />} />
      <Route path="chat" element={<Page.Chat />} />
      <Route path="chat/:conversationId" element={<Page.Chat />} />
      <Route path="profile" element={<Page.Profile />} />
      <Route path="account" element={<Navigate to="/profile" replace />} />
    </Route>
  </Route>
)
//waxaan kusoo darat route
