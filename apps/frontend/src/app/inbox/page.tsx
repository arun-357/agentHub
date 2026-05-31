'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from '@emotion/styled';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock, SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';
import { theme } from '@/styles/theme';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AgentJob {
  id: string;
  status: string;
  createdAt: string;
  plan: { summary?: string } | null;
  issue: {
    id: string;
    title: string;
    repository: {
      name: string;
      owner: { username: string };
    };
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function statusChipVariant(status: string): 'open' | 'merged' | 'closed' | 'draft' | 'awaiting' | 'running' {
  if (status === 'COMPLETED') return 'merged';
  if (status === 'AWAITING_APPROVAL') return 'awaiting';
  if (status === 'FAILED' || status === 'REJECTED') return 'closed';
  if (status === 'PLANNING' || status === 'EXECUTING') return 'running';
  return 'draft';
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    PENDING: 'Pending',
    PLANNING: 'Planning…',
    AWAITING_APPROVAL: 'Awaiting approval',
    APPROVED: 'Approved',
    EXECUTING: 'Executing…',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
    REJECTED: 'Rejected',
  };
  return labels[status] ?? status;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Styled Components ────────────────────────────────────────────────────────

const JobList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const JobCard = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 16px 20px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  cursor: pointer;
  box-shadow: ${theme.shadows.sm};
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: ${theme.colors.brand};
    box-shadow: ${theme.shadows.md};
  }
`;

const JobIconWrap = styled.div<{ status: string }>`
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: ${({ status }) =>
    status === 'COMPLETED' ? theme.colors.greenSoft :
    status === 'FAILED' || status === 'REJECTED' ? theme.colors.redSoft :
    status === 'AWAITING_APPROVAL' ? theme.colors.brandSoft :
    theme.colors.bg2};
  color: ${({ status }) =>
    status === 'COMPLETED' ? theme.colors.green :
    status === 'FAILED' || status === 'REJECTED' ? theme.colors.red :
    status === 'AWAITING_APPROVAL' ? theme.colors.brand :
    theme.colors.fg3};
`;

const JobBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const JobTitle = styled.div`
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  font-weight: 600;
  color: ${theme.colors.fg1};
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const JobMeta = styled.div`
  font-family: ${theme.fonts.sans};
  font-size: 12px;
  color: ${theme.colors.fg3};
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const JobSummary = styled.div`
  font-family: ${theme.fonts.sans};
  font-size: 12.5px;
  color: ${theme.colors.fg2};
  margin-top: 6px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const RepoPill = styled.span`
  font-family: ${theme.fonts.mono};
  font-size: 11px;
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.sm};
  padding: 1px 6px;
  color: ${theme.colors.fg2};
`;

const JobTime = styled.div`
  font-family: ${theme.fonts.sans};
  font-size: 12px;
  color: ${theme.colors.fg3};
  flex-shrink: 0;
  margin-left: auto;
`;

const Empty = styled.div`
  padding: 80px 30px;
  text-align: center;
  color: ${theme.colors.fg3};
  font-size: 14px;
  font-family: ${theme.fonts.sans};
`;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AgentActivityPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [jobs, setJobs] = useState<AgentJob[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (!user) return;
    api.get<AgentJob[]>('/agent-jobs')
      .then(setJobs)
      .catch(console.error)
      .finally(() => setFetching(false));
  }, [user, loading, router]);

  function handleJobClick(job: AgentJob) {
    const { username } = job.issue.repository.owner;
    const { name } = job.issue.repository;
    router.push(`/${username}/${name}/issues/${job.issue.id}`);
  }

  const shell = (children: React.ReactNode) => (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[{ label: 'agent' }, { label: 'activity', current: true }]}
          onNewIssue={() => router.push('/dashboard')}
        />
        <Content>
          <Page>
            <h1 style={{ fontFamily: theme.fonts.sans, fontSize: 26, fontWeight: 600, marginBottom: 8 }}>
              Agent Activity
            </h1>
            <p style={{ color: theme.colors.fg3, fontSize: 14, marginBottom: 24 }}>
              All agent jobs across your repositories
            </p>
            {children}
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );

  if (loading || fetching) {
    return shell(
      <JobList>
        {[1, 2, 3].map(i => (
          <SkeletonCard key={i}>
            <SkeletonBlock h="16px" w="60%" style={{ marginBottom: 8 }} />
            <SkeletonBlock h="12px" w="40%" />
          </SkeletonCard>
        ))}
      </JobList>,
    );
  }

  if (jobs.length === 0) {
    return shell(
      <Empty>No agent jobs yet. Assign an issue to an agent to get started.</Empty>,
    );
  }

  return shell(
    <JobList>
      {jobs.map(job => {
        const iconName = job.status === 'COMPLETED' ? 'check' :
          job.status === 'FAILED' || job.status === 'REJECTED' ? 'x' :
          job.status === 'AWAITING_APPROVAL' ? 'alert' : 'agent';

        return (
          <JobCard key={job.id} onClick={() => handleJobClick(job)}>
            <JobIconWrap status={job.status}>
              <Icon name={iconName} size={15} />
            </JobIconWrap>
            <JobBody>
              <JobTitle>{job.issue.title}</JobTitle>
              <JobMeta>
                <RepoPill>{job.issue.repository.name}</RepoPill>
                <Chip variant={statusChipVariant(job.status)}>
                  {statusLabel(job.status)}
                </Chip>
              </JobMeta>
              {job.plan?.summary && (
                <JobSummary>{job.plan.summary}</JobSummary>
              )}
            </JobBody>
            <JobTime>{relativeTime(job.createdAt)}</JobTime>
          </JobCard>
        );
      })}
    </JobList>,
  );
}
