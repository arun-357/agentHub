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
import { SkeletonBlock } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface BranchInfo {
  name: string;
  current: boolean;
  commit: string;
}

interface BranchesResponse {
  current: string;
  branches: BranchInfo[];
}

interface PRResponse {
  id: string;
}

// ─── Styled Components ────────────────────────────────────────────────────────

const FormTitle = styled.h1`
  font-size: 26px;
  font-weight: 600;
  margin: 0 0 6px;
  font-family: ${theme.fonts.sans};
  color: ${theme.colors.fg1};
  letter-spacing: -0.018em;
`;

const FormSubtitle = styled.p`
  color: ${theme.colors.fg3};
  font-size: 14px;
  margin: 0 0 28px;
  font-family: ${theme.fonts.sans};
`;

const Form = styled.form`
  max-width: 720px;
`;

const BranchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  background: ${theme.colors.bg2};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 14px 16px;

  @media (max-width: 480px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

const BranchSelect = styled.select`
  height: 36px;
  padding: 0 10px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.mono};
  font-size: 13px;
  outline: none;
  cursor: pointer;
  min-width: 180px;

  &:focus { border-color: ${theme.colors.brand}; box-shadow: ${theme.shadows.focus}; }
`;

const BranchLabel = styled.span`
  font-size: 13px;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
  white-space: nowrap;
`;

const Arrow = styled.span`
  color: ${theme.colors.fg4};
  font-size: 16px;
  flex-shrink: 0;
`;

const BaseBranchPill = styled.span`
  font-family: ${theme.fonts.mono};
  font-size: 13px;
  background: ${theme.colors.cyanSoft};
  border: 1px solid #b6e3ff;
  border-radius: ${theme.radii.pill};
  padding: 4px 12px;
  color: ${theme.colors.cyan};
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const Field = styled.div`
  margin-bottom: 20px;
`;

const Label = styled.label`
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: ${theme.colors.fg1};
  margin-bottom: 6px;
  font-family: ${theme.fonts.sans};
`;

const Required = styled.span`
  color: ${theme.colors.red};
  font-weight: 400;
  margin-left: 2px;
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
  transition: border-color ${theme.transitions.base}, box-shadow ${theme.transitions.base};

  &:focus { border-color: ${theme.colors.brand}; box-shadow: ${theme.shadows.focus}; }
  &::placeholder { color: ${theme.colors.fg4}; }
`;

const Textarea = styled.textarea`
  width: 100%;
  min-height: 120px;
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

const ErrorText = styled.p`
  font-size: 13px;
  color: ${theme.colors.red};
  margin: 0 0 12px;
  font-family: ${theme.fonts.sans};
`;

const FormActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 24px;
`;

const NoBranchMsg = styled.div`
  padding: 24px;
  background: ${theme.colors.amberSoft};
  border: 1px solid #f0d68a;
  border-radius: ${theme.radii.lg};
  font-size: 14px;
  color: ${theme.colors.amber};
  font-family: ${theme.fonts.sans};
  margin-bottom: 20px;
`;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NewPRPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();

  const username = params.username as string;
  const repoName = params.repoName as string;

  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [branchName, setBranchName] = useState('');
  const [baseBranch] = useState('main');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<BranchesResponse>(`/repositories/${repoName}/branches`)
        .then(res => {
          // Exclude the base branch (main) from the "merge from" list
          const feature = res.branches.filter(b => b.name !== baseBranch);
          setBranches(feature);
          if (feature.length > 0) setBranchName(feature[0].name);
        })
        .catch(console.error);
    }
  }, [user, loading, router, repoName, baseBranch]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!branchName) { setError('Select a branch to merge.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const pr = await api.post<PRResponse>(`/repositories/${repoName}/pulls`, {
        title,
        body: body || undefined,
        branchName,
        baseBranch,
      });
      router.push(`/${username}/${repoName}/pulls/${pr.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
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
            { label: 'pulls', href: `/${username}/${repoName}` },
            { label: 'new', current: true },
          ]}
        />
        <Content><Page>{children}</Page></Content>
      </Main>
    </ShellGrid>
  );

  if (loading) return shell(<SkeletonBlock h="200px" />);

  return (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'pulls', href: `/${username}/${repoName}` },
            { label: 'new', current: true },
          ]}
        />
        <Content>
          <Page>
            <FormTitle>Open a pull request</FormTitle>
            <FormSubtitle>
              Merge a feature branch into <code>{baseBranch}</code> and review the changes.
            </FormSubtitle>

            {/* Branch selector */}
            <BranchRow>
              <BranchLabel>Merge</BranchLabel>
              {branches.length === 0 ? (
                <span style={{ fontFamily: theme.fonts.mono, fontSize: 13, color: theme.colors.fg3 }}>
                  No branches — create a branch first
                </span>
              ) : (
                <BranchSelect value={branchName} onChange={e => setBranchName(e.target.value)}>
                  {branches.map(b => (
                    <option key={b.name} value={b.name}>{b.name}</option>
                  ))}
                </BranchSelect>
              )}
              <Arrow>→</Arrow>
              <BaseBranchPill>
                <Icon name="branch" size={12} />{baseBranch}
              </BaseBranchPill>
            </BranchRow>

            {branches.length === 0 ? (
              <NoBranchMsg>
                <strong>No feature branches found.</strong> Create a branch (e.g. <code>feature/my-change</code>)
                and make at least one commit before opening a pull request.
              </NoBranchMsg>
            ) : (
              <Form onSubmit={handleSubmit}>
                <Field>
                  <Label htmlFor="title">
                    Title<Required>*</Required>
                  </Label>
                  <Input
                    id="title"
                    placeholder="Short description of the change"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                    autoFocus
                  />
                </Field>

                <Field>
                  <Label htmlFor="body">Description</Label>
                  <Textarea
                    id="body"
                    placeholder="What does this PR do? Include context, screenshots, or test instructions."
                    value={body}
                    onChange={e => setBody(e.target.value)}
                  />
                </Field>

                {error && <ErrorText>{error}</ErrorText>}

                <FormActions>
                  <Button variant="primary" disabled={submitting}>
                    <Icon name="git-pull-request" size={13} />
                    {submitting ? 'Creating…' : 'Create pull request'}
                  </Button>
                  <Button variant="ghost" type="button" onClick={() => router.push(`/${username}/${repoName}`)}>
                    Cancel
                  </Button>
                </FormActions>
              </Form>
            )}
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
