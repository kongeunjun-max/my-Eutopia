import { apiSuccess, handleRouteError } from "@/lib/api";
import { getPromptQuestions } from "@/lib/database";

export async function GET() {
  try {
    return apiSuccess({ prompts: await getPromptQuestions() });
  } catch (error) {
    return handleRouteError(error);
  }
}
