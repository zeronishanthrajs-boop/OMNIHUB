const crypto = require("node:crypto");

function getShareSecret() {
  const secret =
    process.env.VENOM_SHARE_TOKEN_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.VENOM_API_KEY?.trim();

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("VENOM_SHARE_TOKEN_SECRET (or VENOM_API_KEY) is required in production");
  }

  return "venom-dev-share-secret-change-me";
}

function generateShareToken(engagementId, expiresAt) {
  const payload = JSON.stringify({ engagementId, expiresAt });
  const signature = crypto
    .createHmac("sha256", getShareSecret())
    .update(payload)
    .digest("hex");
  return Buffer.from(JSON.stringify({ payload, signature })).toString("base64url");
}

function verifyShareToken(token) {
  try {
    const { payload, signature } = JSON.parse(
      Buffer.from(String(token || ""), "base64url").toString("utf8")
    );
    if (typeof payload !== "string" || typeof signature !== "string") {
      return null;
    }

    const expectedSignature = crypto
      .createHmac("sha256", getShareSecret())
      .update(payload)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const data = JSON.parse(payload);
    if (
      !data ||
      typeof data.engagementId !== "string" ||
      typeof data.expiresAt !== "number" ||
      !Number.isFinite(data.expiresAt)
    ) {
      return null;
    }

    if (Date.now() > data.expiresAt) {
      return null;
    }
    return data.engagementId;
  } catch {
    return null;
  }
}

module.exports = {
  generateShareToken,
  verifyShareToken
};
