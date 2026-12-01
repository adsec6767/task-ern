export const ROLE_RANK: Record<string, number> = {
  owner: 100,
  admin: 80,
  employee: 60,
  publisher: 40,
  affiliate: 20,
  user: 10,
};

/**
 * Creation matrix from final requirements:
 * Owner → Admin only
 * Admin → Employee, Publisher, Affiliate
 * Employee → Publisher, Affiliate
 * Publisher → Affiliate
 * Affiliate/User → none
 */
export const ROLE_CREATABLE: Record<string, string[]> = {
  owner: ["admin"],
  admin: ["employee", "publisher", "affiliate"],
  employee: ["publisher", "affiliate"],
  publisher: ["affiliate"],
  affiliate: [],
  user: [],
};

export type Role = keyof typeof ROLE_RANK;