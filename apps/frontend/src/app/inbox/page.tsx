'use client';

import { useRouter } from 'next/navigation';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';

const Empty = styled.div`
  padding: 80px 30px;
  text-align: center;
  color: ${theme.colors.fg3};
  font-size: 14px;
`;

export default function InboxPage() {
  const router = useRouter();
  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar segments={[{ label: 'agent' }, { label: 'inbox', current: true }]} onNewIssue={() => router.push('/dashboard')} />
        <Content>
          <Page>
            <h1 style={{ fontFamily: theme.fonts.sans, fontSize: 26, fontWeight: 600, marginBottom: 8 }}>Agent inbox</h1>
            <p style={{ color: theme.colors.fg3, fontSize: 14, marginBottom: 24 }}>Pending approvals across your repositories</p>
            <Empty>No pending approvals. Assign an issue to an agent to get started.</Empty>
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
