'use client';

import styled from '@emotion/styled';
import { theme } from '@/styles/theme';

type Variant = 'default' | 'primary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  variant?: Variant;
  size?: Size;
}

export const Button = styled.button<ButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: ${({ size }) => size === 'sm' ? '28px' : size === 'lg' ? '38px' : '32px'};
  padding: ${({ size }) => size === 'sm' ? '0 10px' : size === 'lg' ? '0 16px' : '0 13px'};
  border-radius: ${theme.radii.md};
  font-family: ${theme.fonts.sans};
  font-size: ${({ size }) => size === 'sm' ? '12px' : size === 'lg' ? '14px' : '13px'};
  font-weight: 500;
  border: 1px solid ${theme.colors.line2};
  cursor: pointer;
  white-space: nowrap;
  transition: background ${theme.transitions.base}, border-color ${theme.transitions.base};

  ${({ variant }) => {
    if (variant === 'primary') return `
      background: ${theme.colors.brand};
      border-color: ${theme.colors.brandHover};
      color: ${theme.colors.brandInk};
      box-shadow: 0 1px 0 rgba(255,255,255,0.18) inset, 0 1px 2px rgba(15,20,25,0.10);
      &:hover { background: ${theme.colors.brandHover}; }
    `;
    if (variant === 'ghost') return `
      background: transparent;
      border-color: transparent;
      color: ${theme.colors.fg2};
      box-shadow: none;
      &:hover { background: ${theme.colors.bg3}; color: ${theme.colors.fg1}; }
    `;
    if (variant === 'danger') return `
      color: ${theme.colors.red};
      border-color: #f3b8be;
      background: #fff5f6;
      &:hover { background: #ffe1e3; border-color: ${theme.colors.red}; }
    `;
    return `
      background: ${theme.colors.bg1};
      color: ${theme.colors.fg1};
      box-shadow: ${theme.shadows.sm};
      &:hover { background: ${theme.colors.bg2}; border-color: ${theme.colors.lineFocus}; }
    `;
  }}

  &:disabled { opacity: 0.4; cursor: not-allowed; }
  &:active { transform: translateY(0.5px); }
`;

Button.defaultProps = { variant: 'default', size: 'md' };
