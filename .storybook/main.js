// Next's build swaps some of its files for browser versions. Storybook's does
// not, and stories that use `next/navigation` then fail to render. This can go
// once `@storybook/nextjs` makes the swap itself.
function nextBrowserFiles() {
  let names;
  try {
    names =
      require("next/dist/build/browser-variant-modules").browserVariantModules;
  } catch {
    names = undefined;
  }
  if (!names?.length) {
    throw new Error(
      "Next's list of browser files (next/dist/build/browser-variant-modules) is missing or empty. Without it, stories that use next/navigation do not render. Check nextBrowserFiles in .storybook/main.js.",
    );
  }
  return Object.fromEntries(
    names.map((name) => [
      `${require.resolve(`next/dist/${name}`)}$`,
      require.resolve(`next/dist/${name}.browser`),
    ]),
  );
}

/** @type { import('@storybook/nextjs').StorybookConfig } */
module.exports = {
  stories: [
    "../stories/**/*.mdx",
    "../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)",
  ],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: {
    name: "@storybook/nextjs",
    options: {},
  },
  staticDirs: ["../public"],
  webpackFinal(config) {
    // Storybook hands `.svg` to its image loader, which gives Icon an object to
    // render and fails every story that shows one. Match the app: SVGR.
    for (const rule of config.module.rules) {
      if (rule?.test instanceof RegExp && rule.test.test(".svg")) {
        rule.exclude = /\.svg$/;
      }
    }
    config.module.rules.push({
      test: /\.svg$/,
      issuer: /\.[jt]sx?$/,
      use: [
        {
          loader: "@svgr/webpack",
          options: {
            svgoConfig: {
              plugins: [
                {
                  name: "preset-default",
                  params: { overrides: { removeViewBox: false } },
                },
                { name: "prefixIds", params: { prefixClassNames: false } },
              ],
            },
          },
        },
      ],
    });
    config.resolve.alias = { ...config.resolve.alias, ...nextBrowserFiles() };
    return config;
  },
};
