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
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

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

const IssueGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 24px;
  align-items: flex-start;

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;

const IssueHead = styled.div`
  margin-bottom: 20px;
`;

const IssueNum = styled.span`
  color: ${theme.colors.fg3};
  font-size: 26px;
  font-weight: 400;
  margin-right: 8px;
`;

const IssueTitle = styled.h1`
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  margin: 0 0 12px;
  line-height: 1.22;
  display: inline;
`;

const IssueMeta = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-top: 10px;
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
`;

const CardBody = styled.div`
  padding: 18px 20px;
  font-size: 14px;
  color: ${theme.colors.fg2};
  line-height: 1.65;
  white-space: pre-wrap;
`;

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
`;

const AssignCta = styled.div`
  padding: 36px 24px;
  text-align: center;
`;

const CtaIcon = styled.div`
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

  &:last-child { border-bottom: none; }
`;

const ApprovalGate = styled.div`
  margin-top: 14px;
  padding: 14px 16px;
  background: linear-gradient(180deg, #fffaeb 0%, #fff8e0 100%);
  border: 1px solid #f0d68a;
  border-radius: ${theme.radii.lg};
`;

const RailCard = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 14px 16px;
  margin-bottom: 14px;
  box-shadow: ${theme.shadows.sm};
`;

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [approving, setApproving] = useState(false);

  const username = params.username as string;
  const repoName = params.repoName as string;
  const issueId = params.issueId as string;

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`).then(setIssue).catch(console.error);
    }
  }, [user, loading, router, repoName, issueId]);

  async function handleAssignAgent() {
    setAssigning(true);
    try {
      await api.post(`/repositories/${repoName}/issues/${issueId}/assign-agent`, {});
      const updated = await api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`);
      setIssue(updated);
    } finally {
      setAssigning(false);
    }
  }

  async function handleApprove() {
    if (!issue?.agentJobs?.[0]) return;
    setApproving(true);
    try {
      await api.post(`/repositories/${repoName}/issues/${issueId}/approve`, {});
      const updated = await api.get<Issue>(`/repositories/${repoName}/issues/${issueId}`);
      setIssue(updated);
    } finally {
      setApproving(false);
    }
  }

  if (!issue) return null;

  const job = issue.agentJobs?.[0];
  const statusVariant = issue.status === 'OPEN' ? 'open' : issue.status === 'CLOSED' ? 'closed' : 'running';

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'issues', href: `/${username}/${repoName}` },
            { label: `#...`, current: true },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content>
          <Page>
            <IssueHead>
              <div>
                <IssueNum>#</IssueNum>
                <IssueTitle>{issue.title}</IssueTitle>
              </div>
              <IssueMeta>
                <Chip variant={statusVariant as 'open' | 'closed' | 'running'}>{issue.status.toLowerCase()}</Chip>
                <span>{issue.author.username} opened · {new Date(issue.createdAt).toLocaleDateString()}</span>
              </IssueMeta>
            </IssueHead>

            <IssueGrid>
              <div>
                {/* Issue body card */}
                <Card>
                  <CardHead>
                    <span style={{ fontWeight: 600 }}>{issue.author.username}</span>
                    <span style={{ color: theme.colors.fg3, marginLeft: 'auto', fontSize: 12 }}>
                      {new Date(issue.createdAt).toLocaleString()}
                    </span>
                  </CardHead>
                  <CardBody>
                    {issue.body || <span style={{ color: theme.colors.fg4, fontStyle: 'italic' }}>No description provided.</span>}
                  </CardBody>
                </Card>

                {/* Agent panel */}
                <AgentPanel>
                  <AgentHead>
                    <AgentAvatar>a</AgentAvatar>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: theme.colors.fg1 }}>
                        AgentHub AI
                        <span style={{ fontFamily: theme.fonts.mono, fontSize: 11, background: theme.colors.bgInset, border: `1px solid ${theme.colors.line1}`, borderRadius: theme.radii.sm, padding: '1px 6px', marginLeft: 8, color: theme.colors.fg3, fontWeight: 500 }}>
                          llama3
                        </span>
                      </div>
                    </div>
                    {job && (
                      <span style={{ marginLeft: 'auto', fontSize: 12, color: theme.colors.fg3 }}>
                        {job.status.toLowerCase().replace('_', ' ')}
                      </span>
                    )}
                  </AgentHead>

                  {!job ? (
                    <AssignCta>
                      <CtaIcon><Icon name="agent" size={22} /></CtaIcon>
                      <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 6px' }}>Assign to agent</h3>
                      <p style={{ fontSize: 13.5, color: theme.colors.fg3, margin: '0 auto 18px', maxWidth: 420, lineHeight: 1.6 }}>
                        The agent will read the repository, generate a plan, and ask for your approval before making any changes.
                      </p>
                      <Button variant="primary" onClick={handleAssignAgent} disabled={assigning}>
                        <Icon name="agent" size={13} />
                        {assigning ? 'Assigning…' : 'Assign to agent'}
                      </Button>
                    </AssignCta>
                  ) : (
                    <div style={{ padding: '16px 20px' }}>
                      <div style={{ fontSize: 13, color: theme.colors.fg3, marginBottom: 12 }}>
                        Status: <strong style={{ color: theme.colors.fg1 }}>{job.status.replace(/_/g, ' ')}</strong>
                      </div>

                      {job.plan && (
                        <>
                          <div style={{ fontSize: 13, fontWeight: 600, color: theme.colors.fg2, marginBottom: 6 }}>Implementation plan</div>
                          <div style={{ fontSize: 13, color: theme.colors.fg3, marginBottom: 8 }}>{job.plan.estimatedChanges}</div>
                          <PlanList>
                            {job.plan.steps.map((step, i) => (
                              <PlanStep key={i}>
                                <span style={{ color: theme.colors.fg4, fontFamily: theme.fonts.mono, fontSize: 12, fontWeight: 500, width: 22, flexShrink: 0 }}>{i + 1}.</span>
                                <span style={{ flex: 1, lineHeight: 1.55 }}>{step}</span>
                              </PlanStep>
                            ))}
                          </PlanList>

                          {job.plan.risks.length > 0 && (
                            <div style={{ marginTop: 12, fontSize: 12, color: theme.colors.amber }}>
                              ⚠ Risks: {job.plan.risks.join(', ')}
                            </div>
                          )}

                          {job.status === 'AWAITING_APPROVAL' && (
                            <ApprovalGate>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                                <span style={{ fontSize: 12, color: theme.colors.amber, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Awaiting approval</span>
                              </div>
                              <p style={{ fontSize: 13, color: theme.colors.fg2, lineHeight: 1.55, marginBottom: 12 }}>
                                Review the plan above. Once approved, the agent will create a branch and implement the changes.
                              </p>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <Button variant="primary" onClick={handleApprove} disabled={approving}>
                                  <Icon name="check" size={11} />
                                  {approving ? 'Approving…' : 'Approve & execute'}
                                </Button>
                                <Button variant="danger" onClick={() => api.post(`/repositories/${repoName}/issues/${issueId}/reject`, {})}>
                                  Reject plan
                                </Button>
                              </div>
                            </ApprovalGate>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </AgentPanel>
              </div>

              {/* Right rail */}
              <div>
                <RailCard>
                  <div style={{ fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: theme.colors.fg3, marginBottom: 12, fontWeight: 600 }}>Details</div>
                  <div style={{ fontSize: 13, color: theme.colors.fg2, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div><span style={{ color: theme.colors.fg3 }}>Status: </span>{issue.status}</div>
                    <div><span style={{ color: theme.colors.fg3 }}>Author: </span>{issue.author.username}</div>
                    <div><span style={{ color: theme.colors.fg3 }}>Created: </span>{new Date(issue.createdAt).toLocaleDateString()}</div>
                    {job && <div><span style={{ color: theme.colors.fg3 }}>Agent: </span>{job.status.replace(/_/g, ' ')}</div>}
                  </div>
                </RailCard>
              </div>
            </IssueGrid>
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
