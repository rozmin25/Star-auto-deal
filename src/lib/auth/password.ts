import { hash, verify } from "@node-rs/argon2";

// argon2id (library default). Only the hash is ever stored.
export const hashPassword = (password: string) => hash(password);

// Verified against a throwaway hash when the account does not exist, so response time
// does not reveal whether an email is registered.
let dummyHash: Promise<string> | undefined;

export async function verifyPassword(storedHash: string | null, password: string): Promise<boolean> {
  try {
    if (!storedHash) {
      dummyHash ??= hash("not-a-real-password-for-timing");
      await verify(await dummyHash, password);
      return false;
    }
    return await verify(storedHash, password);
  } catch {
    return false;
  }
}

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;
