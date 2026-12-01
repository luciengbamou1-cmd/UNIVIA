// E2E Test Helper Utilities - no Playwright dependencies

export interface AuthenticatedUser {
  user: { email: string; password: string };
  school: { slug: string };
}

export const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';

export async function loginAs(
  request: any,
  email: string,
  password: string
): Promise<string> {
  const response = await request.post(`${BASE_URL}/api/auth/login`, {
    data: { email, password },
  });

  if (!response.ok()) {
    const body = await response.json().catch(() => ({}));
    throw new Error(`Login failed for ${email}: ${response.status()} ${JSON.stringify(body)}`);
  }

  const cookies = response.headers()['set-cookie'] || '';
  const accessCookie = cookies.split(';').find((c: string) => c.trim().startsWith('vc_access='));
  const token = accessCookie?.split('=')[1]?.split(';')[0] || '';

  if (!token) {
    throw new Error('No access token in response');
  }

  return token;
}

export async function makeRequest(
  request: any,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  token: string,
  data?: unknown
) {
  const options: Record<string, any> = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };

  if (data && ['POST', 'PATCH', 'PUT'].includes(method)) {
    options.data = data;
  }

  const response = await request[method.toLowerCase()](path, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status(), data: body };
}

export function generateTestData(prefix: string = 'test'): { email: string; name: string } {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return {
    email: `${prefix}-${timestamp}-${random}@test.univia.local`,
    name: `${prefix} ${timestamp}`,
  };
}