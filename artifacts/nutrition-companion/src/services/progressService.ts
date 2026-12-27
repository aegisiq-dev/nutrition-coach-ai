import { sampleProgress } from "@/data/sample";
import type { ProgressOverview, Sourced } from "@/models";

import { isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";

export const progressService = {
  async getOverview(): Promise<Sourced<ProgressOverview>> {
    if (isSupabaseConfigured) throw new NotConnectedError("Your progress history");
    return { data: sampleProgress(), source: "sample" };
  },
};
