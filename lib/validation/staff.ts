import { z } from "zod";
import { emailField, phoneField } from "./enquiry";

export const TEAM_LABELS = {
  CARVING: "Carving",
  POLISHING: "Polishing",
  ASSEMBLY: "Assembly",
  CUTTING: "Cutting",
  PACKING: "Packing & dispatch",
} as const;
export type TeamKey = keyof typeof TEAM_LABELS;

export const ROLE_LABELS = { ADMIN: "Admin", EMPLOYEE: "Employee" } as const;

export const passwordField = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use at most 128 characters");

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email, mobile or staff ID").max(160),
  password: z.string().min(1, "Enter your password").max(128),
  remember: z.boolean(),
});

export const employeeSchema = z.object({
  name: z.string().trim().min(2, "Enter the full name").max(80),
  phone: phoneField,
  email: emailField,
  team: z.enum(["CARVING", "POLISHING", "ASSEMBLY", "CUTTING", "PACKING"]).nullable(),
});

export const newEmployeeSchema = employeeSchema.extend({ tempPassword: passwordField });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: passwordField,
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match",
  })
  .refine((v) => v.next !== v.current, {
    path: ["next"],
    message: "Choose a password different from the current one",
  });

export const resetPasswordSchema = z
  .object({ token: z.string().min(20), next: passwordField, confirm: z.string() })
  .refine((v) => v.next === v.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match",
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter the email on your staff account")),
});
