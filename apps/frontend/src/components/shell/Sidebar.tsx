'use client';

import { useEffect, useState } from 'react';
import styled from '@emotion/styled';
import { useRouter, usePathname } from 'next/navigation';
import { theme } from '@/styles/theme';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface Repo {
  id: string;
  name: string;
  owner: { username: string };
}

const SidebarRoot = styled.aside`
  background: ${theme.colors.bg1};
  border-right: 1px solid ${theme.colors.line1};
  display: flex;
  flex-direction: column;
  overflow: hidden;

  @media (max-width: ${theme.bp.tablet}) {
    display: none;
  }
`;

const Logo = styled.div`
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 18px;
  border-bottom: 1px solid ${theme.colors.line1};
  font-family: ${theme.fonts.sans};
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  gap: 10px;
`;

const LogoMark = styled.span`
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: linear-gradient(135deg, ${theme.colors.brandPress} 0%, ${theme.colors.brandTint} 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
`;

const LogoVersion = styled.span`
  color: ${theme.colors.fg4};
  font-size: 11px;
  margin-left: auto;
  font-weight: 500;
  font-family: ${theme.fonts.mono};
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.sm};
  padding: 1px 5px;
`;

const Section = styled.div`
  padding: 16px 14px 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Eyebrow = styled.span`
  font-family: ${theme.fonts.sans};
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  font-weight: 600;
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0 8px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  overflow-y: auto;
`;

const Item = styled.li<{ active?: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: ${theme.radii.md};
  cursor: pointer;
  color: ${({ active }) => active ? theme.colors.brandPress : theme.colors.fg2};
  background: ${({ active }) => active ? theme.colors.brandSoft : 'transparent'};
  font-family: ${theme.fonts.sans};
  font-size: 13.5px;
  font-weight: 500;
  border: 1px solid transparent;
  transition: background ${theme.transitions.base};

  &:hover {
    background: ${({ active }) => active ? theme.colors.brandSoft : theme.colors.bg3};
    color: ${({ active }) => active ? theme.colors.brandPress : theme.colors.fg1};
  }

  .icon { color: ${({ active }) => active ? theme.colors.brand : theme.colors.fg3}; flex-shrink: 0; display: inline-flex; }
  .label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
`;

const Divider = styled.div`
  height: 1px;
  background: ${theme.colors.line1};
  margin: 12px 14px;
`;

const Footer = styled.div`
  margin-top: auto;
  border-top: 1px solid ${theme.colors.line1};
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: ${theme.fonts.sans};
  font-size: 13px;
  color: ${theme.colors.fg1};
  font-weight: 500;
`;

const Avatar = styled.span`
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffd9c2 0%, #ff9b6f 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #6b2a0a;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
`;

const OnlineStatus = styled.span`
  margin-left: auto;
  color: ${theme.colors.fg3};
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &::before {
    content: '';
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: ${theme.colors.green};
  }
`;

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const [repos, setRepos] = useState<Repo[]>([]);

  useEffect(() => {
    if (user) {
      api.get<Repo[]>('/repositories').then(setRepos).catch(() => {});
    }
  }, [user]);

  const initials = user?.username?.slice(0, 2).toUpperCase() ?? '??';

  return (
    <SidebarRoot>
      <Logo>
        <LogoMark>a</LogoMark>
        <span><span style={{ color: theme.colors.brand }}>agent</span>Hub</span>
        <LogoVersion>v0.1</LogoVersion>
      </Logo>

      <Section><Eyebrow>Workspace</Eyebrow></Section>
      <List>
        <Item active={pathname === '/inbox'} onClick={() => router.push('/inbox')}>
          <span className="icon"><Icon name="inbox" size={15} /></span>
          <span className="label">Agent Activity</span>
        </Item>
        <Item active={pathname === '/dashboard'} onClick={() => router.push('/dashboard')}>
          <span className="icon"><Icon name="book" size={15} /></span>
          <span className="label">All repositories</span>
        </Item>
      </List>

      <Divider />

      <Section>
        <Eyebrow>Pinned</Eyebrow>
        <span
          style={{ fontSize: 16, color: theme.colors.fg3, cursor: 'pointer', lineHeight: 1 }}
          onClick={() => router.push('/dashboard/new')}
          title="New repository"
        >
          +
        </span>
      </Section>
      <List style={{ flex: 1 }}>
        {repos.map((repo) => {
          const repoPath = `/${repo.owner.username}/${repo.name}`;
          const active = pathname === repoPath || pathname.startsWith(repoPath + '/');
          return (
            <Item key={repo.id} active={active} onClick={() => router.push(repoPath)}>
              <span className="icon"><Icon name="book" size={15} /></span>
              <span className="label">{repo.name}</span>
            </Item>
          );
        })}
        {repos.length === 0 && (
          <li style={{ padding: '8px 10px', fontSize: 12, color: theme.colors.fg4, fontFamily: theme.fonts.sans }}>
            No repositories yet
          </li>
        )}
      </List>

      <Footer>
        <Avatar>{initials}</Avatar>
        <span>{user?.username ?? 'guest'}</span>
        <OnlineStatus>online</OnlineStatus>
      </Footer>
    </SidebarRoot>
  );
}
