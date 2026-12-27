export * from "./nutrition";
export * from "./plan";
export * from "./progress";
export * from "./user";

/** Where a piece of data came from, so screens can label sample content honestly. */
export type DataSource = "sample" | "live";

export interface Sourced<T> {
  data: T;
  source: DataSource;
}
