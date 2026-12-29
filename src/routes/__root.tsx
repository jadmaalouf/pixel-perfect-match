import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import { Shell } from "@/components/warche/Shell";
import { getStore } from "@/lib/api/account";

import { reportLovableError } from "../lib/lovable-error-reporting";
import appCss from "../styles.css?url";

// Applies the saved theme and language before first paint.
const BOOT_SCRIPT = `try{var r=document.documentElement,g=function(k){return JSON.parse(localStorage.getItem("warche."+k))};r.dataset.theme=g("theme")||"dark";var l=g("lang")||"en";r.lang=l;r.dir=l==="ar"?"rtl":"ltr"}catch(e){}`;

function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid min-h-screen place-content-center gap-4 p-6 text-center">
      <h1>{title}</h1>
      {children}
      <a href="/" className="btn btn-primary">
        Go home
      </a>
    </div>
  );
}

function NotFoundComponent() {
  return (
    <Message title="Page not found">
      <Link to="/market">Browse the market</Link>
    </Message>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <Message title="This page didn't load">
      <button
        className="btn"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </Message>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getStore(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Warche — Construction materials & procurement" },
      {
        name: "description",
        content:
          "Buy construction materials, compare prices and organise project purchasing in Lebanon.",
      },
      { property: "og:title", content: "Warche" },
      { property: "og:description", content: "Construction marketplace and procurement platform." },
      { property: "og:type", content: "website" },
      { name: "theme-color", content: "#0d0d0d" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&family=Inter:wght@400..700&family=Space+Grotesk:wght@500..700&display=swap",
      },
      { rel: "icon", href: "/warche-logo.jpg", type: "image/jpeg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Shell>
        {/* Required: nested routes render here. */}
        <Outlet />
      </Shell>
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
