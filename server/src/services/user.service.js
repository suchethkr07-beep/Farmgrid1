import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const publicUser = (user) => {
  const { password, email, phone, ...safe } = user;
  return safe;
};

export const userService = {
  async list() {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
    });
    return users.map(publicUser);
  },

  async getById(id) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return publicUser(user);
  },

  async create({ name, email, password, role }) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, "Email already in use");
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, role },
    });
    return publicUser(user);
  },
};
