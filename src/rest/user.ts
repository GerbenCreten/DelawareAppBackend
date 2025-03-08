import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as userService from "../service/user";
import { createSiteSchema, updateSiteSchema, idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from '../core/logging';
import { getUsersWithRoles } from "../service/user";

const router = Router();


router.get(
    "/pages/:id",
    validateRequest({ params: idSchema }),
    asyncHandler(async (req: Request, res: Response) => {
  
    //   const user = (req as any).user;
      try {
        getLogger().info("Fetching users with roles");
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

  export default router;
  