import bcrypt from "bcrypt";

const BCRYPT_COST = 12;

let dummyHashPromise;

function dummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash("stockpilot-invalid-password", BCRYPT_COST).catch((error) => {
      dummyHashPromise = null;
      throw error;
    });
  }
  return dummyHashPromise;
}

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function passwordMatches(password, hash) {
  const candidate = hash || (await dummyHash());
  return bcrypt.compare(password, candidate);
}
