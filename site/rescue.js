// Only for someone holding an old copy of the page whose code folder is gone: load the plain copy instead.
if (!window.afterhoursStarted) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/styles.css' }));
  import('/app.js');
}
