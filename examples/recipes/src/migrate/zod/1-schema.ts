import { array, number, object, string, type Infer } from "@betterjs-dev/validation";

export const User = object({
  name: string(),
  age: number().optional(),
  tags: array(string()),
  nickname: string().nullable(),
});

export type UserT = Infer<typeof User>;
