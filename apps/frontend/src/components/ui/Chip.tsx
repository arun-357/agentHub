'use client';

import styled from '@emotion/styled';
import { theme } from '@/styles/theme';

type ChipVariant = 'open' | 'closed' | 'merged' | 'draft' | 'awaiting' | 'running';

interface ChipProps { variant: ChipVariant; }

const chipStyles: Record<ChipVariant, string> = {
  open:     `color: ${theme.colors.green};  background: ${theme.colors.greenSoft};  border-color: #b4e5c1;`,
  closed:   `color: ${theme.colors.red};    background: ${theme.colors.redSoft};    border-color: #f3b8be;`,
  merged:   `color: ${theme.colors.purple}; background: ${theme.colors.purpleSoft}; border-color: #e0ccff;`,
  draft:    `color: ${theme.colors.fg3};    background: ${theme.colors.bgInset};    border-color: ${theme.colors.line2};`,
  awaiting: `color: ${theme.colors.amber};  background: ${theme.colors.amberSoft};  border-color: #f0d68a;`,
  running:  `color: ${theme.colors.cyan};   background: ${theme.colors.cyanSoft};   border-color: #b6e3ff;`,
};

const ChipRoot = styled.span<ChipProps>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 9px;
  border-radius: ${theme.radii.pill};
  font-family: ${theme.fonts.sans};
  font-size: 11.5px;
  font-weight: 500;
  border: 1px solid transparent;
  white-space: nowrap;
  user-select: none;
  ${({ variant }) => chipStyles[variant]}
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
`;

export function Chip({ variant, children }: ChipProps & { children: React.ReactNode }) {
  return (
    <ChipRoot variant={variant}>
      <Dot />
      {children}
    </ChipRoot>
  );
}
