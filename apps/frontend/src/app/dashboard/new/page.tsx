'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/api';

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
  max-width: 640px;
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

const Hint = styled.p`
  font-size: 12px;
  color: ${theme.colors.fg3};
  margin: 4px 0 0;
  font-family: ${theme.fonts.sans};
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
  min-height: 80px;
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

const RadioGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const RadioOption = styled.label`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  cursor: pointer;
  transition: border-color ${theme.transitions.base}, background ${theme.transitions.base};

  &:has(input:checked) { border-color: ${theme.colors.brand}; background: ${theme.colors.brandSoft}; }
  &:hover { border-color: ${theme.colors.lineFocus}; }
`;

const RadioLabel = styled.div`
  font-weight: 600;
  font-size: 13px;
  font-family: ${theme.fonts.sans};
  color: ${theme.colors.fg1};
`;

const RadioHint = styled.div`
  font-size: 12px;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
  margin-top: 2px;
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

// ─── Types ────────────────────────────────────────────────────────────────────

interface CreateResult {
  id: string;
  name: string;
  owner: { username: string };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NewRepoPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const repo = await api.post<CreateResult>('/repositories', {
        name,
        description: description || undefined,
        visibility,
      });
      router.push(`/${repo.owner.username}/${repo.name}`);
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
            { label: 'repositories', href: '/dashboard' },
            { label: 'new', current: true },
          ]}
        />
        <Content>
          <Page>
            <FormTitle>New repository</FormTitle>
            <FormSubtitle>Create a repository and upload or create files to get started.</FormSubtitle>

            <Form onSubmit={handleSubmit}>
              <Field>
                <Label htmlFor="name">
                  Repository name<Required>*</Required>
                </Label>
                <Input
                  id="name"
                  placeholder="my-project"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  pattern="[a-zA-Z0-9_-]+"
                  required
                />
                <Hint>Only letters, numbers, hyphens and underscores.</Hint>
              </Field>

              <Field>
                <Label htmlFor="desc">Description</Label>
                <Textarea
                  id="desc"
                  placeholder="What is this project about?"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </Field>

              <Field>
                <Label>Visibility</Label>
                <RadioGroup>
                  <RadioOption>
                    <input
                      type="radio"
                      name="visibility"
                      value="PUBLIC"
                      checked={visibility === 'PUBLIC'}
                      onChange={() => setVisibility('PUBLIC')}
                    />
                    <div>
                      <RadioLabel>Public</RadioLabel>
                      <RadioHint>Anyone can see this repository.</RadioHint>
                    </div>
                  </RadioOption>
                  <RadioOption>
                    <input
                      type="radio"
                      name="visibility"
                      value="PRIVATE"
                      checked={visibility === 'PRIVATE'}
                      onChange={() => setVisibility('PRIVATE')}
                    />
                    <div>
                      <RadioLabel>Private</RadioLabel>
                      <RadioHint>Only you can see this repository.</RadioHint>
                    </div>
                  </RadioOption>
                </RadioGroup>
              </Field>

              {error && <ErrorText>{error}</ErrorText>}

              <FormActions>
                <Button variant="primary" disabled={loading}>
                  <Icon name="plus" size={13} />
                  {loading ? 'Creating…' : 'Create repository'}
                </Button>
                <Button variant="ghost" type="button" onClick={() => router.push('/dashboard')}>
                  Cancel
                </Button>
              </FormActions>
            </Form>
          </Page>
        </Content>
      </Main>
    </ShellGrid>
  );
}
