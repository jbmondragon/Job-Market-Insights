import { getAuth } from '@/lib/auth/server';

// Passes sign-in requests on to Neon Auth, so its cookies belong to this site.
const handle = (method: 'GET' | 'POST') =>
  async (request: Request, context: { params: Promise<{ path: string[] }> }) => {
    const auth = getAuth();
    if (!auth) return Response.json({ message: 'Sign-in is not set up' }, { status: 503 });
    return auth.handler()[method](request, context);
  };

export const GET = handle('GET');
export const POST = handle('POST');
