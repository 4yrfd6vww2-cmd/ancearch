// Parses a vless:// subscription URI into an Xray-core outbound object.
// Covers the common combinations: tcp/ws/grpc transport, none/tls/reality security.
function parseVlessUri(uri) {
  const u = new URL(uri);
  if (u.protocol !== "vless:") throw new Error("Это не vless:// ссылка");

  const id = decodeURIComponent(u.username);
  const address = u.hostname;
  const port = parseInt(u.port, 10) || 443;
  const params = u.searchParams;

  const network = params.get("type") || "tcp";
  const security = params.get("security") || "none";
  const flow = params.get("flow") || undefined;

  const outbound = {
    protocol: "vless",
    tag: "proxy",
    settings: {
      vnext: [
        {
          address,
          port,
          users: [{ id, encryption: params.get("encryption") || "none", flow }]
        }
      ]
    },
    streamSettings: { network, security }
  };

  if (network === "ws") {
    outbound.streamSettings.wsSettings = {
      path: params.get("path") || "/",
      headers: params.get("host") ? { Host: params.get("host") } : {}
    };
  } else if (network === "grpc") {
    outbound.streamSettings.grpcSettings = {
      serviceName: params.get("serviceName") || ""
    };
  } else if (network === "tcp") {
    outbound.streamSettings.tcpSettings = {};
  }

  if (security === "tls") {
    outbound.streamSettings.tlsSettings = {
      serverName: params.get("sni") || address,
      allowInsecure: false
    };
  } else if (security === "reality") {
    outbound.streamSettings.realitySettings = {
      serverName: params.get("sni") || address,
      fingerprint: params.get("fp") || "chrome",
      publicKey: params.get("pbk") || "",
      shortId: params.get("sid") || "",
      spiderX: params.get("spx") || ""
    };
  }

  return outbound;
}

function buildXrayConfig(vlessUri, socksPort) {
  const proxyOutbound = parseVlessUri(vlessUri);
  return {
    log: { loglevel: "warning" },
    inbounds: [
      {
        tag: "socks-in",
        protocol: "socks",
        listen: "127.0.0.1",
        port: socksPort,
        settings: { udp: true, auth: "noauth" }
      }
    ],
    outbounds: [proxyOutbound, { protocol: "freedom", tag: "direct" }],
    routing: { domainStrategy: "AsIs", rules: [] }
  };
}

module.exports = { parseVlessUri, buildXrayConfig };
