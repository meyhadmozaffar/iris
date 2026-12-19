// The GitHub Pages path /iris collides with the Iris executable in an iOS bundle.
module.exports = ({ config }) => {
  if (['iphoneos', 'iphonesimulator'].includes(process.env.PLATFORM_NAME)) {
    delete config.experiments?.baseUrl;
  }
  return config;
};
