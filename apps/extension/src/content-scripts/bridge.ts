export function checkBridge() {
  if (window.location.hostname === 'localhost') {
    setTimeout(() => {
      browser.storage.local.get('pending_import').then((result: any) => {
        if (result && result.pending_import) {
          window.postMessage({ type: 'MARKETRANK_IMPORT', payload: result.pending_import }, '*');
          browser.storage.local.remove('pending_import');
        }
      });
    }, 1000);
    return true;
  }
  return false;
}
