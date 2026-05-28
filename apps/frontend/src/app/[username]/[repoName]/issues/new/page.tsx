'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';

const Field = styled.div`margin-bottom: 16px;`;

const Label = styled.label`
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: ${theme.colors.fg2};
  margin-bottom: 6px;
`;

const Input = styled.input`
  width: 100%;
  height: 36px;
  padding: 0 12px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  outline: none;
  &:focus { border-color: ${theme.colors.brand}; box-shadow: ${theme.shadows.focus}; }
  &::placeholder { color: ${theme.colors.fg4}; }
`;

const Textarea = styled.textarea`
  width: 100%;
  min-height: 160px;
  padding: 10px 12px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  outline: none;
  resize: vertical;
  &:focus { border-color: ${theme.colors.brand}; box-shadow: ${theme.shadows.focus}; }
  &::placeholder { color: ${theme.colors.fg4}; }
`;

export default function NewIssuePage() {
  const router = useRouter();
  const params = useParams();
  const username = params.username as string;
  const repoName = params.repoName as string;

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const issue = await api.post<{ id: string }>(`/repositories/${repoName}/issues`, { title, body });
      router.push(`/${username}/${repoName}/issues/${issue.id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'issues', href: `/${username}/${repoName}` },
            { label: 'new', current: true },
          ]}
        />
        <Content>
          <Page>
            <h1 style={{ fontSize: 26, fontWeight: 600, marginBottom: 24 }}>New issue</h1>
            <form onSubmit={handleSubmit} style={{ maxWidth: 720 }}>
              <Field>
                <Label>Title</Label>
                <Input placeholder="Short, descriptive title" value={title} onChange={e => setTitle(e.target.value)} required />
              </Field>
              <Field>
                <Label>Description</Label>
                <Textarea placeholder="What needs to be done? Include context, expected behaviour, and any relevant details." value={body} onChange={e => setBody(e.target.value)} />
              </Field>
              {error && <p style={{ color: theme.colors.red, fontSize: 13, marginBottom: 12 }}>{error}</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="primary" disabled={loading}>{loading ? 'Creating…' : 'Create issue'}</Button>
                <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
              </div>
            </form>
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
