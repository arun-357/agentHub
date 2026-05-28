'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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

interface Repository {
  id: string;
  name: string;
  description: string | null;
  visibility: 'PUBLIC' | 'PRIVATE';
  cloneStatus: 'NOT_CONNECTED' | 'CLONING' | 'READY' | 'FAILED';
  githubUrl: string | null;
  createdAt: string;
  owner: { id: string; username: string; email: string };
}

const PageHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
`;

const PageTitle = styled.h1`
  font-family: ${theme.fonts.sans};
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  margin: 0 0 6px;
`;

const PageSub = styled.p`
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  color: ${theme.colors.fg3};
  margin: 0;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const RepoCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  cursor: pointer;
  transition: border-color ${theme.transitions.base}, box-shadow ${theme.transitions.base};
  box-shadow: ${theme.shadows.sm};

  &:hover {
    border-color: ${theme.colors.brandLine};
    box-shadow: ${theme.shadows.md};
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const RepoName = styled.div`
  font-family: ${theme.fonts.sans};
  color: ${theme.colors.brand};
  font-weight: 600;
  font-size: 15px;
`;

const Owner = styled.span`
  color: ${theme.colors.fg3};
  font-weight: 500;
`;

const Desc = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  line-height: 1.55;
`;

const Stats = styled.div`
  display: flex;
  gap: 14px;
  font-family: ${theme.fonts.sans};
  font-size: 12px;
  color: ${theme.colors.fg3};
  align-items: center;
  flex-wrap: wrap;
`;

const StatusDot = styled.span<{ status: string }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 500;
  color: ${({ status }) =>
    status === 'READY' ? theme.colors.green :
    status === 'CLONING' ? theme.colors.cyan :
    status === 'FAILED' ? theme.colors.red :
    theme.colors.fg4};

  &::before {
    content: '';
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: currentColor;
  }
`;

const Empty = styled.div`
  padding: 80px 30px;
  text-align: center;
  color: ${theme.colors.fg3};
  font-size: 14px;
`;

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [repos, setRepos] = useState<Repository[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      api.get<Repository[]>('/repositories')
        .then(setRepos)
        .catch(console.error)
        .finally(() => setFetching(false));
    }
  }, [user, loading, router]);

  if (loading || fetching) return null;

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[{ label: 'repositories', current: true }]}
          onNewIssue={() => router.push('/dashboard')}
        />
        <Content>
          <Page>
            <PageHead>
              <div>
                <PageTitle>Repositories</PageTitle>
                <PageSub>
                  {repos.length} {repos.length === 1 ? 'repository' : 'repositories'}
                  {repos.filter(r => r.cloneStatus === 'READY').length > 0 &&
                    ` · ${repos.filter(r => r.cloneStatus === 'READY').length} connected`}
                </PageSub>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="ghost"><Icon name="search" size={12} /> Find a repo</Button>
                <Button onClick={() => router.push('/dashboard/new')}>
                  <Icon name="plus" size={12} /> New repository
                </Button>
              </div>
            </PageHead>

            {repos.length === 0 ? (
              <Empty>
                <p>No repositories yet.</p>
                <Button variant="primary" style={{ marginTop: 16 }} onClick={() => router.push('/dashboard/new')}>
                  <Icon name="plus" size={12} /> Create your first repository
                </Button>
              </Empty>
            ) : (
              <Grid>
                {repos.map(repo => (
                  <RepoCard
                    key={repo.id}
                    onClick={() => router.push(`/${repo.owner.username}/${repo.name}`)}
                  >
                    <CardTop>
                      <RepoName>
                        <Owner>{repo.owner.username}/</Owner>{repo.name}
                      </RepoName>
                      <StatusDot status={repo.cloneStatus}>
                        {repo.cloneStatus === 'READY' ? 'connected' :
                         repo.cloneStatus === 'CLONING' ? 'cloning…' :
                         repo.cloneStatus === 'FAILED' ? 'failed' :
                         'not connected'}
                      </StatusDot>
                    </CardTop>
                    <Desc>{repo.description || 'No description'}</Desc>
                    <Stats>
                      <span style={{ textTransform: 'capitalize', fontSize: 11 }}>
                        {repo.visibility.toLowerCase()}
                      </span>
                      {repo.githubUrl && (
                        <span style={{ color: theme.colors.brand }}>
                          <Icon name="link" size={11} /> {repo.githubUrl.replace('https://github.com/', '')}
                        </span>
                      )}
                      <span style={{ marginLeft: 'auto' }}>
                        {new Date(repo.createdAt).toLocaleDateString()}
                      </span>
                    </Stats>
                  </RepoCard>
                ))}
              </Grid>
            )}
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
