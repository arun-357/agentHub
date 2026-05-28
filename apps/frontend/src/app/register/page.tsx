'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth-context';

const PageWrap = styled.div`
  min-height: 100vh;
  background: ${theme.colors.bg0};
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ${theme.fonts.sans};
`;

const Card = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.xl};
  padding: 36px 40px;
  width: 100%;
  max-width: 400px;
  box-shadow: ${theme.shadows.md};
`;

const LogoRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 28px;
`;

const LogoMark = styled.span`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(
    135deg,
    ${theme.colors.brandPress} 0%,
    ${theme.colors.brandTint} 100%
  );
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
`;

const Title = styled.h1`
  font-size: 22px;
  font-weight: 600;
  color: ${theme.colors.fg1};
  margin-bottom: 6px;
`;

const Sub = styled.p`
  font-size: 14px;
  color: ${theme.colors.fg3};
  margin-bottom: 24px;
`;

const Field = styled.div`
  margin-bottom: 16px;
`;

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
  transition:
    border-color ${theme.transitions.base},
    box-shadow ${theme.transitions.base};

  &:focus {
    border-color: ${theme.colors.brand};
    box-shadow: ${theme.shadows.focus};
  }

  &::placeholder {
    color: ${theme.colors.fg4};
  }
`;

const Error = styled.p`
  font-size: 13px;
  color: ${theme.colors.red};
  margin-top: 12px;
`;

const Footer = styled.p`
  text-align: center;
  font-size: 13px;
  color: ${theme.colors.fg3};
  margin-top: 20px;

  a {
    color: ${theme.colors.brand};
    font-weight: 500;
  }
`;

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, email, password);
      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageWrap>
      <Card>
        <LogoRow>
          <LogoMark>a</LogoMark>
          <span
            style={{ fontSize: 20, fontWeight: 700, color: theme.colors.fg1 }}
          >
            <span style={{ color: theme.colors.brand }}>agent</span>Hub
          </span>
        </LogoRow>
        <Title>Create account</Title>
        <Sub>Join AgentHub and start building with AI agents.</Sub>

        <form onSubmit={handleSubmit}>
          <Field>
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              type="text"
              placeholder="yourusername"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Min. 8 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </Field>

          {error && <Error>{error}</Error>}

          <Button
            variant="primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <Footer>
          Already have an account? <Link href="/login">Sign in</Link>
        </Footer>
      </Card>
    </PageWrap>
  );
}
