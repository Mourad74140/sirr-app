import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Ce middleware tourne sur chaque requête. Il rafraîchit la session Supabase
// et bloque l'accès à /host et /admin si l'utilisateur n'a pas le bon rôle.
// C'est la pièce qui garantit, côté serveur, que les 3 espaces restent étanches
// tout en lisant la MÊME base de données.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.set({ name, value: '', ...options });
        }
      }
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  const needsHost = path.startsWith('/host');
  const needsAdmin = path.startsWith('/admin');

  if ((needsHost || needsAdmin) && !user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (needsHost || needsAdmin) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user!.id)
      .single();

    if (needsAdmin && profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url));
    }
    if (needsHost && profile?.role !== 'host' && profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/host/:path*', '/admin/:path*']
};
