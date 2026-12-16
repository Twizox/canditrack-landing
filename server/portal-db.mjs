import { createClient } from '@libsql/client'

export function adaptLibsql(client) {
  return {
    exec: sql => client.executeMultiple(sql),
    close: () => client.close(),
    prepare(sql) {
      const execute = args => client.execute({ sql, args })
      return {
        async run(...args) { return { changes: (await execute(args)).rowsAffected } },
        async get(...args) { return (await execute(args)).rows[0] },
        async all(...args) { return (await execute(args)).rows },
      }
    },
  }
}

export async function portalDatabase(env = process.env) {
  const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = env
  if (env.CT_MODE === 'test' && (url || authToken || env.RENDER))
    throw Error('Les tests doivent utiliser une base locale isolée.')
  if (!url && !authToken && !env.RENDER)
    return (await import('./db.mjs')).db
  if (!/^libsql:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.turso\.io$/.test(url ?? '') || !authToken?.trim())
    throw Error('Configuration Turso absente ou invalide.')
  return adaptLibsql(createClient({ url, authToken, tls: true }))
}
