'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock, SkeletonText, SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';
import { useAgentEvents, type AgentEvent } from '@/hooks/useAgentEvents';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlanStep {
  type: 'create_branch' | 'read_file' | 'edit_file' | 'create_file' | 'create_pr';
  name?: string;
  file?: string;
  title?: string;
  description: string;
}

interface AgentPlan {
  summary: string;
  steps: PlanStep[];
}

interface AgentJob {
  id: string;
  issueId: string;
  status: string;
  plan: AgentPlan | null;
  events: AgentEvent[];
  createdAt: string;
  updatedAt: string;
}

interface Issue {
  id: string;
  title: string;
  body: string | null;
  status: string;
  repositoryId: string;
  authorId: string;
  createdAt: string;
  author: { id: string; username: string; email: string };
  agentJobs?: { id: string; status: string }[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const EVENT_LABELS: Record<string, string> = {
  STARTED: 'Agent started',
  READING_CONTEXT: 'Reading issue & repo context',
  PLAN_GENERATED: 'Plan generated',
  APPROVAL_REQUESTED: 'Awaiting human approval',
  APPROVED: 'Plan approved',
  REJECTED: 'Plan rejected',
  BRANCH_CREATED: 'Branch created',
  FILE_MODIFIED: 'File modified',
  TESTS_RUN: 'Tests run',
  PR_CREATED: 'Pull request created',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
};

const STEP_ICONS: Record<string, string> = {
  create_branch: 'branch',
  read_file: 'code',
  edit_file: 'code',
  create_file: 'plus',
  create_pr: 'git-pull-request',
};

const isActive = (status: string) =>
  ['PENDING', 'PLANNING', 'EXECUTING'].includes(status);

// ─── Styled Components ────────────────────────────────────────────────────────

const IssueGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 24px;
  align-items: flex-start;

  @media (max-width: 1100px) { grid-template-columns: 1fr; }
  @media (max-width: ${theme.bp.tablet}) { gap: 16px; }
`;

const IssueHeader = styled.div`
  margin-bottom: 20px;
`;

const IssueNum = styled.span`
  color: ${theme.colors.fg3};
  font-size: 26px;
  font-weight: 400;
  margin-right: 8px;
  font-family: ${theme.fonts.sans};
`;

const IssueTitle = styled.h1`
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  margin: 0 0 12px;
  line-height: 1.22;
  font-family: ${theme.fonts.sans};
  display: inline;
`;

const IssueMeta = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-top: 10px;
  font-family: ${theme.fonts.sans};
  flex-wrap: wrap;
`;

const Card = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  overflow: hidden;
  box-shadow: ${theme.shadows.sm};
`;

const CardHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid ${theme.colors.line1};
  background: ${theme.colors.bg2};
  font-size: 13px;
  color: ${theme.colors.fg2};
  font-family: ${theme.fonts.sans};
`;

const CardAuthor = styled.span`
  font-weight: 600;
  color: ${theme.colors.fg1};
`;

const CardTime = styled.span`
  color: ${theme.colors.fg3};
  margin-left: auto;
  font-size: 12px;
`;

const CardBody = styled.div`
  padding: 18px 20px;
  font-size: 14px;
  color: ${theme.colors.fg2};
  line-height: 1.65;
  white-space: pre-wrap;
  font-family: ${theme.fonts.sans};
`;

const EmptyBody = styled.span`
  color: ${theme.colors.fg4};
  font-style: italic;
`;

// Agent panel
const AgentPanel = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  margin-top: 20px;
  overflow: hidden;
  box-shadow: ${theme.shadows.sm};
`;

const AgentHead = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid ${theme.colors.line1};
  background: linear-gradient(180deg, ${theme.colors.brandSoft} 0%, ${theme.colors.bg2} 100%);
`;

const AgentAvatar = styled.div`
  width: 30px;
  height: 30px;
  border-radius: ${theme.radii.md};
  background: linear-gradient(135deg, ${theme.colors.brandPress} 0%, ${theme.colors.brandTint} 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 12px;
  font-family: ${theme.fonts.sans};
  flex-shrink: 0;
`;

const AgentName = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.sans};
`;

const ModelBadge = styled.span`
  font-family: ${theme.fonts.mono};
  font-size: 11px;
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.sm};
  padding: 1px 6px;
  margin-left: 8px;
  color: ${theme.colors.fg3};
  font-weight: 500;
`;

const AgentStatusText = styled.span`
  margin-left: auto;
  font-size: 12px;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
  text-transform: lowercase;
`;

const AssignCta = styled.div`
  padding: 36px 24px;
  text-align: center;
`;

const CtaIconBox = styled.div`
  width: 52px;
  height: 52px;
  margin: 0 auto 14px;
  border-radius: ${theme.radii.lg};
  background: ${theme.colors.brandSoft};
  border: 1px solid ${theme.colors.brandLine};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${theme.colors.brand};
`;

const CtaTitle = styled.h3`
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 6px;
  font-family: ${theme.fonts.sans};
  color: ${theme.colors.fg1};
`;

const CtaDesc = styled.p`
  font-size: 13.5px;
  color: ${theme.colors.fg3};
  margin: 0 auto 18px;
  max-width: 420px;
  line-height: 1.6;
  font-family: ${theme.fonts.sans};
`;

const AgentBody = styled.div`
  padding: 16px 20px;
`;

const StatusLabel = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-bottom: 14px;
  font-family: ${theme.fonts.sans};
`;

const PlanSummaryText = styled.div`
  font-size: 13.5px;
  color: ${theme.colors.fg2};
  line-height: 1.6;
  margin-bottom: 12px;
  font-family: ${theme.fonts.sans};
`;

const PlanHeader = styled.div`
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  margin-bottom: 8px;
  font-family: ${theme.fonts.sans};
`;

const PlanList = styled.ul`
  list-style: none;
  margin: 0 0 14px;
  padding: 0;
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.md};
  overflow: hidden;
`;

const PlanStep = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid ${theme.colors.line1};
  font-size: 13px;
  color: ${theme.colors.fg2};
  font-family: ${theme.fonts.sans};

  &:last-child { border-bottom: none; }
`;

const PlanStepIcon = styled.span`
  color: ${theme.colors.fg4};
  flex-shrink: 0;
  margin-top: 1px;
`;

const PlanStepText = styled.span`
  flex: 1;
  min-width: 0;
`;

const PlanStepFile = styled.code`
  font-size: 11.5px;
  font-family: ${theme.fonts.mono};
  color: ${theme.colors.brand};
  background: ${theme.colors.brandSoft};
  border-radius: ${theme.radii.sm};
  padding: 0 4px;
  margin-left: 6px;
`;

const ApprovalGate = styled.div`
  padding: 14px 16px;
  background: linear-gradient(180deg, #fffaeb 0%, #fff8e0 100%);
  border: 1px solid #f0d68a;
  border-radius: ${theme.radii.lg};
  margin-top: 4px;
`;

const ApprovalLabel = styled.div`
  font-size: 11px;
  color: ${theme.colors.amber};
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 6px;
  font-family: ${theme.fonts.sans};
`;

const ApprovalBody = styled.p`
  font-size: 13px;
  color: ${theme.colors.fg2};
  line-height: 1.55;
  margin: 0 0 12px;
  font-family: ${theme.fonts.sans};
`;

const ApprovalActions = styled.div`
  display: flex;
  gap: 8px;
`;

// Events timeline
const Timeline = styled.div`
  margin-top: 16px;
  border-top: 1px solid ${theme.colors.line1};
  padding-top: 14px;
`;

const TimelineHeader = styled.div`
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  margin-bottom: 10px;
  font-family: ${theme.fonts.sans};
`;

const TimelineItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 5px 0;
  font-size: 12.5px;
  font-family: ${theme.fonts.sans};
  color: ${theme.colors.fg2};
`;

const TimelineDot = styled.div<{ variant?: 'success' | 'error' | 'default' }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-top: 4px;
  flex-shrink: 0;
  background: ${({ variant }) =>
    variant === 'success'
      ? theme.colors.brand
      : variant === 'error'
        ? theme.colors.red
        : theme.colors.fg4};
`;

const TimelineTime = styled.span`
  margin-left: auto;
  color: ${theme.colors.fg4};
  font-size: 11px;
  white-space: nowrap;
`;

const TimelinePayload = styled.code`
  font-size: 11px;
  font-family: ${theme.fonts.mono};
  color: ${theme.colors.fg3};
  margin-left: 4px;
`;

// Error
const ErrorBanner = styled.div`
  background: ${theme.colors.redSoft};
  border: 1px solid #f3b8be;
  border-radius: ${theme.radii.md};
  padding: 10px 14px;
  font-size: 13px;
  color: ${theme.colors.red};
  margin-top: 12px;
  font-family: ${theme.fonts.sans};
`;

// Right rail
const RailCard = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 14px 16px;
  margin-bottom: 14px;
  box-shadow: ${theme.shadows.sm};
`;

const RailEyebrow = styled.div`
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  margin-bottom: 12px;
  font-weight: 600;
  font-family: ${theme.fonts.sans};
`;

const RailRow = styled.div`
  display: flex;
  font-size: 13px;
  color: ${theme.colors.fg2};
  padding: 3px 0;
  font-family: ${theme.fonts.sans};
  gap: 6px;
`;

const RailLabel = styled.span`
  color: ${theme.colors.fg3};
  min-width: 60px;
`;

// Skeleton
function IssueSkeleton() {
  return (
    <IssueGrid>
      <div>
        <SkeletonBlock h="32px" w="70%" style={{ marginBottom: 12 }} />
        <SkeletonBlock h="16px" w="40%" style={{ marginBottom: 24 }} />
        <Card>
          <CardHead>
            <SkeletonBlock h="13px" w="120px" />
            <SkeletonBlock h="12px" w="80px" style={{ marginLeft: 'auto' }} />
          </CardHead>
          <CardBody>
            <SkeletonText>
              <SkeletonBlock h="14px" />
              <SkeletonBlock h="14px" w="85%" />
              <SkeletonBlock h="14px" w="60%" />
            </SkeletonText>
          </CardBody>
        </Card>
      </div>
      <div>
        <SkeletonCard>
          <SkeletonBlock h="11px" w="60%" />
          <SkeletonBlock h="13px" w="80%" />
          <SkeletonBlock h="13px" w="50%" />
        </SkeletonCard>
      </div>
    </IssueGrid>
  );
}

function dotVariant(type: string): 'success' | 'error' | 'default' {
  if (type === 'COMPLETED' || type === 'APPROVED' || type === 'PR_CREATED') return 'success';
  if (type === 'FAILED' || type === 'REJECTED') return 'error';
  return 'default';
}

function eventPayloadHint(event: AgentEvent): string | null {
  const p = event.payload;
  if (p.branch) return String(p.branch);
  if (p.file) return String(p.file);
  if (p.title) return String(p.title);
  return null;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [job, setJob] = useState<AgentJob | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const username = params.username as string;
  const repoName = params.repoName as string;
  const issueId = params.issueId as string;

  const fetchJob = useCallback(async (jobId: string) => {
    const j = await api.get<AgentJob>(`/agent-jobs/${jobId}`).catch(() => null);
    if (j) setJob(j);
  }, []);

  // Refetch job when agent reaches a terminal state — called from inside the
  // socket event handler (async callback), not an effect body
  const handleTerminalEvent = useCallback(() => {
    if (job) void fetchJob(job.id);
  }, [job, fetchJob]);

  // Phase 15 — real-time socket events for the active job
  const socketEvents = useAgentEvents(job?.id ?? null, handleTerminalEvent);

  // Polling fallback while job is active — catches missed socket events
  useEffect(() => {
    if (!job) return;
    const activeStatuses = ['PENDING', 'PLANNING', 'APPROVED', 'EXECUTING'];
    if (!activeStatuses.includes(job.status)) return;
    const interval = setInterval(() => void fetchJob(job.id), 5000);
    return () => clearInterval(interval);
  }, [job?.id, job?.status, fetchJob]);

  // Merged event list: historical (from job fetch) + live (from socket)
  const allEvents = useMemo(() => {
    const base = job?.events ?? [];
    const baseIds = new Set(base.map(e => e.id));
    return [...base, ...socketEvents.filter(e => !baseIds.has(e.id))];
  }, [job?.events, socketEvents]);

  // Extract PR id from the PR_CREATED event so we can link directly to it
  const prId = useMemo(() =>
    (allEvents.find(e => e.type === 'PR_CREATED')?.payload?.prId as string | undefined) ?? null,
  [allEvents]);

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (!user) return;

    api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`)
      .then(async data => {
        setIssue(data);
        // If there's an existing job, fetch its full details (including events)
        if (data.agentJobs?.[0]) {
          await fetchJob(data.agentJobs[0].id);
        }
      })
      .catch(console.error);
  }, [user, loading, router, repoName, issueId, fetchJob]);

  async function handleAssignAgent() {
    if (!issue) return;
    setAssigning(true);
    setActionError('');
    try {
      const newJob = await api.post<AgentJob>('/agent-jobs', { issueId: issue.id });
      setJob(newJob);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setAssigning(false);
    }
  }

  async function handleApprove() {
    if (!job) return;
    setApproving(true);
    setActionError('');
    try {
      const updated = await api.post<AgentJob>(`/agent-jobs/${job.id}/approve`, {});
      setJob(updated);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setApproving(false);
    }
  }

  async function handleReject() {
    if (!job) return;
    setActionError('');
    try {
      const updated = await api.post<AgentJob>(`/agent-jobs/${job.id}/reject`, {});
      setJob(updated);
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.delete(`/repositories/${repoName}/issues/${issueId}`);
      router.push(`/${username}/${repoName}`);
    } catch (err) {
      setActionError((err as Error).message);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const shell = (children: React.ReactNode) => (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'issues', href: `/${username}/${repoName}` },
            { label: issue ? `#${issueId.slice(0, 6)}` : '…', current: true },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content><Page>{children}</Page></Content>
      </Main>
    </ShellGrid>
  );

  if (loading || !issue) return shell(<IssueSkeleton />);

  const statusVariant = issue.status === 'OPEN' ? 'open' : issue.status === 'CLOSED' ? 'closed' : 'running';
  const jobStatus = job?.status ?? '';

  return shell(
    <>
      <IssueHeader>
        <div>
          <IssueNum>#</IssueNum>
          <IssueTitle>{issue.title}</IssueTitle>
        </div>
        <IssueMeta>
          <Chip variant={statusVariant as 'open' | 'closed' | 'running'}>{issue.status.toLowerCase()}</Chip>
          <span>{issue.author.username} opened · {new Date(issue.createdAt).toLocaleDateString()}</span>
        </IssueMeta>
      </IssueHeader>

      <IssueGrid>
        <div>
          {/* Issue body */}
          <Card>
            <CardHead>
              <CardAuthor>{issue.author.username}</CardAuthor>
              <CardTime>{new Date(issue.createdAt).toLocaleString()}</CardTime>
            </CardHead>
            <CardBody>
              {issue.body || <EmptyBody>No description provided.</EmptyBody>}
            </CardBody>
          </Card>

          {/* Agent panel */}
          <AgentPanel>
            <AgentHead>
              <AgentAvatar>a</AgentAvatar>
              <div>
                <AgentName>
                  AgentHub AI
                  <ModelBadge>llama3.2</ModelBadge>
                </AgentName>
              </div>
              {job && (
                <AgentStatusText>
                  {isActive(jobStatus) && '⏳ '}
                  {jobStatus.replace(/_/g, ' ').toLowerCase()}
                </AgentStatusText>
              )}
            </AgentHead>

            {!job ? (
              <AssignCta>
                <CtaIconBox><Icon name="agent" size={22} /></CtaIconBox>
                <CtaTitle>Assign to agent</CtaTitle>
                <CtaDesc>
                  The agent will read the repository, generate an implementation plan,
                  and ask for your approval before making any changes.
                </CtaDesc>
                <Button variant="primary" onClick={handleAssignAgent} disabled={assigning}>
                  <Icon name="agent" size={13} />
                  {assigning ? 'Assigning…' : 'Assign to agent'}
                </Button>
                {actionError && <ErrorBanner>{actionError}</ErrorBanner>}
              </AssignCta>
            ) : (
              <AgentBody>
                <StatusLabel>
                  Status: <strong>{jobStatus.replace(/_/g, ' ')}</strong>
                  {isActive(jobStatus) && ' — working…'}
                </StatusLabel>

                {/* Plan */}
                {job.plan && (
                  <>
                    <PlanHeader>Implementation plan</PlanHeader>
                    <PlanSummaryText>{job.plan.summary}</PlanSummaryText>

                    <PlanList>
                      {job.plan.steps.map((step, i) => (
                        <PlanStep key={i}>
                          <PlanStepIcon>
                            <Icon name={(STEP_ICONS[step.type] ?? 'code') as Parameters<typeof Icon>[0]['name']} size={12} />
                          </PlanStepIcon>
                          <PlanStepText>
                            {step.description}
                            {(step.file || step.name) && (
                              <PlanStepFile>{step.file ?? step.name}</PlanStepFile>
                            )}
                          </PlanStepText>
                        </PlanStep>
                      ))}
                    </PlanList>

                    {jobStatus === 'AWAITING_APPROVAL' && (
                      <ApprovalGate>
                        <ApprovalLabel>Awaiting approval</ApprovalLabel>
                        <ApprovalBody>
                          Review the plan above. Once approved, the agent will create a branch
                          and implement the changes.
                        </ApprovalBody>
                        <ApprovalActions>
                          <Button variant="primary" onClick={handleApprove} disabled={approving}>
                            <Icon name="check" size={11} />
                            {approving ? 'Approving…' : 'Approve & execute'}
                          </Button>
                          <Button variant="danger" onClick={handleReject}>
                            Reject plan
                          </Button>
                        </ApprovalActions>
                        {actionError && <ErrorBanner>{actionError}</ErrorBanner>}
                      </ApprovalGate>
                    )}

                    {prId && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => router.push(`/${username}/${repoName}/pulls/${prId}`)}
                      >
                        <Icon name="git-pull-request" size={12} />
                        View pull request
                      </Button>
                    )}
                  </>
                )}

                {/* Live event timeline */}
                {allEvents.length > 0 && (
                  <Timeline>
                    <TimelineHeader>Activity</TimelineHeader>
                    {allEvents.map(event => {
                      const hint = eventPayloadHint(event);
                      return (
                        <TimelineItem key={event.id}>
                          <TimelineDot variant={dotVariant(event.type)} />
                          <span>
                            {EVENT_LABELS[event.type] ?? event.type}
                            {hint && <TimelinePayload>{hint}</TimelinePayload>}
                          </span>
                          <TimelineTime>
                            {new Date(event.createdAt).toLocaleTimeString()}
                          </TimelineTime>
                        </TimelineItem>
                      );
                    })}
                  </Timeline>
                )}
              </AgentBody>
            )}
          </AgentPanel>
        </div>

        {/* Right rail */}
        <div>
          <RailCard>
            <RailEyebrow>Details</RailEyebrow>
            <RailRow><RailLabel>Status</RailLabel>{issue.status}</RailRow>
            <RailRow><RailLabel>Author</RailLabel>{issue.author.username}</RailRow>
            <RailRow><RailLabel>Created</RailLabel>{new Date(issue.createdAt).toLocaleDateString()}</RailRow>
            {job && (
              <RailRow>
                <RailLabel>Agent</RailLabel>
                {jobStatus.replace(/_/g, ' ').toLowerCase()}
              </RailRow>
            )}
          </RailCard>

          <div style={{ marginTop: 12 }}>
            {!confirmDelete ? (
              <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                <Icon name="trash" size={12} />
                Delete issue
              </Button>
            ) : (
              <div>
                <p style={{ fontSize: 12, color: theme.colors.fg2, fontFamily: theme.fonts.sans, marginBottom: 8, lineHeight: 1.5 }}>
                  Permanently deletes this issue and its agent job.
                  {prId ? ' The pull request it created will be closed.' : ''}
                </p>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button variant="danger" size="sm" onClick={handleDelete} disabled={deleting}>
                    {deleting ? 'Deleting…' : 'Confirm delete'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </IssueGrid>
    </>
  );
}
