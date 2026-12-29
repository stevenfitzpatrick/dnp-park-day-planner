# 1. One pure planner, shared by everything

**Decision.** All rules live in `packages/planning-engine`, as functions of a snapshot and
preferences. Screens, the playground and later the API and AI assistant call the same function.

**Why.** Missing lunch or queueing for a ride a child cannot board are failures we can prevent with
ordinary tested code. A language model cannot promise that. Purity also lets the phone run the
planner offline, and lets us replay any decision.

**Cost.** Rules must be written down explicitly, and the model has to work with the engine's facts.

**Shape of the answer.** The result is one of five kinds (activity, head to booking, need height,
waits unknown, take a break), so a screen cannot forget to handle "we don't know".
