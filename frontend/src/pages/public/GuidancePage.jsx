import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Artwork from '../../components/art/Artwork.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import Icon from '../../components/common/Icon.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { Alert } from '../../components/feedback/States.jsx'
import TagInput from '../../components/forms/TagInput.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { requestGuidance, setGuidanceField } from '../../redux/user/guidanceSlice.js'
import { selectUserProfile, selectUserSession } from '../../redux/user/userSelectors.js'

/* The four lists the AI endpoints accept. The first two are required by the server. */
const FIELDS = [
  {
    field: 'interests',
    label: 'Your interests',
    placeholder: 'For example, computers',
    required: true,
    from: 'interests',
    suggestions: ['Computers', 'Health', 'Business', 'Teaching'],
  },
  {
    field: 'strengths',
    label: 'Your strengths',
    placeholder: 'For example, solving problems',
    required: true,
    from: 'strengths',
    suggestions: ['Solving problems', 'Communication', 'Teamwork', 'Drawing'],
  },
  {
    field: 'favoriteSubjects',
    label: 'Favourite school subjects',
    placeholder: 'For example, mathematics',
    suggestions: ['Mathematics', 'Biology', 'Physics', 'English'],
  },
  {
    field: 'goals',
    label: 'What you want to achieve',
    placeholder: 'For example, build useful software',
    from: 'careerGoals',
    suggestions: ['Start a business', 'Help my community', 'Find a good job'],
  },
]

function GuidanceForm() {
  const dispatch = useDispatch()
  const { form, status, kind, text, facultyCount, error } = useSelector((state) => state.guidance)
  const preferences = useSelector(selectUserProfile)?.studentPreferences
  const [showErrors, setShowErrors] = useState(false)
  const answerRef = useRef(null)
  const loading = status === 'loading'
  const filled = FIELDS.filter((item) => form[item.field].length).length

  // Start from the preferences on the student's profile, if there are any.
  useEffect(() => {
    for (const { field, from } of FIELDS) {
      const stored = from ? preferences?.[from] : null
      const values = Array.isArray(stored) ? stored : stored ? [stored] : []
      if (values.length && form[field].length === 0) dispatch(setGuidanceField({ field, values }))
    }
    // Only when the profile arrives, so removing a value is not undone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, preferences])

  function ask(requestKind) {
    if (!form.interests.length || !form.strengths.length) {
      setShowErrors(true)
      return
    }
    setShowErrors(false)
    dispatch(requestGuidance({ kind: requestKind, profile: form }))
    // On a phone the answer is below the form.
    answerRef.current?.scrollIntoView({ block: 'nearest' })
  }

  const group = (title, note, items) => (
    <fieldset className="space-y-4">
      <legend className="mb-3 w-full">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted">{note}</span>
      </legend>
      {items.map((item) => (
        <TagInput
          key={item.field}
          label={item.label}
          placeholder={item.placeholder}
          suggestions={item.suggestions}
          required={item.required}
          values={form[item.field]}
          onChange={(values) => dispatch(setGuidanceField({ field: item.field, values }))}
          error={showErrors && item.required && !form[item.field].length ? 'Add at least one.' : ''}
        />
      ))}
    </fieldset>
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <Card className="h-fit space-y-6 sm:p-6">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Tell HAGE about you</h2>
            <span className="text-xs tabular-nums text-muted">{filled} of {FIELDS.length} filled</span>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {FIELDS.map((item) => (
              <span
                key={item.field}
                className={`h-1.5 flex-1 rounded-full transition-colors ${form[item.field].length ? 'bg-accent' : 'bg-line'}`}
              />
            ))}
          </div>
        </div>
        {group('Needed', 'At least one of each. Press Enter after each one you type.', FIELDS.filter((item) => item.required))}
        {group('Also helpful', 'Leave empty if you are not sure.', FIELDS.filter((item) => !item.required))}
        <div className="grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
          <Button icon="spark" loading={loading && kind === 'recommend'} disabled={loading} onClick={() => ask('recommend')}>
            Suggest faculties
          </Button>
          <Button variant="secondary" icon="user" loading={loading && kind === 'analyze'} disabled={loading} onClick={() => ask('analyze')}>
            Analyse my profile
          </Button>
        </div>
      </Card>

      <div ref={answerRef} className="min-w-0">
        <Card className="min-h-72 lg:sticky lg:top-4" aria-live="polite">
          {loading && <LoadingBlock label="The AI is writing. This can take up to a minute." />}
          {status === 'failed' && <Alert tone="error">{error?.message}</Alert>}
          {status === 'idle' && (
            <div className="mx-auto max-w-sm py-6 text-center">
              <Artwork name="journey" className="mx-auto w-full max-w-72" />
              <p className="mt-4 text-sm leading-6 text-muted">
                Add at least one interest and one strength, then ask for suggestions. The answer appears here.
              </p>
            </div>
          )}
          {status === 'succeeded' && (
            <div className="rise">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Icon name="spark" size={18} className="text-primary" />
                {kind === 'recommend' ? 'Faculty suggestions' : 'Your profile analysis'}
              </h2>
              {kind === 'recommend' && facultyCount != null && (
                <p className="mb-3 text-sm text-muted">Based on the {facultyCount} active faculties in HAGE.</p>
              )}
              <RichText>{text}</RichText>
              <Alert tone="warning" className="mt-5">
                This is AI advice, not a guaranteed decision. It is not saved, so copy anything you want to keep.
              </Alert>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

export default function GuidancePage() {
  useDocumentTitle('AI guidance')
  const signedIn = useSelector(selectUserSession) === 'authenticated'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        art="guidance"
        title="AI guidance"
        description="Get suggestions about what to study, based on what you tell HAGE about yourself."
        actions={
          <>
            <Button to="/assessment" icon="checklist">Start assessment</Button>
            <Button to="/recommendations" variant="secondary">Previous results</Button>
          </>
        }
      />

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">From the assessment</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Your answers are scored by category. HAGE then matches them with faculties, explains each match and saves
            the result so you can return to it.
          </p>
        </Card>
        <Card>
          <h2 className="font-semibold">From a short description</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            List your interests and strengths for a quick suggestion or an analysis of your profile. These answers
            are not saved.
          </p>
        </Card>
      </div>

      {signedIn ? (
        <GuidanceForm />
      ) : (
        <Card className="text-center">
          <h2 className="text-lg font-semibold">Sign in to ask for guidance</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            AI guidance is available to students with a HAGE account.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button to="/login" state={{ from: { pathname: '/guidance' } }}>Sign in</Button>
            <Button to="/register" variant="secondary">Create account</Button>
          </div>
        </Card>
      )}
    </div>
  )
}
