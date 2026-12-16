import './index.css';

// Keep the original application behind its existing entry.
// The isolated pilot can be reviewed without live account credentials.
if (/^\/pilot(?:\/|$)/.test(window.location.pathname)) {
  void import('./pilot/main');
} else {
  void import('./legacy-main');
}
