import { z } from "zod";
import { WORK_PRIORITIES, WORK_STATUSES } from "@/lib/work";
import { dateField, filesField, optionalText } from "./fields";

export const workItemSchema = z.object({
  title: z.string().trim().min(3, "Name the job, e.g. “Hand carving — shutters”").max(120),
  assigneeId: z.string().trim().min(1, "Choose an employee"),
  priority: z.enum(WORK_PRIORITIES),
  dueDate: dateField,
  instructions: optionalText(2000),
});

export type WorkItemInput = z.infer<typeof workItemSchema>;

export const workUpdateSchema = z.object({
  status: z.enum(WORK_STATUSES, { message: "Choose a work status" }),
  note: optionalText(1000),
  files: filesField(3),
});

export type WorkUpdateInput = z.infer<typeof workUpdateSchema>;
