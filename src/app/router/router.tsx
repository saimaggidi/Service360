import { routeTree } from "@/routeTree.gen";
import { createRouter } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";

export function createService360Router(queryClient: QueryClient = new QueryClient()) {
  return createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createService360Router>;
  }
}
