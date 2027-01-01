# Switching Stardust on

Until the gateway key exists, Stardust opens and shows the planner's own answer. Keys go straight into
Vercel, or into `.env` on your own computer: never into chat or this repository. [Sign-in](sign-in-setup.md)
has to be on first.

Checked against Vercel's and Langfuse's own pages on 1 January 2027.

## 1. AI Gateway, on Vercel

1. In the Vercel dashboard open **AI Gateway** and add credits. Turn automatic top-up off, so the credits
   are a limit of their own.
2. Open [**Virtual Models**](https://vercel.com/docs/ai-gateway/models-and-providers/virtual-models) and
   choose **Create Virtual Model**. The slug must be `stardust`. Pick the model. Under **Provider
   Only** choose Anthropic for a Claude model, because the About page names it. Change that page before
   using another company's model. Under **Compliance**, restrict it to providers that don't train on what
   is sent.
3. Open [**API Keys**](https://vercel.com/docs/ai-gateway/authentication-and-byok/api-keys) and choose
   **Create key**. Give it a monthly budget. Copy the key now, because it is shown only once.

Changing the model later takes a few minutes to reach the app and needs no release. The request that
crosses the budget can still finish, so the bill can end slightly above it.

## 2. Langfuse, if you want records

Create a project in the **EU** region at [cloud.langfuse.com](https://cloud.langfuse.com) and create its
API keys. It records which tools ran, how long an answer took and what it cost, never what people type.

## 3. Settings

Project settings, Environment Variables, for **Production only**. Mark each as sensitive, then redeploy.

| Name                  | Value                                              |
| --------------------- | -------------------------------------------------- |
| `AI_GATEWAY_API_KEY`  | The gateway key                                    |
| `LANGFUSE_PUBLIC_KEY` | From Langfuse, if used                             |
| `LANGFUSE_SECRET_KEY` | From Langfuse, if used                             |
| `LANGFUSE_BASE_URL`   | Only for a Langfuse region other than the EU       |
| `STARDUST_MODEL`      | Only to use something other than the virtual model |

On your own computer, put the same names in `.env`. Use a second gateway key with its own small budget.

## Comparing models

With `AI_GATEWAY_API_KEY` in `.env`:

```bash
STARDUST_COMPARE="anthropic/claude-sonnet-5.6,anthropic/claude-haiku-5.5" pnpm test:stardust
```

It asks every model the same questions about a made-up day, and prints how many answers were right, how long
they took and what they cost. Every answer is in `apps/web/test-results/stardust-answers.md`. Read those
too: the checks can't judge tone. Leave `STARDUST_COMPARE` out to test the model that is live. The questions
are in `apps/web/evals/questions.ts`.
