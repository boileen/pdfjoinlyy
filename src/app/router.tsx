export const ROUTES = {
  HOME: '/',
  MERGE: '/merge-pdf',
  SPLIT: '/split-pdf',
  TOOLS: '/tools',
  tool: (id: string) => `/tools/${id}`,
} as const;
