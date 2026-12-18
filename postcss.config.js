module.exports = {
  plugins: {
    tailwindcss: {},
    // remove:false keeps the hand-written -webkit-backdrop-filter / -webkit-mask lines
    // so the glass also renders on older Safari / iOS.
    autoprefixer: { remove: false },
  },
};
