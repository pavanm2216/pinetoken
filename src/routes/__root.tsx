import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { ThemeProvider } from "@/lib/theme";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Toaster } from "@/components/ui/sonner";

const PROTECTED_PREFIXES = ["/employee", "/hr", "/manager", "/admin"];

function AuthGate() {
  const { hydrated, loggingOut, user } = useAuth();
  const path = window.location.pathname;
  const isProtected = PROTECTED_PREFIXES.some(p => path.startsWith(p));

  if (loggingOut) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Block render until Supabase session resolves — nothing renders until we know who the user is
  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (user?.mustChangePassword && path !== "/set-password") {
    window.location.replace("/set-password");
    return null;
  }

  // Not logged in → send to login
  if (isProtected && !user) {
    window.location.replace("/login");
    return null;
  }

  // Logged in but no dashboard access → send to review-offer
  if (isProtected && user && (!user.onboarded || !user.hrApproved)) {
    window.location.replace("/review-offer");
    return null;
  }

  // Logged in, has access, but on wrong role's dashboard → send to correct one
  // e.g. employee trying to open /hr/dashboard
  if (isProtected && user && user.onboarded && user.hrApproved) {
    const correctPrefix = `/${user.role}`;
    if (!path.startsWith(correctPrefix)) {
      window.location.replace(`/${user.role}/dashboard`);
      return null;
    }
  }

  return <Outlet />;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <a href="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ reset }: { reset: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong. Try again or head home.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => reset()} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Try again</button>
          <a href="/" className="rounded-md border px-4 py-2 text-sm font-medium">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <AuthGate />
          <Toaster />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
