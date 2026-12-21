import { keccak256, toBytes } from "viem";
import type { Hex32 } from "./hash";

/** Pengenal akun yang disamarkan untuk ditulis ke chain: keccak256("<userId>:<salt>"). Hanya dipakai di server. */
export function ownerRefFor(userId: string, salt: string = process.env.OWNER_REF_SALT ?? ""): Hex32 {
  if (!salt) throw new Error("OWNER_REF_SALT belum diisi");
  return keccak256(toBytes(`${userId}:${salt}`));
}
