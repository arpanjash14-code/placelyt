import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Briefcase,
  Check,
  CheckCircle2,
  Circle,
  GraduationCap,
  LogOut,
  Pencil,
  Plus,
  Layers,
  Save,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  createEducation,
  deleteEducation,
  getEducationByUser,
} from '../../services/education/educationService'
import {
  createExperience,
  deleteExperience,
  getExperiencesByUser,
} from '../../services/experience/experienceService'
import {
  createPreference,
  getPreferenceByUser,
  updatePreference,
} from '../../services/preference/preferenceService'
import { getAllSkills, getMySkillIntelligence } from '../../services/skill/skillService'
import {
  createStudentProfile,
  getStudentProfile,
  updateStudentProfile,
} from '../../services/student-profile/studentProfileService'
import { updateCurrentUser } from '../../services/user/userService'
import {
  addUserSkill,
  getUserSkills,
  removeUserSkill,
} from '../../services/user-skills/userSkillService'
import { getVerificationSummary } from '../../services/verification/verificationService'
import { VerifiedStudentBadge } from '../../components/common/VerifiedStudentBadge'
import type { Education } from '../../types/education'
import type { Experience } from '../../types/experience'
import type { Preference } from '../../types/preference'
import type { Skill, StudentSkillIntelligenceResponse } from '../../types/skill'
import type { StudentProfile } from '../../types/studentProfile'
import type { UserSkill } from '../../types/userSkill'
import './ProfilePage.css'

type ProfileTab = 'academics' | 'skills' | 'education' | 'experience' | 'preferences'

const PROFICIENCY_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']
const EMPLOYMENT_TYPES = ['FULL_TIME', 'INTERNSHIP', 'PART_TIME', 'CONTRACT']
const WORK_MODES = ['ONSITE', 'HYBRID', 'REMOTE']

const formatLabel = (value?: string | null) => {
  if (!value) return ''
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function ProfilePage() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<ProfileTab>('academics')
  const [isLoading, setIsLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Account name inline edit
  const [isEditingName, setIsEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [isSavingName, setIsSavingName] = useState(false)

  // Domain state
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null)
  const [userSkills, setUserSkills] = useState<UserSkill[]>([])
  const [allSkills, setAllSkills] = useState<Skill[]>([])
  const [educations, setEducations] = useState<Education[]>([])
  const [experiences, setExperiences] = useState<Experience[]>([])
  const [preference, setPreference] = useState<Preference | null>(null)
  const [isVerifiedStudent, setIsVerifiedStudent] = useState(false)
  const [skillIntelligence, setSkillIntelligence] = useState<StudentSkillIntelligenceResponse | null>(null)

  // Academics form state
  const [fullName, setFullName] = useState('')
  const [college, setCollege] = useState('')
  const [degree, setDegree] = useState('')
  const [branch, setBranch] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [cgpa, setCgpa] = useState('')
  const [location, setLocation] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  // Add skill form state
  const [selectedSkillId, setSelectedSkillId] = useState('')
  const [proficiency, setProficiency] = useState('INTERMEDIATE')
  const [yearsOfExperience, setYearsOfExperience] = useState('1')
  const [isAddingSkill, setIsAddingSkill] = useState(false)

  // Add education form state
  const [eduInstitution, setEduInstitution] = useState('')
  const [eduDegree, setEduDegree] = useState('')
  const [eduField, setEduField] = useState('')
  const [eduStartYear, setEduStartYear] = useState('')
  const [eduEndYear, setEduEndYear] = useState('')
  const [eduCgpa, setEduCgpa] = useState('')
  const [isAddingEdu, setIsAddingEdu] = useState(false)

  // Add experience form state
  const [expCompany, setExpCompany] = useState('')
  const [expTitle, setExpTitle] = useState('')
  const [expType, setExpType] = useState('INTERNSHIP')
  const [expStartDate, setExpStartDate] = useState('')
  const [expEndDate, setExpEndDate] = useState('')
  const [expCurrent, setExpCurrent] = useState(false)
  const [expDescription, setExpDescription] = useState('')
  const [isAddingExp, setIsAddingExp] = useState(false)

  // Preferences form state
  const [prefRole, setPrefRole] = useState('')
  const [prefLocation, setPrefLocation] = useState('')
  const [prefType, setPrefType] = useState('FULL_TIME')
  const [prefWorkMode, setPrefWorkMode] = useState('HYBRID')
  const [prefMinSalary, setPrefMinSalary] = useState('')
  const [prefMaxSalary, setPrefMaxSalary] = useState('')
  const [prefRelocate, setPrefRelocate] = useState(true)
  const [isSavingPref, setIsSavingPref] = useState(false)

  useEffect(() => {
    const loadAll = async () => {
      if (!user?.id) return

      try {
        setIsLoading(true)
        setNameInput(user.name)

        const [profileRes, skillsRes, catalogRes, eduRes, expRes, prefRes, verRes, intelRes] =
          await Promise.all([
            getStudentProfile(user.id).catch(() => null),
            getUserSkills(user.id).catch(() => [] as UserSkill[]),
            getAllSkills().catch(() => [] as Skill[]),
            getEducationByUser(user.id).catch(() => [] as Education[]),
            getExperiencesByUser(user.id).catch(() => [] as Experience[]),
            getPreferenceByUser(user.id).catch(() => null),
            getVerificationSummary().catch(() => null),
            getMySkillIntelligence().catch(() => null),
          ])

        setStudentProfile(profileRes)
        setUserSkills(skillsRes)
        setAllSkills(catalogRes)
        setEducations(eduRes)
        setExperiences(expRes)
        setPreference(prefRes)
        setIsVerifiedStudent(Boolean(verRes?.verifiedStudent))
        setSkillIntelligence(intelRes)

        if (profileRes) {
          setFullName(profileRes.fullName || user.name)
          setCollege(profileRes.college || '')
          setDegree(profileRes.degree || '')
          setBranch(profileRes.branch || '')
          setGraduationYear(profileRes.graduationYear ? String(profileRes.graduationYear) : '')
          setCgpa(profileRes.cgpa ? String(profileRes.cgpa) : '')
          setLocation(profileRes.location || '')
        } else {
          setFullName(user.name)
        }

        if (prefRes) {
          setPrefRole(prefRes.preferredRole || '')
          setPrefLocation(prefRes.preferredLocation || '')
          setPrefType(prefRes.employmentType || 'FULL_TIME')
          setPrefWorkMode(prefRes.workMode || 'HYBRID')
          setPrefMinSalary(prefRes.minimumSalary ? String(prefRes.minimumSalary) : '')
          setPrefMaxSalary(prefRes.maximumSalary ? String(prefRes.maximumSalary) : '')
          setPrefRelocate(prefRes.willingToRelocate ?? true)
        }
      } finally {
        setIsLoading(false)
      }
    }

    void loadAll()
  }, [user?.id, user?.name])

  const availableSkillsToAdd = useMemo(() => {
    const ownedIds = new Set(userSkills.map((s) => s.skillId))
    return allSkills
      .filter((skill) => Boolean(skill?.name) && !ownedIds.has(skill.id))
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
  }, [allSkills, userSkills])

  const completionSteps = useMemo(() => {
    const hasAcademics = Boolean(
      studentProfile?.college &&
        studentProfile?.degree &&
        studentProfile?.branch &&
        studentProfile?.cgpa,
    )
    const hasSkills = userSkills.length > 0
    const hasEducation = educations.length > 0
    const hasExperience = experiences.length > 0
    const hasPreferences = Boolean(preference?.preferredRole || preference?.workMode)

    return [
      { label: 'Academic Profile', done: hasAcademics },
      { label: 'Skills', done: hasSkills },
      { label: 'Education', done: hasEducation },
      { label: 'Experience', done: hasExperience },
      { label: 'Preferences', done: hasPreferences },
    ]
  }, [studentProfile, userSkills, educations, experiences, preference])

  const completionPercent = Math.round(
    (completionSteps.filter((s) => s.done).length / completionSteps.length) * 100,
  )

  const showMessage = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text })
  }

  const handleSaveName = async () => {
    const trimmed = nameInput.trim()
    if (!trimmed) {
      showMessage('error', 'Name cannot be empty.')
      return
    }
    setIsSavingName(true)
    setFeedback(null)
    try {
      await updateCurrentUser({ name: trimmed })
      await refreshUser()
      setIsEditingName(false)
      showMessage('success', 'Display name updated.')
    } catch {
      showMessage('error', 'Unable to update display name.')
    } finally {
      setIsSavingName(false)
    }
  }

  const handleSaveStudentProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id) return

    setIsSavingProfile(true)
    setFeedback(null)

    const payload = {
      fullName: fullName.trim() || user.name,
      college: college.trim(),
      degree: degree.trim(),
      branch: branch.trim(),
      graduationYear: Number(graduationYear) || new Date().getFullYear() + 1,
      cgpa: Number(cgpa) || 0,
      location: location.trim(),
    }

    try {
      const saved = studentProfile
        ? await updateStudentProfile(user.id, payload)
        : await createStudentProfile(user.id, payload)
      setStudentProfile(saved)
      showMessage('success', 'Academic profile saved.')
    } catch {
      showMessage('error', 'Unable to save academic profile. Check your values and try again.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleAddSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id || !selectedSkillId) return

    setIsAddingSkill(true)
    setFeedback(null)

    try {
      const added = await addUserSkill(user.id, Number(selectedSkillId), {
        proficiency,
        yearsOfExperience: Number(yearsOfExperience) || 0,
      })
      setUserSkills((prev) => [...prev, added])
      setSelectedSkillId('')
      getMySkillIntelligence().then(setSkillIntelligence).catch(() => null)
      showMessage('success', `Added ${added.skillName} to your skills.`)
    } catch {
      showMessage('error', 'Unable to add skill. It may already be on your profile.')
    } finally {
      setIsAddingSkill(false)
    }
  }

  const handleRemoveSkill = async (userSkillId: number) => {
    if (!user?.id) return
    setFeedback(null)
    try {
      await removeUserSkill(user.id, userSkillId)
      setUserSkills((prev) => prev.filter((item) => item.id !== userSkillId))
      getMySkillIntelligence().then(setSkillIntelligence).catch(() => null)
      showMessage('success', 'Skill removed.')
    } catch {
      showMessage('error', 'Unable to remove skill.')
    }
  }

  const handleAddEducation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id || !eduInstitution.trim() || !eduDegree.trim()) return

    setIsAddingEdu(true)
    setFeedback(null)

    try {
      const created = await createEducation(user.id, {
        institution: eduInstitution.trim(),
        degree: eduDegree.trim(),
        fieldOfStudy: eduField.trim() || undefined,
        startYear: eduStartYear ? Number(eduStartYear) : undefined,
        endYear: eduEndYear ? Number(eduEndYear) : undefined,
        cgpa: eduCgpa ? Number(eduCgpa) : undefined,
      })
      setEducations((prev) => [...prev, created])
      setEduInstitution('')
      setEduDegree('')
      setEduField('')
      setEduStartYear('')
      setEduEndYear('')
      setEduCgpa('')
      showMessage('success', 'Education record added.')
    } catch {
      showMessage('error', 'Unable to add education record.')
    } finally {
      setIsAddingEdu(false)
    }
  }

  const handleDeleteEducation = async (educationId: number) => {
    if (!user?.id) return
    setFeedback(null)
    try {
      await deleteEducation(user.id, educationId)
      setEducations((prev) => prev.filter((item) => item.id !== educationId))
      showMessage('success', 'Education record deleted.')
    } catch {
      showMessage('error', 'Unable to delete education record.')
    }
  }

  const handleAddExperience = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id || !expCompany.trim() || !expTitle.trim()) return

    setIsAddingExp(true)
    setFeedback(null)

    try {
      const created = await createExperience(user.id, {
        companyName: expCompany.trim(),
        jobTitle: expTitle.trim(),
        employmentType: expType,
        startDate: expStartDate || undefined,
        endDate: expCurrent ? null : expEndDate || undefined,
        currentlyWorking: expCurrent,
        description: expDescription.trim() || undefined,
      })
      setExperiences((prev) => [...prev, created])
      setExpCompany('')
      setExpTitle('')
      setExpStartDate('')
      setExpEndDate('')
      setExpCurrent(false)
      setExpDescription('')
      showMessage('success', 'Experience entry added.')
    } catch {
      showMessage('error', 'Unable to add experience entry.')
    } finally {
      setIsAddingExp(false)
    }
  }

  const handleDeleteExperience = async (experienceId: number) => {
    if (!user?.id) return
    setFeedback(null)
    try {
      await deleteExperience(user.id, experienceId)
      setExperiences((prev) => prev.filter((item) => item.id !== experienceId))
      showMessage('success', 'Experience entry deleted.')
    } catch {
      showMessage('error', 'Unable to delete experience entry.')
    }
  }

  const handleSavePreference = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id) return

    setIsSavingPref(true)
    setFeedback(null)

    const payload = {
      preferredRole: prefRole.trim() || undefined,
      preferredLocation: prefLocation.trim() || undefined,
      employmentType: prefType,
      workMode: prefWorkMode,
      minimumSalary: prefMinSalary ? Number(prefMinSalary) : undefined,
      maximumSalary: prefMaxSalary ? Number(prefMaxSalary) : undefined,
      willingToRelocate: prefRelocate,
    }

    try {
      const saved = preference
        ? await updatePreference(user.id, payload)
        : await createPreference(user.id, payload)
      setPreference(saved)
      showMessage('success', 'Career preferences saved.')
    } catch {
      showMessage('error', 'Unable to save preferences.')
    } finally {
      setIsSavingPref(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (isLoading || !user) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <p className="profile-card__subtitle">Loading your profile...</p>
        </section>
      </main>
    )
  }

  const initial = (user.name || 'S').charAt(0).toUpperCase()

  return (
    <main className="profile-page">
      {/* Top Identity & Profile Completion Hero */}
      <section className="profile-hero">
        <div className="profile-hero__top">
          <div className="profile-identity">
            <div className="profile-avatar" aria-hidden="true">
              {initial}
            </div>
            <div className="profile-identity__meta">
              {isEditingName ? (
                <div className="profile-inline-edit">
                  <input
                    className="profile-input"
                    value={nameInput}
                    onChange={(event) => setNameInput(event.target.value)}
                    aria-label="Display name"
                  />
                  <button
                    type="button"
                    className="profile-btn profile-btn--primary"
                    onClick={() => void handleSaveName()}
                    disabled={isSavingName}
                  >
                    <Check size={15} />
                    Save
                  </button>
                  <button
                    type="button"
                    className="profile-btn profile-btn--secondary"
                    onClick={() => {
                      setNameInput(user.name)
                      setIsEditingName(false)
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <h1>{user.name}</h1>
              )}
              <div className="profile-identity__sub">
                <span>{user.email}</span>
                <span className="profile-role-badge">
                  <Shield size={12} />
                  {formatLabel(user.role || 'STUDENT')}
                </span>
                {isVerifiedStudent && <VerifiedStudentBadge />}
              </div>
            </div>
          </div>

          <div className="profile-hero__actions">
            {!isEditingName && (
              <button
                type="button"
                className="profile-btn profile-btn--secondary"
                onClick={() => {
                  setNameInput(user.name)
                  setIsEditingName(true)
                }}
              >
                <Pencil size={15} />
                Edit Name
              </button>
            )}
            <button
              type="button"
              className="profile-btn profile-btn--secondary"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </div>
        </div>

        <div className="profile-completion">
          <div className="profile-completion__row">
            <span className="profile-completion__label">Profile Completeness</span>
            <span className="profile-completion__pct">{completionPercent}%</span>
          </div>
          <div className="profile-completion__bar">
            <div
              className="profile-completion__fill"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
          <div className="profile-completion__checklist">
            {completionSteps.map((step) => (
              <span
                key={step.label}
                className={`profile-check-item ${step.done ? 'is-done' : ''}`}
              >
                {step.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                {step.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {feedback && (
        <p
          className={`profile-feedback profile-feedback--${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.text}
        </p>
      )}

      {/* Section Tabs */}
      <nav className="profile-tabs" aria-label="Profile sections">
        <button
          type="button"
          className={`profile-tab ${activeTab === 'academics' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('academics')
            setFeedback(null)
          }}
        >
          <UserIcon size={15} />
          Academics
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'skills' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('skills')
            setFeedback(null)
          }}
        >
          <Wrench size={15} />
          Skills
          <span className="profile-tab__count">{userSkills.length}</span>
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'education' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('education')
            setFeedback(null)
          }}
        >
          <GraduationCap size={15} />
          Education
          <span className="profile-tab__count">{educations.length}</span>
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'experience' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('experience')
            setFeedback(null)
          }}
        >
          <Briefcase size={15} />
          Experience
          <span className="profile-tab__count">{experiences.length}</span>
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'preferences' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('preferences')
            setFeedback(null)
          }}
        >
          <SlidersHorizontal size={15} />
          Preferences
        </button>
      </nav>

      {/* TAB 1: ACADEMICS / STUDENT PROFILE */}
      {activeTab === 'academics' && (
        <section className="profile-card">
          <div className="profile-card__head">
            <div>
              <h2 className="profile-card__title">Academic Profile</h2>
              <p className="profile-card__subtitle">
                Used directly by the deterministic eligibility and readiness engines.
              </p>
            </div>
          </div>

          <form className="profile-form-grid" onSubmit={handleSaveStudentProfile}>
            <div className="profile-field">
              <label htmlFor="sp-fullname">Full Name</label>
              <input
                id="sp-fullname"
                className="profile-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="sp-college">College / University</label>
              <input
                id="sp-college"
                className="profile-input"
                placeholder="e.g., Heritage Institute of Technology"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="sp-degree">Degree</label>
              <input
                id="sp-degree"
                className="profile-input"
                placeholder="e.g., B.Tech"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="sp-branch">Branch / Specialization</label>
              <input
                id="sp-branch"
                className="profile-input"
                placeholder="e.g., ECE, CSE, IT"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="sp-gradyear">Graduation Year</label>
              <input
                id="sp-gradyear"
                type="number"
                min={2020}
                max={2035}
                className="profile-input"
                placeholder="e.g., 2027"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="sp-cgpa">Current CGPA (0 – 10)</label>
              <input
                id="sp-cgpa"
                type="number"
                step="0.01"
                min={0}
                max={10}
                className="profile-input"
                placeholder="e.g., 8.4"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                required
              />
            </div>

            <div className="profile-field profile-field--full">
              <label htmlFor="sp-location">Current City / Location</label>
              <input
                id="sp-location"
                className="profile-input"
                placeholder="e.g., Kolkata, India"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="profile-field--full profile-actions-row">
              <button
                type="submit"
                className="profile-btn profile-btn--primary"
                disabled={isSavingProfile}
              >
                <Save size={15} />
                {isSavingProfile ? 'Saving...' : 'Save Academic Profile'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 2: SKILLS */}
      {activeTab === 'skills' && (
        <section className="profile-card">
          <div className="profile-card__head">
            <div>
              <h2 className="profile-card__title">Skills & Proficiency</h2>
              <p className="profile-card__subtitle">
                Adding verified skills immediately updates your job match scores and career readiness.
              </p>
            </div>
          </div>

          <form className="profile-skill-add-row" onSubmit={handleAddSkill}>
            <div className="profile-field">
              <label htmlFor="skill-select">Select Skill</label>
              <select
                id="skill-select"
                className="profile-select"
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                required
              >
                <option value="">Choose a skill...</option>
                {availableSkillsToAdd.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                    {skill.category ? ` (${skill.category})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="skill-prof">Proficiency</label>
              <select
                id="skill-prof"
                className="profile-select"
                value={proficiency}
                onChange={(e) => setProficiency(e.target.value)}
              >
                {PROFICIENCY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {formatLabel(level)}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="skill-years">Years</label>
              <input
                id="skill-years"
                type="number"
                min={0}
                max={20}
                step="0.5"
                className="profile-input"
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="profile-btn profile-btn--primary"
              disabled={isAddingSkill || !selectedSkillId}
            >
              <Plus size={15} />
              Add
            </button>
          </form>

          {userSkills.length === 0 ? (
            <div className="profile-empty">
              No skills added yet. Pick your first skill above to unlock match recommendations.
            </div>
          ) : (
            <div className="profile-skills-grid">
              {userSkills.map((item) => (
                <div className="profile-skill-item" key={item.id}>
                  <div>
                    <div className="profile-skill-item__name">
                      {item.skillName || 'Unnamed skill'}
                    </div>
                    <div className="profile-skill-item__meta">
                      {[
                        formatLabel(item.proficiency) || 'Added',
                        item.yearsOfExperience != null
                          ? `${item.yearsOfExperience} ${item.yearsOfExperience === 1 ? 'yr' : 'yrs'}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="profile-btn profile-btn--danger"
                    onClick={() => void handleRemoveSkill(item.id)}
                    aria-label={`Remove ${item.skillName}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {skillIntelligence && skillIntelligence.clusters.length > 0 && (
            <div className="profile-skill-intel">
              <div className="profile-skill-intel__head">
                <Sparkles size={16} />
                <div>
                  <h3>Semantic Skill Stack Intelligence</h3>
                  <p>
                    How Placelyt groups your skills and maps related &amp; transferable capabilities during matching.
                  </p>
                </div>
              </div>

              <div className="profile-skill-clusters">
                {skillIntelligence.clusters.map((group) => (
                  <div className="profile-cluster-card" key={group.clusterName}>
                    <div className="profile-cluster-card__title">
                      <Layers size={13} />
                      <span>{group.clusterName}</span>
                    </div>
                    <div className="profile-intel-chips">
                      {group.skills.map((skill) => (
                        <span className="profile-intel-chip profile-intel-chip--owned" key={skill}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {(skillIntelligence.suggestedNextSkills.length > 0 ||
                skillIntelligence.transferableCapabilities.length > 0) && (
                <div className="profile-intel-suggestions">
                  {skillIntelligence.suggestedNextSkills.length > 0 && (
                    <div className="profile-intel-col">
                      <h4>High-Signal Next Skills</h4>
                      <div className="profile-intel-chips">
                        {skillIntelligence.suggestedNextSkills.map((skill) => (
                          <span className="profile-intel-chip profile-intel-chip--next" key={skill}>
                            + {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {skillIntelligence.transferableCapabilities.length > 0 && (
                    <div className="profile-intel-col">
                      <h4>Transferable Capabilities</h4>
                      <div className="profile-intel-chips">
                        {skillIntelligence.transferableCapabilities.map((cap) => (
                          <span className="profile-intel-chip profile-intel-chip--transfer" key={cap}>
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: EDUCATION */}
      {activeTab === 'education' && (
        <section className="profile-card">
          <div className="profile-card__head">
            <div>
              <h2 className="profile-card__title">Education History</h2>
              <p className="profile-card__subtitle">
                Add your college degree, Higher Secondary (12th), and Secondary (10th) records.
              </p>
            </div>
          </div>

          <form className="profile-form-grid" onSubmit={handleAddEducation}>
            <div className="profile-field">
              <label htmlFor="edu-inst">Institution</label>
              <input
                id="edu-inst"
                className="profile-input"
                placeholder="School or college name"
                value={eduInstitution}
                onChange={(e) => setEduInstitution(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="edu-degree">Degree / Board</label>
              <input
                id="edu-degree"
                className="profile-input"
                placeholder="e.g., B.Tech, Higher Secondary (12th)"
                value={eduDegree}
                onChange={(e) => setEduDegree(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="edu-field">Field of Study</label>
              <input
                id="edu-field"
                className="profile-input"
                placeholder="e.g., Electronics & Communication"
                value={eduField}
                onChange={(e) => setEduField(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="edu-cgpa">CGPA / Percentage</label>
              <input
                id="edu-cgpa"
                type="number"
                step="0.01"
                className="profile-input"
                placeholder="e.g., 8.5"
                value={eduCgpa}
                onChange={(e) => setEduCgpa(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="edu-start">Start Year</label>
              <input
                id="edu-start"
                type="number"
                className="profile-input"
                placeholder="e.g., 2023"
                value={eduStartYear}
                onChange={(e) => setEduStartYear(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="edu-end">End Year</label>
              <input
                id="edu-end"
                type="number"
                className="profile-input"
                placeholder="e.g., 2027"
                value={eduEndYear}
                onChange={(e) => setEduEndYear(e.target.value)}
              />
            </div>

            <div className="profile-field--full profile-actions-row">
              <button
                type="submit"
                className="profile-btn profile-btn--primary"
                disabled={isAddingEdu}
              >
                <Plus size={15} />
                {isAddingEdu ? 'Adding...' : 'Add Education'}
              </button>
            </div>
          </form>

          {educations.length === 0 ? (
            <div className="profile-empty">No education records added yet.</div>
          ) : (
            <div className="profile-records-list">
              {educations.map((edu) => (
                <article className="profile-record" key={edu.id}>
                  <div>
                    <h3 className="profile-record__title">
                      {edu.degree}
                      {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ''}
                    </h3>
                    <p className="profile-record__sub">{edu.institution}</p>
                    <p className="profile-record__meta">
                      {edu.startYear ?? '?'} – {edu.endYear ?? 'Present'}
                      {edu.cgpa !== null ? ` · Score: ${edu.cgpa}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="profile-btn profile-btn--danger"
                    onClick={() => void handleDeleteEducation(edu.id)}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: EXPERIENCE */}
      {activeTab === 'experience' && (
        <section className="profile-card">
          <div className="profile-card__head">
            <div>
              <h2 className="profile-card__title">Experience & Internships</h2>
              <p className="profile-card__subtitle">
                Highlight internships, freelance work, or technical club leadership.
              </p>
            </div>
          </div>

          <form className="profile-form-grid" onSubmit={handleAddExperience}>
            <div className="profile-field">
              <label htmlFor="exp-title">Role / Title</label>
              <input
                id="exp-title"
                className="profile-input"
                placeholder="e.g., Backend Developer Intern"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="exp-company">Company / Organization</label>
              <input
                id="exp-company"
                className="profile-input"
                placeholder="e.g., Acme Tech"
                value={expCompany}
                onChange={(e) => setExpCompany(e.target.value)}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="exp-type">Employment Type</label>
              <select
                id="exp-type"
                className="profile-select"
                value={expType}
                onChange={(e) => setExpType(e.target.value)}
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {formatLabel(type)}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="exp-start">Start Date</label>
              <input
                id="exp-start"
                type="date"
                className="profile-input"
                value={expStartDate}
                onChange={(e) => setExpStartDate(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="exp-end">End Date</label>
              <input
                id="exp-end"
                type="date"
                className="profile-input"
                value={expEndDate}
                onChange={(e) => setExpEndDate(e.target.value)}
                disabled={expCurrent}
              />
            </div>

            <div className="profile-field" style={{ justifyContent: 'center' }}>
              <label className="profile-checkbox-row">
                <input
                  type="checkbox"
                  checked={expCurrent}
                  onChange={(e) => setExpCurrent(e.target.checked)}
                />
                Currently working here
              </label>
            </div>

            <div className="profile-field profile-field--full">
              <label htmlFor="exp-desc">Impact & Key Contributions</label>
              <textarea
                id="exp-desc"
                className="profile-textarea"
                placeholder="What did you build, ship, or improve?"
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
              />
            </div>

            <div className="profile-field--full profile-actions-row">
              <button
                type="submit"
                className="profile-btn profile-btn--primary"
                disabled={isAddingExp}
              >
                <Plus size={15} />
                {isAddingExp ? 'Adding...' : 'Add Experience'}
              </button>
            </div>
          </form>

          {experiences.length === 0 ? (
            <div className="profile-empty">No experience entries added yet.</div>
          ) : (
            <div className="profile-records-list">
              {experiences.map((exp) => (
                <article className="profile-record" key={exp.id}>
                  <div>
                    <h3 className="profile-record__title">{exp.jobTitle}</h3>
                    <p className="profile-record__sub">
                      {exp.companyName}
                      {exp.employmentType ? ` · ${formatLabel(exp.employmentType)}` : ''}
                    </p>
                    <p className="profile-record__meta">
                      {exp.startDate || 'Start'} –{' '}
                      {exp.currentlyWorking ? 'Present' : exp.endDate || 'End'}
                    </p>
                    {exp.description && (
                      <p className="profile-record__desc">{exp.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="profile-btn profile-btn--danger"
                    onClick={() => void handleDeleteExperience(exp.id)}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: CAREER PREFERENCES */}
      {activeTab === 'preferences' && (
        <section className="profile-card">
          <div className="profile-card__head">
            <div>
              <h2 className="profile-card__title">Career Preferences</h2>
              <p className="profile-card__subtitle">
                Fine-tunes your recommendation rankings across role, work mode, and compensation.
              </p>
            </div>
          </div>

          <form className="profile-form-grid" onSubmit={handleSavePreference}>
            <div className="profile-field">
              <label htmlFor="pref-role">Target Role</label>
              <input
                id="pref-role"
                className="profile-input"
                placeholder="e.g., Backend Developer, SDE Intern"
                value={prefRole}
                onChange={(e) => setPrefRole(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="pref-loc">Preferred Location</label>
              <input
                id="pref-loc"
                className="profile-input"
                placeholder="e.g., Bengaluru, Kolkata, Remote"
                value={prefLocation}
                onChange={(e) => setPrefLocation(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="pref-type">Employment Type</label>
              <select
                id="pref-type"
                className="profile-select"
                value={prefType}
                onChange={(e) => setPrefType(e.target.value)}
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {formatLabel(type)}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="pref-mode">Work Mode</label>
              <select
                id="pref-mode"
                className="profile-select"
                value={prefWorkMode}
                onChange={(e) => setPrefWorkMode(e.target.value)}
              >
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {formatLabel(mode)}
                  </option>
                ))}
              </select>
            </div>

            <div className="profile-field">
              <label htmlFor="pref-min">Minimum Salary / Stipend (₹)</label>
              <input
                id="pref-min"
                type="number"
                min={0}
                className="profile-input"
                placeholder="e.g., 600000"
                value={prefMinSalary}
                onChange={(e) => setPrefMinSalary(e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="pref-max">Target Salary / Stipend (₹)</label>
              <input
                id="pref-max"
                type="number"
                min={0}
                className="profile-input"
                placeholder="e.g., 1200000"
                value={prefMaxSalary}
                onChange={(e) => setPrefMaxSalary(e.target.value)}
              />
            </div>

            <div className="profile-field profile-field--full">
              <label className="profile-checkbox-row">
                <input
                  type="checkbox"
                  checked={prefRelocate}
                  onChange={(e) => setPrefRelocate(e.target.checked)}
                />
                Open to relocating for the right role
              </label>
            </div>

            <div className="profile-field--full profile-actions-row">
              <button
                type="submit"
                className="profile-btn profile-btn--primary"
                disabled={isSavingPref}
              >
                <Save size={15} />
                {isSavingPref ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  )
}

export default ProfilePage
