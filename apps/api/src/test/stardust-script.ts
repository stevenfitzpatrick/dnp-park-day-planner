import { type Ideas, stardustTools } from "@planner/stardust";
import { type ScriptedAnswer, scriptedModel } from "./scripted-model.ts";

type Prompt = Parameters<Parameters<typeof scriptedModel>[0]>[0]["prompt"];

const lastQuestion = (prompt: Prompt): string => {
  const asked = prompt.findLast(({ role }) => role === "user")?.content;
  const [part] = Array.isArray(asked) ? asked : [];
  return part?.type === "text" ? part.text : "";
};

function foundSinceQuestion(prompt: Prompt): Ideas | null {
  const last = prompt.at(-1);
  if (last?.role !== "tool") return null;
  const [result] = last.content;
  return result?.type === "tool-result" && result.output.type === "json"
    ? (stardustTools.findRides.outputSchema.safeParse(result.output.value).data ?? null)
    : null;
}

function answerTo({ prompt }: { prompt: Prompt }): ScriptedAnswer {
  const question = lastQuestion(prompt);
  const found = foundSinceQuestion(prompt);
  if (/eat/i.test(question))
    return {
      text: "Happy to help with that. What sort of meal do you fancy?\nCHOICE: Something quick\nCHOICE: A proper sit down",
    };
  if (/walk/i.test(question)) return { text: "It is a 4 minute walk, so go now." };
  if (!found)
    return /rain/i.test(question)
      ? { tool: "findRides", input: { indoorsOnly: true, gentleOnly: false, maxWaitMinutes: null } }
      : {
          tool: "findRides",
          input: { indoorsOnly: false, gentleOnly: false, maxWaitMinutes: null },
        };
  const [idea] = found.ideas;
  return idea
    ? { text: `${idea.name} is your best bet. It has a ${idea.facts[0]}.\nCARD: ${idea.id}` }
    : { text: "Nothing fits right now." };
}

export const scriptedStardust = {
  model: scriptedModel(answerTo, 30),
  record: async () => {},
};
