'use client';

import styled from '@emotion/styled';
import { useRouter } from 'next/navigation';
import { theme } from '@/styles/theme';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';

const TopbarRoot = styled.div`
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 22px;
  border-bottom: 1px solid ${theme.colors.line1};
  background: ${theme.colors.bg1};
  gap: 14px;
  flex-shrink: 0;
`;

const Path = styled.div`
  font-family: ${theme.fonts.sans};
  font-size: 13px;
  color: ${theme.colors.fg3};
  display: flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  font-weight: 500;
`;

const Sep = styled.span`
  color: ${theme.colors.fg4};
`;

const Seg = styled.span<{ current?: boolean }>`
  color: ${({ current }) => current ? theme.colors.fg1 : theme.colors.fg2};
  font-weight: ${({ current }) => current ? '600' : '500'};
`;

const Spacer = styled.div`
  flex: 1;
`;

const Pill = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 12px;
  border-radius: ${theme.radii.md};
  border: 1px solid ${theme.colors.line2};
  background: ${theme.colors.bg1};
  color: ${theme.colors.fg2};
  font-family: ${theme.fonts.sans};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;

  &:hover { background: ${theme.colors.bg2}; border-color: ${theme.colors.lineFocus}; }
`;

const Kbd = styled.span`
  font-size: 10px;
  color: ${theme.colors.fg3};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.sm};
  padding: 1px 5px;
  background: ${theme.colors.bgInset};
  font-family: ${theme.fonts.mono};
  font-weight: 500;
`;

interface TopbarProps {
  segments: { label: string; href?: string; current?: boolean }[];
  onNewIssue?: () => void;
}

export function Topbar({ segments, onNewIssue }: TopbarProps) {
  const router = useRouter();

  return (
    <TopbarRoot>
      <Path>
        {segments.map((seg, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {i > 0 && <Sep>/</Sep>}
            <Seg
              current={seg.current}
              onClick={seg.href ? () => router.push(seg.href!) : undefined}
              style={seg.href ? { cursor: 'pointer' } : undefined}
            >
              {seg.label}
            </Seg>
          </span>
        ))}
      </Path>
      <Spacer />
      <Pill>
        <Icon name="search" size={12} />
        <span style={{ color: theme.colors.fg3 }}>search</span>
        <Kbd>⌘ K</Kbd>
      </Pill>
      <Pill>
        <Icon name="alert" size={12} />
        <span>0</span>
      </Pill>
      <Button variant="primary" size="sm" onClick={onNewIssue}>
        <Icon name="plus" size={12} /> New issue
      </Button>
    </TopbarRoot>
  );
}
