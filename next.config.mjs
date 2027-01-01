import createMDX from "@next/mdx";
import htmlBots from "next/dist/shared/lib/router/utils/html-bots.js";
import { OLD_RULE_LINKS, OLD_SITE_REDIRECTS } from "./lib/oldSiteRedirects.mjs";

/* eslint-env node */

/** Keep viewBox and unique clip/mask IDs when multiple SVGR icons share a page. */
const svgrLoaderOptions = {
  svgoConfig: {
    plugins: [
      {
        name: "preset-default",
        params: {
          overrides: {
            removeViewBox: false,
          },
        },
      },
      {
        name: "prefixIds",
        params: {
          prefixClassNames: false,
        },
      },
    ],
  },
};

function contentSecurityPolicy() {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["@prisma/client"],
  // A page that calls notFound() is first sent without a language on <html>.
  // Only an address with no page in the build gets the whole Page not found.
  pageExtensions: [
    "tsx",
    "ts",
    "jsx",
    "js",
    ...(process.env.NODE_ENV === "production" ? [] : ["dev.tsx"]),
  ],
  // These readers do not wait for a title that is streamed in later. Setting
  // the list replaces Next's own, so Bluesky's preview reader is added to it.
  htmlLimitedBots: new RegExp(
    `${htmlBots.HTML_LIMITED_BOT_UA_RE.source}|Bluesky Cardyb`,
    "i",
  ),
  // React Compiler — annotation mode: opt-in via the `"use memo"` directive at
  // the top of a component/hook. With no annotations in the codebase yet, this
  // is plumbing only (no behavior change). Migrate hand-written `useMemo`/
  // `useCallback` containers incrementally and rely on `eslint-plugin-react-
  // compiler` to surface any code that the compiler bails on.
  reactCompiler: {
    compilationMode: "annotation",
  },
  /**
   * `next dev --turbopack` does not use `webpack()`; without this, `.svg`
   * imports resolve as asset URLs and {@link app/components/asset/icon/Icon.tsx}
   * cannot render them as components.
   */
  turbopack: {
    rules: {
      "*.svg": {
        condition: { not: "foreign" },
        loaders: [
          {
            loader: "@svgr/webpack",
            options: svgrLoaderOptions,
          },
        ],
        as: "*.js",
      },
    },
  },
  // `next dev` would otherwise write its own section into AGENTS.md.
  agentRules: false,
  // Performance optimizations
  experimental: {
    agentUpgrade: false,
    // Without these two, resized pictures are kept after they were sent, and
    // each takes more threads the more processors the server has.
    imgOptOperationCache: false,
    imgOptConcurrency: 1,
    optimizeCss: true,
    optimizePackageImports: ["react", "react-dom"],
    // cacheComponents (PPR) kept the create wizard in the document after
    // Exit, so Continue in the same tab missed stored picks and earlier
    // steps stayed hidden in the tree. Session chrome uses force-dynamic
    // on `(app)` / `(admin)` instead.
  },
  // Compression
  compress: true,
  // Image optimization
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 31536000,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Only the site's own pictures. The optimizer keeps its copies for a year
    // and does not check who is asking, so an uploaded logo would stay readable
    // after its Rule went private.
    localPatterns: [
      { pathname: "/assets/**", search: "" },
      { pathname: "/content/**", search: "" },
    ],
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "",
        pathname: "/**",
      },
    ],
  },
  // Headers for caching
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "same-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy(),
          },
        ],
      },
      {
        // Same directives as NO_INDEX_ROBOTS in lib/siteMetadata.ts, for
        // crawlers that do not read the page's meta tag.
        source: "/r/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        // The form used to keep answers in this cookie for 15 minutes. Clears
        // copies set just before that stopped. Safe to delete a day after the
        // first deploy that includes it.
        source: "/workshops",
        has: [{ type: "cookie", key: "workshop_signup_draft" }],
        headers: [
          {
            key: "Set-Cookie",
            value:
              "workshop_signup_draft=; Path=/workshops; Max-Age=0; HttpOnly; SameSite=Lax",
          },
        ],
      },
      {
        source: "/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Long-cache static marketing art (avatars, vectors, case-study, etc.)
        // since the file content is hashed into the URL by Next at request time
        // through the image optimizer for raster, and changes require a deploy.
        source: "/assets/:path*\\.(svg|png|webp|avif|jpg|jpeg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  webpack(config, { dev, isServer }) {
    // SVG handling
    config.module.rules.push({
      test: /\.svg$/,
      issuer: /\.[jt]sx?$/,
      use: [{ loader: "@svgr/webpack", options: svgrLoaderOptions }],
    });

    // Bundle analysis - only in production builds
    if (process.env.ANALYZE === "true" && !dev) {
      try {
        const BundleAnalyzerPlugin =
          require("webpack-bundle-analyzer").BundleAnalyzerPlugin;
        config.plugins.push(
          new BundleAnalyzerPlugin({
            analyzerMode: "static",
            openAnalyzer: false,
            reportFilename: isServer
              ? "../analyze/server.html"
              : "../analyze/client.html",
          }),
        );
      } catch (error) {
        console.warn("Bundle analyzer not available:", error.message);
      }
    }

    // Production optimizations
    if (!dev && !isServer) {
      // Tree shaking optimization
      config.optimization = {
        ...config.optimization,
        usedExports: true,
        sideEffects: false,
      };
    }

    return config;
  },
  async redirects() {
    return [
      {
        source: "/create/right-rail",
        destination: "/create/decision-approaches",
        permanent: true,
      },
      {
        source: "/use-cases",
        destination: "/learn",
        permanent: true,
      },
      ...OLD_SITE_REDIRECTS,
    ];
  },
  async rewrites() {
    // Before the pages, or the create page would answer first.
    return { beforeFiles: [OLD_RULE_LINKS] };
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

export default withMDX(nextConfig);
