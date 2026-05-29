'use client';

import { useState, useEffect } from 'react';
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

// ─── Types ────────────────────────────────────────────────────────────────────

interface Issue {
  id: string;
  title: string;
  body: string | null;
  status: string;
  repositoryId: string;
  createdAt: string;
  author: { id: string; username: string; email: string };
  agentJobs?: AgentJob[];
}

interface AgentJob {
  id: string;
  issueId: string;
  status: string;
  plan: { steps: string[]; risks: string[]; filesInvolved: string[]; estimatedChanges: string } | null;
  createdAt: string;
  updatedAt: string;
}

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

const PlanHeader = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: ${theme.colors.fg2};
  margin-bottom: 6px;
  font-family: ${theme.fonts.sans};
`;

const PlanSummary = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-bottom: 8px;
  font-family: ${theme.fonts.sans};
`;

const PlanList = styled.ul`
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.md};
  overflow: hidden;
`;

const PlanStep = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid ${theme.colors.line1};
  font-size: 13px;
  color: ${theme.colors.fg2};
  font-family: ${theme.fonts.sans};

  &:last-child { border-bottom: none; }
`;

const PlanNum = styled.span`
  color: ${theme.colors.fg4};
  width: 22px;
  flex-shrink: 0;
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  font-weight: 500;
`;

const PlanRisks = styled.div`
  margin-top: 12px;
  font-size: 12px;
  color: ${theme.colors.amber};
  font-family: ${theme.fonts.sans};
`;

const ApprovalGate = styled.div`
  margin-top: 14px;
  padding: 14px 16px;
  background: linear-gradient(180deg, #fffaeb 0%, #fff8e0 100%);
  border: 1px solid #f0d68a;
  border-radius: ${theme.radii.lg};
`;

const ApprovalLabel = styled.div`
  font-size: 12px;
  color: ${theme.colors.amber};
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 8px;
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

const StatusLabel = styled.span`
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-bottom: 12px;
  display: block;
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejectError, setRejectError] = useState('');

  const username = params.username as string;
  const repoName = params.repoName as string;
  const issueId = params.issueId as string;

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`)
        .then(setIssue)
        .catch(console.error);
    }
  }, [user, loading, router, repoName, issueId]);

  async function handleAssignAgent() {
    setAssigning(true);
    try {
      await api.post(`/repositories/${repoName}/issues/${issueId}/assign-agent`, {});
      const updated = await api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`);
      setIssue(updated);
    } catch (err) {
      console.error(err);
    } finally { setAssigning(false); }
  }

  async function handleApprove() {
    if (!issue?.agentJobs?.[0]) return;
    setApproving(true);
    try {
      await api.post(`/repositories/${repoName}/issues/${issueId}/approve`, {});
      const updated = await api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`);
      setIssue(updated);
    } catch (err) {
      console.error(err);
    } finally { setApproving(false); }
  }

  async function handleReject() {
    setRejectError('');
    try {
      await api.post(`/repositories/${repoName}/issues/${issueId}/reject`, {});
      const updated = await api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`);
      setIssue(updated);
    } catch (err) {
      setRejectError((err as Error).message);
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

  const job = issue.agentJobs?.[0];
  const statusVariant = issue.status === 'OPEN' ? 'open' : issue.status === 'CLOSED' ? 'closed' : 'running';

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
                  <ModelBadge>llama3</ModelBadge>
                </AgentName>
              </div>
              {job && <AgentStatusText>{job.status.replace(/_/g, ' ')}</AgentStatusText>}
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
              </AssignCta>
            ) : (
              <AgentBody>
                <StatusLabel>Status: <strong>{job.status.replace(/_/g, ' ')}</strong></StatusLabel>

                {job.plan && (
                  <>
                    <PlanHeader>Implementation plan</PlanHeader>
                    <PlanSummary>{job.plan.estimatedChanges}</PlanSummary>
                    <PlanList>
                      {job.plan.steps.map((step, i) => (
                        <PlanStep key={i}>
                          <PlanNum>{i + 1}.</PlanNum>
                          <span>{step}</span>
                        </PlanStep>
                      ))}
                    </PlanList>

                    {job.plan.risks.length > 0 && (
                      <PlanRisks>⚠ Risks: {job.plan.risks.join(', ')}</PlanRisks>
                    )}

                    {job.status === 'AWAITING_APPROVAL' && (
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
                        {rejectError && <ErrorBanner>{rejectError}</ErrorBanner>}
                      </ApprovalGate>
                    )}
                  </>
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
            {job && <RailRow><RailLabel>Agent</RailLabel>{job.status.replace(/_/g, ' ')}</RailRow>}
          </RailCard>
        </div>
      </IssueGrid>
    </>
  );
}
