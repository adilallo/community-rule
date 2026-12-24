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
    return config;
  },
};
