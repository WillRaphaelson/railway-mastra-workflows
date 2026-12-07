# Support triage with Mastra and Railway

This Mastra server gives a support agent a CSV parser that runs in a Railway sandbox, returns recurring issues and urgent ticket IDs, and removes its workspace after the analysis. PostgreSQL with pgvector stores the conversation and lets the agent retrieve the team's escalation policy after a redeploy.

## Run the server

Use Node.js 24 and install the locked dependencies with `npm ci`. Set `OPENAI_API_KEY` for the example's model and generate a separate `MASTRA_API_TOKEN` to protect its HTTP API. Run `npm run build`, then `npm start`.

The server listens on `0.0.0.0` and reads `PORT`, with a default supplied by Mastra when it is unset. `GET /health` checks the HTTP server, while requests to `/api/agents/tickets/generate` require `Authorization: Bearer <your MASTRA_API_TOKEN>`.

## Give the ticket tool a sandbox

Create a Railway project token scoped to the environment where the application runs, then set it as `RAILWAY_TOKEN` on the service. The adapter uses it to create a VM for each tool invocation. The tool installs `csv-parse@7.0.3` inside that VM, parses a bounded input string, returns the report, and destroys the workspace in `finally`.

`tickets.csv` contains eight fictional tickets. Send its contents in a request asking the agent to use `inspectTickets` and draft a triage plan. The parser returns eight total tickets, six open tickets, and urgent IDs `101`, `103`, `105`, and `107`, with three open billing tickets.

The CSV contents go through a per-command environment variable, rather than being inserted into shell source. The sandbox uses isolated networking and a five-minute idle timeout.

## Keep the support policy in PostgreSQL

Add PostgreSQL with pgvector to the same Railway environment, enable the `vector` extension, and set the application's `DATABASE_URL` to its private connection URL. `src/mastra/memory.ts` configures `PostgresStore`, `PgVector`, and OpenAI's `text-embedding-3-small` embedder.

Use the same `memory.thread` and `memory.resource` values on related requests. Tell the agent the team's P0 definition, then send two other support updates and request short acknowledgements so the latest messages don't repeat the policy. Redeploy the service and ask it to apply the saved policy to tickets 103 and 105. The first describes an outage without a workaround, while the second has a password-reset workaround.

## Deploy on Railway

Deploy this repository as a Railway service, let Railpack run the build and start scripts, and set `/health` as the health check. Configure the model key, API bearer token, environment-scoped Railway token, and optional private database URL before exposing the service publicly.

Read the [Mastra Railway sandbox integration](https://mastra.ai/integrations/sandboxes/railway), [Railway project token documentation](https://docs.railway.com/integrations/api#choosing-a-token-type), and [Mastra semantic recall documentation](https://mastra.ai/docs/memory/semantic-recall) for the supported interfaces.
