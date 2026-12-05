const test = require("node:test");
const assert = require("node:assert/strict");
const { assertSafeTargetUrl, isPrivateOrLocalHostname } = require("../../utils/urlSafety");

test("isPrivateOrLocalHostname detects localhost and private IPv4/IPv6 ranges", () => {
  assert.equal(isPrivateOrLocalHostname("localhost"), true);
  assert.equal(isPrivateOrLocalHostname("127.0.0.1"), true);
  assert.equal(isPrivateOrLocalHostname("10.0.0.5"), true);
  assert.equal(isPrivateOrLocalHostname("172.16.0.1"), true);
  assert.equal(isPrivateOrLocalHostname("192.168.1.10"), true);
  assert.equal(isPrivateOrLocalHostname("169.254.169.254"), true);
  assert.equal(isPrivateOrLocalHostname("::1"), true);
  assert.equal(isPrivateOrLocalHostname("example.com"), false);
});

test("assertSafeTargetUrl blocks disallowed protocols and metadata endpoints", () => {
  assert.throws(() => assertSafeTargetUrl("file:///etc/passwd"), /Disallowed URL protocol/);
  assert.throws(() => assertSafeTargetUrl("http://169.254.169.254/latest/meta-data"), /Blocked metadata host/);
  assert.throws(() => assertSafeTargetUrl("http://metadata.google.internal/"), /Blocked metadata host/);
});

test("assertSafeTargetUrl blocks private hosts when allowPrivateInTest is false", () => {
  assert.throws(
    () => assertSafeTargetUrl("http://127.0.0.1:5000", { allowPrivateInTest: false }),
    /Blocked private or internal host/
  );
  assert.throws(
    () => assertSafeTargetUrl("http://192.168.1.1", { allowPrivateInTest: false }),
    /Blocked private or internal host/
  );
  const parsed = assertSafeTargetUrl("https://www.zeroops.in/", { allowPrivateInTest: false });
  assert.equal(parsed.hostname, "www.zeroops.in");
});
