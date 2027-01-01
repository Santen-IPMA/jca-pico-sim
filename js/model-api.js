/*
 * ============================================================================
 *  PLACEHOLDER – MODEL API CONNECTION (NOT CONNECTED)
 * ============================================================================
 *  This file is the only place where the site talks to a language model.
 *  It is a placeholder. It will be connected to the Santen-approved internal
 *  model API (to be confirmed with DIT, e.g. a model deployed in Azure AI
 *  Foundry and called through an Azure Function that keeps the keys).
 *
 *  Until then:
 *    - ModelAPI.configured is false, so the site shows "Model connection
 *      pending" and the Run buttons are disabled;
 *    - Storage.configured is false, so runs are kept in the browser only and
 *      can be exported and imported as JSON.
 *
 *  To connect:
 *    1. Build the backend described in model-api/README.md (request and
 *       response contract, prompts and output schemas in model-api/).
 *    2. Set ENDPOINT below to its URL and `configured` to true.
 *    3. Do the same for the run storage (Storage below), if used.
 *  No other file needs to change.
 * ============================================================================
 */
(function () {
  // PLACEHOLDER: URL of the approved model service, e.g. 'https://<app>.azurewebsites.net/api'
  const ENDPOINT = '';

  // Depth options shown on the Simulate page. The backend maps each tier to an
  // approved model deployment (for example a faster model for country research).
  const TIERS = [
    { id: 'balanced', label: 'Balanced' },
    { id: 'thorough', label: 'Thorough' },
    { id: 'fast', label: 'Fast' }
  ];

  class NotConnected extends Error {
    constructor() { super('Model connection pending: this tool will run once it is connected to the Santen-approved model API.'); this.notConnected = true; this.stop = true; }
  }

  async function request(method, path, body) {
    if (!ENDPOINT) throw new NotConnected();
    // PLACEHOLDER: add the authentication required by the approved service
    // (for example a Microsoft Entra ID token). No key may be stored in this file.
    const r = await fetch(ENDPOINT + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    let j = null;
    try { j = await r.json(); } catch {}
    if (!r.ok) {
      const e = new Error((j && (j.error + (j.detail ? ': ' + j.detail : ''))) || 'HTTP ' + r.status);
      e.status = r.status;
      e.stop = !!(j && j.stop); // the service sets stop when a usage limit is reached
      throw e;
    }
    return j;
  }

  window.ModelAPI = {
    configured: !!ENDPOINT,
    service: 'Santen-approved model API',
    tiers: TIERS,
    /*
     * One step of the simulation. Request and response follow model-api/README.md:
     *   request:  { step, asset, model, input, prior, finalize }
     *   response: { done: true, result, retrieved, usage }
     *          or { done: false, prior, finalize?, retrieved, usage }  (search paused; send prior back)
     */
    run: body => request('POST', '/run', body),
    // PLACEHOLDER: return a cost estimate in EUR for a list of usage records, or null if unknown.
    costOf: () => null
  };

  // PLACEHOLDER – shared run library (for example Azure Table Storage behind the same service).
  window.RunStorage = {
    configured: false,
    list: () => request('GET', '/runs'),
    get: id => request('GET', '/runs/' + encodeURIComponent(id)),
    put: run => request('PUT', '/runs/' + encodeURIComponent(run.id), run),
    remove: id => request('DELETE', '/runs/' + encodeURIComponent(id))
  };
})();
