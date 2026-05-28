'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface Repository {
  id: string;
  name: string;
  description: string | null;
  visibility: string;
  cloneStatus: string;
  githubUrl: string | null;
  owner: { id: string; username: string };
}

interface Issue {
  id: string;
  title: string;
  status: string;
  authorId: string;
  createdAt: string;
  author: { username: string };
}

const PageHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
`;

const PageTitle = styled.h1`
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  margin: 0 0 6px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 24px;
`;

const Stat = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 14px 16px;
  box-shadow: ${theme.shadows.sm};
`;

const StatLabel = styled.div`
  font-size: 11.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  margin-bottom: 8px;
  font-weight: 600;
`;

const StatVal = styled.div`
  font-size: 26px;
  font-weight: 600;
  color: ${theme.colors.fg1};
  letter-spacing: -0.018em;
  line-height: 1;
`;

const Tabs = styled.div`
  display: flex;
  gap: 2px;
  border-bottom: 1px solid ${theme.colors.line1};
  margin-bottom: 24px;
`;

const Tab = styled.span<{ active?: boolean }>`
  font-size: 14px;
  color: ${({ active }) => active ? theme.colors.fg1 : theme.colors.fg2};
  padding: 12px 14px;
  cursor: pointer;
  border-bottom: 2px solid ${({ active }) => active ? theme.colors.brand : 'transparent'};
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: -1px;
  font-weight: ${({ active }) => active ? '600' : '500'};
`;

const List = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  overflow: hidden;
`;

const ListHead = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid ${theme.colors.line1};
  background: ${theme.colors.bg2};
  font-size: 12px;
  color: ${theme.colors.fg3};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  font-weight: 600;
  gap: 14px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid ${theme.colors.line1};
  cursor: pointer;
  transition: background ${theme.transitions.fast};

  &:last-child { border-bottom: none; }
  &:hover { background: ${theme.colors.bg2}; }
`;

const RowTitle = styled.span`
  color: ${theme.colors.fg1};
  font-weight: 600;
  font-size: 14.5px;
`;

const RowMeta = styled.div`
  font-size: 12px;
  color: ${theme.colors.fg3};
  margin-top: 3px;
`;

export default function RepoPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const [repo, setRepo] = useState<Repository | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [tab, setTab] = useState('issues');

  const username = params.username as string;
  const repoName = params.repoName as string;

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<Repository>(`/repositories/${repoName}`).then(setRepo).catch(console.error);
      api.get<Issue[]>(`/repositories/${repoName}/issues`).then(setIssues).catch(console.error);
    }
  }, [user, loading, router, repoName]);

  if (!repo) return null;

  const openIssues = issues.filter(i => i.status === 'OPEN').length;

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, current: true },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content>
          <Page>
            <PageHead>
              <div>
                <PageTitle>
                  <span style={{ color: theme.colors.fg3 }}>{username}/</span>{repoName}
                </PageTitle>
                <p style={{ color: theme.colors.fg3, fontSize: 14 }}>{repo.description}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="ghost"><Icon name="star" size={12} /> Star</Button>
                <Button variant="primary" onClick={() => router.push(`/${username}/${repoName}/issues/new`)}>
                  <Icon name="plus" size={12} /> New issue
                </Button>
              </div>
            </PageHead>

            <StatsGrid>
              <Stat>
                <StatLabel>Open issues</StatLabel>
                <StatVal>{openIssues}</StatVal>
              </Stat>
              <Stat>
                <StatLabel>Clone status</StatLabel>
                <StatVal style={{ fontSize: 16, marginTop: 4, color: repo.cloneStatus === 'READY' ? theme.colors.green : theme.colors.fg3 }}>
                  {repo.cloneStatus === 'READY' ? 'Connected' :
                   repo.cloneStatus === 'CLONING' ? 'Cloning…' :
                   repo.cloneStatus === 'FAILED' ? 'Failed' : 'Not connected'}
                </StatVal>
              </Stat>
              <Stat>
                <StatLabel>Visibility</StatLabel>
                <StatVal style={{ fontSize: 16, marginTop: 4 }}>{repo.visibility}</StatVal>
              </Stat>
              <Stat>
                <StatLabel>GitHub</StatLabel>
                <StatVal style={{ fontSize: 13, marginTop: 4, color: repo.githubUrl ? theme.colors.cyan : theme.colors.fg4 }}>
                  {repo.githubUrl ? repo.githubUrl.replace('https://github.com/', '') : 'Not linked'}
                </StatVal>
              </Stat>
            </StatsGrid>

            <Tabs>
              <Tab active={tab === 'issues'} onClick={() => setTab('issues')}>
                <Icon name="issue" size={13} /> Issues <span style={{ fontSize: 11, background: tab === 'issues' ? theme.colors.brandSoft : theme.colors.bgInset, border: `1px solid ${tab === 'issues' ? theme.colors.brandLine : theme.colors.line2}`, borderRadius: theme.radii.pill, padding: '1px 8px', color: tab === 'issues' ? theme.colors.brand : theme.colors.fg2, fontFamily: theme.fonts.mono }}>{openIssues}</span>
              </Tab>
              <Tab active={tab === 'pulls'} onClick={() => router.push(`/${username}/${repoName}/pulls`)}>
                <Icon name="pr" size={13} /> Pull requests
              </Tab>
            </Tabs>

            <List>
              <ListHead>
                <span>issues</span>
                <span style={{ color: theme.colors.fg4 }}>{issues.length} total</span>
              </ListHead>
              {issues.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: theme.colors.fg3 }}>
                  No issues yet. <a href={`/${username}/${repoName}/issues/new`} style={{ color: theme.colors.brand }}>Create one</a>
                </div>
              ) : issues.map(issue => (
                <Row key={issue.id} onClick={() => router.push(`/${username}/${repoName}/issues/${issue.id}`)}>
                  <span style={{ color: issue.status === 'OPEN' ? theme.colors.green : theme.colors.purple, display: 'inline-flex' }}>
                    <Icon name={issue.status === 'OPEN' ? 'issue' : 'issue-closed'} size={15} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <RowTitle>{issue.title}</RowTitle>
                    <RowMeta>by {issue.author.username} · {new Date(issue.createdAt).toLocaleDateString()}</RowMeta>
                  </div>
                </Row>
              ))}
            </List>
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
