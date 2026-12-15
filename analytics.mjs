// No destination or network request unless the site owner configures a code.
const code = process.env.PUBLIC_GOATCOUNTER_CODE?.trim();
if (code && !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(code)) {
  throw new Error("Expected a GoatCounter site code, without a domain or URL.");
}
export const counterOrigin = code ? `https://${code}.goatcounter.com` : "";
