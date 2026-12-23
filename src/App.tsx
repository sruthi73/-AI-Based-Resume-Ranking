import { useCallback, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from './api';
import type {
  AppView,
  CandidateRecord,
  JobPosting,
  NotificationItem,
  SafeUser,
} from './types';
import LandingAuth from './components/LandingAuth';
import SidebarLayout from './components/SidebarLayout';
import CandidateProfileModal from './components/CandidateProfileModal';
import AiAssistantChat from './components/AiAssistantChat';
import {
  CandidatesDirectoryView,
  CommunicationsView,
  CompareCandidatesView,
  InterviewsView,
  JobsManagementView,
  RecruiterOverview,
  UploadResumesView,
} from './components/RecruiterViews';
import {
  CandidateOverview,
  CareerRoadmapView,
  MockInterviewView,
  MyResumeView,
  ResumeBuilderView,
  SkillAssessmentView,
} from './components/CandidatePortal';
import { AdminConsoleView, ArchitectureViewer } from './components/AdminAndDocs';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [activeView, setActiveView] = useState<AppView>('overview');

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateRecord | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    try {
      const [jobsRes, candsRes, notifsRes] = await Promise.all([
        apiRequest<{ jobs: JobPosting[] }>('/api/jobs'),
        apiRequest<{ candidates: CandidateRecord[] }>('/api/candidates'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      setJobs(jobsRes.jobs);
      setCandidates(candsRes.candidates);
      setNotifications(notifsRes.notifications);
    } catch {
      // Errors surfaced inline by individual views
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  const handleAuthenticated = (authedUser: SafeUser, token: string) => {
    setAuthToken(token);
    setUser(authedUser);
    setCompareIds([]);
    setSelectedCandidate(null);
    setActiveView(authedUser.role === 'admin' ? 'admin' : 'overview');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setJobs([]);
    setCandidates([]);
    setNotifications([]);
    setCompareIds([]);
    setSelectedCandidate(null);
    setActiveView('overview');
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 4
        ? [...prev.slice(1), id]
        : [...prev, id],
    );
  };

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => undefined);
  };

  const handleSelectCandidateById = (id: string) => {
    const found = candidates.find((c) => c.id === id);
    if (found) {
      setSelectedCandidate(found);
      return;
    }
    apiRequest<{ candidate: CandidateRecord }>(`/api/candidates/${id}`)
      .then((res) => setSelectedCandidate(res.candidate))
      .catch(() => undefined);
  };

  if (!user) {
    return (
      <LandingAuth
        onAuthenticated={handleAuthenticated}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((v) => !v)}
      />
    );
  }

  const isStaff = user.role === 'recruiter' || user.role === 'admin';

  return (
    <SidebarLayout
      user={user}
      activeView={activeView}
      onSelectView={setActiveView}
      onLogout={handleLogout}
      darkMode={darkMode}
      onToggleTheme={() => setDarkMode((v) => !v)}
      notifications={notifications}
      onMarkRead={(id) => void handleMarkRead(id)}
    >
      {activeView === 'overview' && isStaff && (
        <RecruiterOverview
          onNavigate={setActiveView}
          onSelectCandidateId={handleSelectCandidateById}
        />
      )}

      {activeView === 'overview' && user.role === 'candidate' && (
        <CandidateOverview
          myResumes={candidates}
          jobs={jobs}
          onNavigate={setActiveView}
        />
      )}

      {activeView === 'upload' && isStaff && (
        <UploadResumesView
          jobs={jobs}
          onUploadedRefresh={() => void loadWorkspaceData()}
          onSelectCandidateId={handleSelectCandidateById}
        />
      )}

      {activeView === 'candidates' && isStaff && (
        <CandidatesDirectoryView
          candidates={candidates}
          jobs={jobs}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          onOpenCompare={() => setActiveView('compare')}
          onSelectCandidate={setSelectedCandidate}
          onRefresh={() => void loadWorkspaceData()}
        />
      )}

      {activeView === 'compare' && isStaff && (
        <CompareCandidatesView
          candidates={candidates}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
        />
      )}

      {activeView === 'jobs' && (
        <JobsManagementView
          jobs={jobs}
          isRecruiter={isStaff}
          onRefresh={() => void loadWorkspaceData()}
          onFilterCandidatesByJob={() => setActiveView('candidates')}
        />
      )}

      {activeView === 'interviews' && isStaff && (
        <InterviewsView candidates={candidates} />
      )}

      {activeView === 'communications' && isStaff && (
        <CommunicationsView candidates={candidates} />
      )}

      {activeView === 'chatbot' && <AiAssistantChat role={user.role} />}

      {activeView === 'my-resume' && user.role === 'candidate' && (
        <MyResumeView
          myResumes={candidates}
          jobs={jobs}
          onSelectCandidate={setSelectedCandidate}
          onRefresh={() => void loadWorkspaceData()}
        />
      )}

      {activeView === 'career' && user.role === 'candidate' && (
        <CareerRoadmapView myResumes={candidates} />
      )}

      {activeView === 'mock-interview' && user.role === 'candidate' && (
        <MockInterviewView myResumes={candidates} jobs={jobs} />
      )}

      {activeView === 'assessments' && user.role === 'candidate' && (
        <SkillAssessmentView myResumes={candidates} />
      )}

      {activeView === 'resume-builder' && user.role === 'candidate' && (
        <ResumeBuilderView user={user} myResumes={candidates} />
      )}

      {activeView === 'admin' && user.role === 'admin' && <AdminConsoleView />}

      {activeView === 'architecture' && <ArchitectureViewer />}

      {selectedCandidate && (
        <CandidateProfileModal
          candidate={selectedCandidate}
          jobs={jobs}
          isRecruiter={isStaff}
          onClose={() => setSelectedCandidate(null)}
          onUpdated={(updated) => {
            setSelectedCandidate(updated);
            setCandidates((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c)),
            );
          }}
          onDeleted={(deletedId) => {
            setCandidates((prev) => prev.filter((c) => c.id !== deletedId));
            setCompareIds((prev) => prev.filter((id) => id !== deletedId));
            setSelectedCandidate(null);
          }}
        />
      )}
    </SidebarLayout>
  );
}
