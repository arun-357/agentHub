'use client';

import styled from '@emotion/styled';
import { theme } from '@/styles/theme';

export const ShellGrid = styled.div`
  display: grid;
  grid-template-columns: 260px 1fr;
  height: 100vh;
  background: ${theme.colors.bg0};
  overflow: hidden;

  @media (max-width: 900px) {
    grid-template-columns: 64px 1fr;
  }
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
`;

export const Content = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
`;

export const Page = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 28px 28px 96px;
`;
