const { URL } = require("node:url");

const PRIVATE_IP_REGEX =
  /^(127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.|0\.|::1$|\[::1\]$|fc00:|fd[0-9a-f]{2}:|fe80:)/i;

const ALWAYS_BLOCKED_HOSTS = new Set([
  "169.254.169.254",
  "metadata.google.internal",
  "metadata.goog"
]);

function isPrivateOrLocalHostname(hostname = "") {
  const normalized = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalized) {
    return true;
  }
  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal")
  ) {
    return true;
  }
  return PRIVATE_IP_REGEX.test(normalized);
}

/**
 * Validates that a target URL uses HTTP/HTTPS and does not point to
 * cloud metadata endpoints or (unless explicitly permitted) private/loopback networks.
 */
function assertSafeTargetUrl(rawUrl, options = {}) {
  const {
    allowHttp = true,
    allowPrivateInTest = true
  } = options;

  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    const err = new Error("Invalid target URL");
    err.httpStatus = 400;
    throw err;
  }

  const allowedProtocols = allowHttp ? ["http:", "https:"] : ["https:"];
  if (!allowedProtocols.includes(parsed.protocol)) {
    const err = new Error(`Disallowed URL protocol: ${parsed.protocol}`);
    err.httpStatus = 400;
    throw err;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (ALWAYS_BLOCKED_HOSTS.has(hostname)) {
    const err = new Error(`Blocked metadata host: ${hostname}`);
    err.httpStatus = 403;
    throw err;
  }

  const allowPrivate =
    process.env.ALLOW_PRIVATE_TARGETS === "true" ||
    (allowPrivateInTest && process.env.NODE_ENV === "test");

  if (!allowPrivate && isPrivateOrLocalHostname(hostname)) {
    const err = new Error(`Blocked private or internal host: ${hostname}`);
    err.httpStatus = 403;
    throw err;
  }

  return parsed;
}

module.exports = {
  assertSafeTargetUrl,
  isPrivateOrLocalHostname
};
