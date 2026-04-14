const path = require("node:path");

module.exports = function (api) {
  api.cache(true);

  const appRoot = __dirname;

  return {
    presets: ["babel-preset-expo"],
    overrides: [
      {
        test(filename) {
          return (
            typeof filename === "string" &&
            filename.startsWith(appRoot + path.sep) &&
            !filename.includes(`${path.sep}node_modules${path.sep}`)
          );
        },
        plugins: [["@rozenite-ui-driver/babel-plugin", { enabled: true }]],
      },
    ],
  };
};
