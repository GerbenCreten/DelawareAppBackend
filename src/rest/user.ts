import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as userService from "../service/user";
import { createSiteSchema, updateSiteSchema, idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from '../core/logging';
import { getUsersWithRoles } from "../service/user";
import { createUserSchema, updateUserSchema } from "../validation/user";

const router = Router();

// get users with roles per page
router.get(
    "/pages/:id",
    validateRequest({ params: idSchema }),
    asyncHandler(async (req: Request, res: Response) => {
  
    //   const user = (req as any).user;
      try {
        getLogger().info("Fetching users ");
        const user = (req as any).user;
        const users = await userService.getUsersWithRoles(user, Number(req.params.id));
        return res.json({ items: users });
      } catch (err: any) {
        if (err instanceof ServiceError) {
          if (err.isForbidden) return res.status(403).json({ message: err.message });
          if (err.isNotFound) return res.status(404).json({ message: err.message });
          return res.status(400).json({ message: err.message });
        }
        getLogger().error("Error while getting sites: ", err);
        return res.status(500).json({ message: "Internal Server Error" });
      }
    })
  );

  //post user as admin voor Use case beheren gebruikers
  router.post(
    "/",
    validateRequest({ body: createUserSchema }), // Use the corrected schema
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

// Get user details by ID
router.get(
  "/:id",
  validateRequest({ params: idSchema, }),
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

// Update user details
router.put(
  "/:id",
  validateRequest({ params: idSchema, body: updateUserSchema}),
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
