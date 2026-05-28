'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface PR {
  id: string;
  title: string;
  status: string;
  branchName: string;
  createdAt: string;
  author: { username: string };
}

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
  text-transform: uppercase;
  letter-spacing: 0.04em;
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

  &:last-child { border-bottom: none; }
  &:hover { background: ${theme.colors.bg2}; }
`;

export default function PullsPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const [prs, setPrs] = useState<PR[]>([]);

  const username = params.username as string;
  const repoName = params.repoName as string;

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<PR[]>(`/repositories/${repoName}/pulls`).then(setPrs).catch(console.error);
    }
  }, [user, loading, router, repoName]);

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'pulls', current: true },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content>
          <Page>
            <h1 style={{ fontSize: 26, fontWeight: 600, marginBottom: 24 }}>Pull requests</h1>
            <List>
              <ListHead><span>pulls</span><span style={{ color: theme.colors.fg4 }}>{prs.length} total</span></ListHead>
              {prs.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: theme.colors.fg3 }}>No pull requests yet.</div>
              ) : prs.map(pr => (
                <Row key={pr.id} onClick={() => router.push(`/${username}/${repoName}/pulls/${pr.id}`)}>
                  <span style={{ color: pr.status === 'MERGED' ? theme.colors.purple : theme.colors.green, display: 'inline-flex' }}>
                    <Icon name={pr.status === 'MERGED' ? 'pr-merged' : 'pr'} size={15} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: theme.colors.fg1 }}>{pr.title}</div>
                    <div style={{ fontSize: 12, color: theme.colors.fg3, marginTop: 3 }}>
                      {pr.branchName} · by {pr.author.username} · {new Date(pr.createdAt).toLocaleDateString()}
                    </div>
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
