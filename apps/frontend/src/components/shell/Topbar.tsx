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

  @media (max-width: ${theme.bp.mobile}) {
    padding: 0 14px;
    gap: 10px;
  }
`;

const Path = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  flex: 1;
  min-width: 0;
`;

const Sep = styled.span`
  color: ${theme.colors.fg4};
  font-size: 16px;
  font-weight: 300;
  line-height: 1;
  padding: 0 2px;
  flex-shrink: 0;
`;

const SegWrapper = styled.span<{ hiddenOnMobile?: boolean }>`
  display: inline-flex;
  align-items: center;
  min-width: 0;

  @media (max-width: ${theme.bp.mobile}) {
    display: ${({ hiddenOnMobile }) => hiddenOnMobile ? 'none' : 'inline-flex'};
  }
`;

const Seg = styled.span<{ current?: boolean; clickable?: boolean }>`
  font-family: ${theme.fonts.sans};
  font-size: 13px;
  color: ${({ current }) => current ? theme.colors.fg1 : theme.colors.fg3};
  font-weight: ${({ current }) => current ? '600' : '500'};
  cursor: ${({ clickable }) => clickable ? 'pointer' : 'default'};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;

  &:hover {
    color: ${({ clickable }) => clickable ? theme.colors.fg1 : 'inherit'};
  }

  @media (max-width: ${theme.bp.mobile}) {
    max-width: 140px;
  }
`;

interface TopbarSegment {
  label: string;
  href?: string;
  current?: boolean;
}

interface TopbarProps {
  segments: TopbarSegment[];
  onNewIssue?: () => void;
}

export function Topbar({ segments, onNewIssue }: TopbarProps) {
  const router = useRouter();

  return (
    <TopbarRoot>
      <Path>
        {segments.map((seg, i) => {
          // On mobile, show only first and last segments when there are 3+
          const hiddenOnMobile = segments.length >= 3 && i > 0 && !seg.current && i < segments.length - 1;
          return (
            <SegWrapper key={i} hiddenOnMobile={hiddenOnMobile}>
              {i > 0 && <Sep>/</Sep>}
              <Seg
                current={seg.current}
                clickable={!!seg.href}
                onClick={seg.href ? () => router.push(seg.href!) : undefined}
              >
                {seg.label}
              </Seg>
            </SegWrapper>
          );
        })}
      </Path>

      {onNewIssue && (
        <Button variant="primary" size="sm" onClick={onNewIssue}>
          <Icon name="plus" size={12} />
          <span style={{ display: 'none' }} className="hide-on-mobile" />
          <span> New issue</span>
        </Button>
      )}
    </TopbarRoot>
  );
}
