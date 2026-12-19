import http from 'node:http'

const agent = new http.Agent({ keepAlive: true, maxSockets: 64 })

export interface Reply {
  status: number
  headers: http.IncomingHttpHeaders
  body: string
}

/** One GET to a server by address, with the `Host` header we choose: no DNS, so `*.localhost` works anywhere. */
export function get(
  port: number,
  host: string,
  path: string,
  headers: Record<string, string> = {},
): Promise<Reply> {
  // Only an absolute path on the local test server. Nothing in it can add a header line or change the host.
  if (!/^\/[^\s\\]*$/.test(path)) throw new Error(`Not a plain path: ${path}`)
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path,
        method: 'GET',
        agent,
        headers: { host: `${host}:${port}`, ...headers },
      },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (c: Buffer) => chunks.push(c))
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        )
      },
    )
    req.on('error', reject)
    req.end()
  })
}
