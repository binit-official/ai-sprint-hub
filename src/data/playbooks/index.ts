import type { DayPlaybook } from "../../types";
import { PREP_AND_WEEK1_PLAYBOOKS } from "./prepAndWeek1";
import { WEEK2_PLAYBOOKS } from "./week2";
import { WEEK3_PLAYBOOKS } from "./week3";
import { WEEK4_PLAYBOOKS } from "./week4";

export const PLAYBOOKS: Record<string, DayPlaybook> = {
  ...PREP_AND_WEEK1_PLAYBOOKS,
  ...WEEK2_PLAYBOOKS,
  ...WEEK3_PLAYBOOKS,
  ...WEEK4_PLAYBOOKS
};
