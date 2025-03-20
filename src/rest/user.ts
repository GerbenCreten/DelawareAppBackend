import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as userService from "../service/user";
import { idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import { createUserSchema, updateUserSchema, searchUsersSchema } from "../validation/user";

const router = Router();

router.get(
  "/technicians",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const technicians = await userService.getTechnicians(user);
      return res.json({ items: technicians });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) {
          return res.status(403).json({ message: err.message });
        }
      }
      getLogger().error("Error while fetching technicians: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.get(
  "/pages/:id",
  validateRequest({ params: idSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const users = await userService.getUsersWithRoles(user, Number(req.params.id));
      const totalPages = await userService.getTotalUserCount(user);
      return res.json({
        items: users,
        totalPages,
      });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while getting users: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.post(
  "/",
  validateRequest({ body: createUserSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const newUser = await userService.createUser(user, req.body);
      return res.status(201).json(newUser);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while making new user: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.post(
  "/search",
  validateRequest({ body: searchUsersSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const result = await userService.searchUsers(user, req.body);
      return res.json(result);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while searching users: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.get(
  "/responsible",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const responsibleUsers = await userService.getResponsibleUsers(user);
      return res.json({ items: responsibleUsers });
    } catch (error: any) {
      if (error instanceof ServiceError && error.isForbidden) {
        return res.status(403).json({ message: error.message });
      }
      getLogger().error("Error fetching responsible users: ", error);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);
router.get(
  "/me",
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    return res.json(user);
  }));

router.get(
  "/:id",
  validateRequest({ params: idSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const userId = Number(req.params.id);
    try {
      const userDetails = await userService.getUserById(user, userId);
      return res.json(userDetails);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while getting user details: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.put(
  "/:id",
  validateRequest({ params: idSchema, body: updateUserSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const userId = Number(req.params.id);
    try {
      const updatedUser = await userService.updateUser(user, userId, req.body);
      return res.json(updatedUser);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while updating user: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;
