const http = require("http");
const os = require("os");
const dns = require("dns").promises;
const net = require("net");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = __dirname;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJSON(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(data, null, 2));
}

function validHost(host) {
  if (!host || host.length > 253) return false;

  if (net.isIP(host)) return true;

  return /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(\.([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?))*$/.test(host);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  try {

    // SYSTEM INFORMATION
    if (url.pathname === "/api/system") {
      const interfaces = Object.entries(os.networkInterfaces())
        .flatMap(([name, addresses]) =>
          (addresses || []).map(item => ({
            name: name,
            address: item.address,
            family: item.family,
            internal: item.internal
          }))
        );

      return sendJSON(res, 200, {
        hostname: os.hostname(),
        platform: os.platform(),
        release: os.release(),
        architecture: os.arch(),
        uptime: os.uptime(),
        totalMemoryGB: (os.totalmem() / 1024 ** 3).toFixed(2),
        freeMemoryGB: (os.freemem() / 1024 ** 3).toFixed(2),
        interfaces: interfaces
      });
    }

    // NETWORK SCANNER
    if (url.pathname === "/api/network") {
      const interfaces = os.networkInterfaces();

      const result = Object.entries(interfaces).map(
        ([name, addresses]) => ({
          name: name,
          addresses: (addresses || []).map(item => ({
            address: item.address,
            family: item.family,
            netmask: item.netmask,
            internal: item.internal
          }))
        })
      );

      return sendJSON(res, 200, result);
    }

    // IP ANALYZER
    if (url.pathname === "/api/ip") {
      const host = url.searchParams.get("host");

      if (!validHost(host)) {
        return sendJSON(res, 400, {
          error: "Invalid IP address or domain."
        });
      }

      let addresses;

      if (net.isIP(host)) {
        addresses = [{
          address: host,
          family: net.isIP(host)
        }];
      } else {
        addresses = await dns.lookup(host, {
          all: true
        });
      }

      return sendJSON(res, 200, {
        input: host,
        addresses: addresses
      });
    }

    // DNS LOOKUP
    if (url.pathname === "/api/dns") {
      const domain = url.searchParams.get("domain");

      if (!validHost(domain) || net.isIP(domain)) {
        return sendJSON(res, 400, {
          error: "Please enter a valid domain."
        });
      }

      const types = [
        ["A", dns.resolve4(domain)],
        ["AAAA", dns.resolve6(domain)],
        ["MX", dns.resolveMx(domain)],
        ["NS", dns.resolveNs(domain)],
        ["TXT", dns.resolveTxt(domain)]
      ];

      const records = {};

      for (const [type, promise] of types) {
        try {
          records[type] = await promise;
        } catch {
          records[type] = [];
        }
      }

      return sendJSON(res, 200, {
        domain: domain,
        records: records
      });
    }

    // SERVE WEBSITE FILES
    const requestedPath =
      url.pathname === "/" ? "index.html" : url.pathname.slice(1);

    const filePath = path.resolve(ROOT, requestedPath);
    const relativePath = path.relative(ROOT, filePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return sendJSON(res, 403, {
        error: "Access denied."
      });
    }
    if (!fs.existsSync(filePath) ||
        !fs.statSync(filePath).isFile()) {
      return sendJSON(res, 404, {
        error: "File not found."
      });
    }

    const extension = path.extname(filePath);
    const contentType =
      mimeTypes[extension] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff"
    });

    fs.createReadStream(filePath).pipe(res);

  } catch (error) {
    console.error("Server Error:", error.message);

    sendJSON(res, 500, {
      error: "Something went wrong. Check server terminal."
    });
  }
});

// START SERVER
server.listen(PORT, "0.0.0.0", () => {
  console.log("--------------------------------");
  console.log("        NEXORA IT SERVER");
  console.log("--------------------------------");
  console.log("Laptop: http://localhost:3000");
  console.log("Mobile: Use your laptop IPv4 address");
  console.log("--------------------------------");
});