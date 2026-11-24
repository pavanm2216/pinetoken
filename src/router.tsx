import { QueryClient } from "@tanstack/react-query";
import { createRouter, createBrowserHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,        // data stays fresh for 60s — no re-fetch on every mount
        gcTime: 5 * 60_000,       // keep unused cache for 5 mins
        retry: 1,                 // only retry once on failure
        refetchOnWindowFocus: false, // don't re-fetch just because user switched tabs
      },
    },
  });

  const router = createRouter({
    routeTree,
    history: createBrowserHistory(),
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
