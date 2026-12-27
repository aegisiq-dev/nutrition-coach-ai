import { sampleProgress } from "@/data/sample";
import type { ProgressOverview, Sourced } from "@/models";

/** Progress history is not stored in the backend yet: this is labelled demonstration data. */
export const progressService = {
  async getOverview(): Promise<Sourced<ProgressOverview>> {
    return { data: sampleProgress(), source: "sample" };
  },
};
