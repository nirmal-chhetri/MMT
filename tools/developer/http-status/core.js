(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['http-status'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const encoder = new TextEncoder();

  const CLASSES = {
    1: '1xx Informational',
    2: '2xx Success',
    3: '3xx Redirection',
    4: '4xx Client Error',
    5: '5xx Server Error'
  };

  const STATUSES = [
    [100, 'Continue', 'Initial request headers received; client should send request body.'],
    [101, 'Switching Protocols', 'Server agrees to switch to the protocol requested in Upgrade header.'],
    [102, 'Processing', 'Server accepted the full request but has not completed it yet (WebDAV).'],
    [103, 'Early Hints', 'Preload hint headers sent before the final HTTP response.'],
    [200, 'OK', 'Request succeeded.'],
    [201, 'Created', 'Request succeeded and created a new resource.'],
    [202, 'Accepted', 'Request accepted for asynchronous processing.'],
    [203, 'Non-Authoritative Information', 'Returned metadata came from a transforming proxy rather than origin.'],
    [204, 'No Content', 'Request succeeded with no response body to return.'],
    [205, 'Reset Content', 'Request succeeded; client should reset the document view.'],
    [206, 'Partial Content', 'Server is delivering part of the resource per Range header.'],
    [207, 'Multi-Status', 'Response carries status for multiple independent operations (WebDAV).'],
    [208, 'Already Reported', 'DAV binding members were already enumerated in an earlier part.'],
    [226, 'IM Used', 'Response represents instance-manipulations applied to the resource.'],
    [300, 'Multiple Choices', 'Request has more than one possible representation.'],
    [301, 'Moved Permanently', 'Resource permanently moved to the URI in Location header.'],
    [302, 'Found', 'Resource temporarily resides under a different URI.'],
    [303, 'See Other', 'Client should retrieve the response using GET at the Location URI.'],
    [304, 'Not Modified', 'Cached representation is still valid; no body transmitted.'],
    [307, 'Temporary Redirect', 'Temporary redirect preserving original HTTP method and body.'],
    [308, 'Permanent Redirect', 'Permanent redirect preserving original HTTP method and body.'],
    [400, 'Bad Request', 'Server cannot process the request due to malformed syntax or invalid input.'],
    [401, 'Unauthorized', 'Authentication is required or provided credentials failed.'],
    [402, 'Payment Required', 'Reserved for future payment-required workflows.'],
    [403, 'Forbidden', 'Client is authenticated or identified but lacks permission.'],
    [404, 'Not Found', 'Server could not find the requested resource.'],
    [405, 'Method Not Allowed', 'HTTP method is not supported for the target resource.'],
    [406, 'Not Acceptable', 'No representation matches the Accept negotiation headers.'],
    [407, 'Proxy Authentication Required', 'Client must authenticate with the proxy first.'],
    [408, 'Request Timeout', 'Server closed an idle connection waiting for the complete request.'],
    [409, 'Conflict', 'Request conflicts with the current state of the target resource.'],
    [410, 'Gone', 'Resource is permanently unavailable with no forwarding address.'],
    [411, 'Length Required', 'Server refuses the request without a defined Content-Length header.'],
    [412, 'Precondition Failed', 'One or more conditional request headers evaluated to false.'],
    [413, 'Content Too Large', 'Request payload exceeds server limits.'],
    [414, 'URI Too Long', 'Request target URI is longer than the server will interpret.'],
    [415, 'Unsupported Media Type', 'Request payload format is not supported by the endpoint.'],
    [416, 'Range Not Satisfiable', 'Requested byte range cannot be fulfilled for the resource.'],
    [417, 'Expectation Failed', 'Expectation in the Expect header cannot be met by the server.'],
    [418, "I'm a teapot", 'Unused status code from RFC 2324 / RFC 9110 §15.5.19.'],
    [421, 'Misdirected Request', 'Request was directed at a server unable to produce a response.'],
    [422, 'Unprocessable Content', 'Request syntax is valid but semantic validation failed.'],
    [423, 'Locked', 'Target resource is currently locked (WebDAV).'],
    [424, 'Failed Dependency', 'Request failed because a prior dependent action failed.'],
    [425, 'Too Early', 'Server refuses to risk processing a replayed early-data request.'],
    [426, 'Upgrade Required', 'Client must switch to a required protocol in Upgrade header.'],
    [428, 'Precondition Required', 'Origin requires conditional headers (e.g., If-Match) to prevent lost updates.'],
    [429, 'Too Many Requests', 'Client exceeded rate limits; respect Retry-After if present.'],
    [431, 'Request Header Fields Too Large', 'One or more request headers exceed server size limits.'],
    [451, 'Unavailable For Legal Reasons', 'Resource access is denied due to a legal demand.'],
    [500, 'Internal Server Error', 'Server encountered an unexpected condition preventing fulfillment.'],
    [501, 'Not Implemented', 'Server does not support the functionality required by the request.'],
    [502, 'Bad Gateway', 'Gateway or proxy received an invalid response from an upstream server.'],
    [503, 'Service Unavailable', 'Server is temporarily overloaded or down for maintenance.'],
    [504, 'Gateway Timeout', 'Gateway or proxy did not receive a timely response from upstream.'],
    [505, 'HTTP Version Not Supported', 'Server does not support the HTTP protocol version used.'],
    [506, 'Variant Also Negotiates', 'Internal content negotiation configuration error.'],
    [507, 'Insufficient Storage', 'Server cannot store the representation needed to complete the request.'],
    [508, 'Loop Detected', 'Server detected an infinite loop while processing the request.'],
    [510, 'Not Extended', 'Further extensions to the request are required for fulfillment.'],
    [511, 'Network Authentication Required', 'Client must authenticate to gain network access (captive portal).']
  ].map(([code, phrase, summary]) => ({ code, class: CLASSES[Math.floor(code / 100)], phrase, summary }));

  function lookupStatus(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (encoder.encode(query).length > MAX_INPUT_BYTES) {
      throw new Error('Query exceeds the 1,024 byte limit.');
    }
    const q = query.trim().toLowerCase();
    if (!q) return STATUSES;
    if (/^\d{3}$/.test(q)) {
      const code = Number(q);
      const hit = STATUSES.filter(s => s.code === code);
      if (!hit.length) throw new Error(`HTTP status code ${code} is not a standard RFC 9110 status code.`);
      return hit;
    }
    const cls = /^([1-5])xx$/.exec(q);
    if (cls) {
      const digit = Number(cls[1]);
      return STATUSES.filter(s => Math.floor(s.code / 100) === digit);
    }
    const terms = q.split(/\s+/);
    const hits = STATUSES.filter(s => {
      const hay = `${s.code} ${s.phrase} ${s.class} ${s.summary}`.toLowerCase();
      return terms.every(t => hay.includes(t));
    });
    if (!hits.length) throw new Error(`No HTTP status code matches "${query.trim()}".`);
    return hits;
  }

  function formatStatusLookup(input, mode = 'Lookup') {
    const items = mode === 'All codes' ? STATUSES : lookupStatus(input);
    if (mode === 'JSON') return JSON.stringify(items, null, 2);
    return items.map(s => `${s.code} ${s.phrase} [${s.class}]\n  ${s.summary}`).join('\n\n');
  }

  return {
    MAX_INPUT_BYTES,
    STATUSES,
    lookupStatus,
    formatStatusLookup,
    panelConfig: {
      sample: '418',
      modes: ['Lookup', 'All codes', 'JSON'],
      code: true,
      placeholder: 'Enter code (418, 502), class (4xx), or keyword (timeout)…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatStatusLookup
    }
  };
}));
