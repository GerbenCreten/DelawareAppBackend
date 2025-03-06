import type { Entity } from "./common";

export interface SiteSummary extends Entity {
  name: string;
  responsible: string;
  machineCount: number;
}
