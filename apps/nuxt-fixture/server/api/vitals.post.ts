import { readRawBody } from 'h3'

// Stands in for the app's own collector. Each report is logged as one JSON line, as a log shipper would take it.
export default defineEventHandler(async (event) => {
  const body = await readRawBody(event)
  console.log(JSON.stringify({ vital: JSON.parse(body ?? '{}') }))
  setResponseStatus(event, 204)
  return null
})
