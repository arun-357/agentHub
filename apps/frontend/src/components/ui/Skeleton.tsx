'use client';

import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';

const shimmer = keyframes`
  0% { background-position: -400% 0; }
  100% { background-position: 400% 0; }
`;

export const SkeletonBlock = styled.div<{ h?: string; w?: string; radius?: string }>`
  height: ${({ h }) => h ?? '14px'};
  width: ${({ w }) => w ?? '100%'};
  border-radius: ${({ radius }) => radius ?? '4px'};
  background: linear-gradient(90deg, #eef0f3 25%, #f4f5f7 50%, #eef0f3 75%);
  background-size: 400% 100%;
  animation: ${shimmer} 1.6s ease-in-out infinite;
  flex-shrink: 0;
`;

export const SkeletonRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid #eaecef;
`;

export const SkeletonCard = styled.div`
  background: #fff;
  border: 1px solid #d6dade;
  border-radius: 8px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

export const SkeletonText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
`;
