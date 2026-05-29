'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock, SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface Repository {
  id: string;
  name: string;
  description: string | null;
  visibility: 'PUBLIC' | 'PRIVATE';
  createdAt: string;
  owner: { id: string; username: string; email: string };
}

// ─── Styled Components ────────────────────────────────────────────────────────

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

const HeadActions = styled.div`
  display: flex;
  gap: 8px;
  flex-shrink: 0;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;

  @media (max-width: ${theme.bp.tablet}) {
    grid-template-columns: 1fr;
    gap: 12px;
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
  transition:
    border-color ${theme.transitions.base},
    box-shadow ${theme.transitions.base};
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
  font-weight: 600;
  font-size: 15px;
  color: ${theme.colors.brand};
`;

const OwnerPrefix = styled.span`
  color: ${theme.colors.fg3};
  font-weight: 500;
`;

const RepoDesc = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  line-height: 1.55;
`;

const RepoMeta = styled.div`
  display: flex;
  gap: 14px;
  font-family: ${theme.fonts.sans};
  font-size: 12px;
  color: ${theme.colors.fg3};
  align-items: center;
  flex-wrap: wrap;
`;

const VisibilityBadge = styled.span`
  text-transform: capitalize;
  font-size: 11px;
  font-weight: 500;
`;

const EmptyState = styled.div`
  padding: 80px 30px;
  text-align: center;
  color: ${theme.colors.fg3};
  font-size: 14px;
  font-family: ${theme.fonts.sans};
`;

const EmptyTitle = styled.p`
  font-size: 16px;
  font-weight: 600;
  color: ${theme.colors.fg2};
  margin: 0 0 8px;
`;

const EmptyActions = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 20px;
`;

function DashboardSkeleton() {
  return (
    <Grid>
      {[1, 2, 3, 4].map(i => (
        <SkeletonCard key={i}>
          <SkeletonBlock h="18px" w="60%" />
          <SkeletonBlock h="13px" w="85%" />
          <SkeletonBlock h="13px" w="40%" />
        </SkeletonCard>
      ))}
    </Grid>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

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
      api
        .get<Repository[]>('/repositories')
        .then(setRepos)
        .catch(console.error)
        .finally(() => setFetching(false));
    }
  }, [user, loading, router]);

  const shell = (children: React.ReactNode) => (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar segments={[{ label: 'repositories', current: true }]} />
        <Content>
          <Page>
            <PageHead>
              <div>
                <PageTitle>Repositories</PageTitle>
                <PageSub>
                  {fetching
                    ? 'Loading…'
                    : `${repos.length} ${repos.length === 1 ? 'repository' : 'repositories'}`}
                </PageSub>
              </div>
              <HeadActions>
                <Button onClick={() => router.push('/dashboard/new')}>
                  <Icon name="plus" size={12} /> New repository
                </Button>
              </HeadActions>
            </PageHead>
            {children}
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );

  if (loading || fetching) return shell(<DashboardSkeleton />);

  if (repos.length === 0) {
    return shell(
      <EmptyState>
        <EmptyTitle>No repositories yet</EmptyTitle>
        <p>Create your first repository to start building with AI agents.</p>
        <EmptyActions>
          <Button
            variant="primary"
            onClick={() => router.push('/dashboard/new')}
          >
            <Icon name="plus" size={12} /> Create repository
          </Button>
        </EmptyActions>
      </EmptyState>
    );
  }

  return shell(
    <Grid>
      {repos.map(repo => (
        <RepoCard
          key={repo.id}
          onClick={() => router.push(`/${repo.owner.username}/${repo.name}`)}
        >
          <CardTop>
            <RepoName>
              <OwnerPrefix>{repo.owner.username}/</OwnerPrefix>
              {repo.name}
            </RepoName>
            <VisibilityBadge>{repo.visibility.toLowerCase()}</VisibilityBadge>
          </CardTop>
          <RepoDesc>{repo.description || 'No description'}</RepoDesc>
          <RepoMeta>
            <span>{new Date(repo.createdAt).toLocaleDateString()}</span>
          </RepoMeta>
        </RepoCard>
      ))}
    </Grid>
  );
}
