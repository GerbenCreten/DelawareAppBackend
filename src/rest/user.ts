import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as userService from "../service/user";
import { idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import { createUserSchema, updateUserSchema, searchUsersSchema, loginValidationSchema } from "../validation/user";
import type { LoginRequest } from '../types/user';
import { requireAuthentication } from '../core/auth';

const router = Router();

/**
 * @swagger
 *  tags:
 *   - name: Users
 *     description: API endpoints for managing users
 * 
 * /api/users/login:
 *   post:
 *     summary: Login a user
 *     tags:
 *       - Users
 *     requestBody:
 *       description: User login credentials
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Successful login, returns a JWT token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   example: your_jwt_token
 *       401:
 *         description: Unauthorized - invalid email or password.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/login",
  validateRequest(loginValidationSchema),
  async (req: Request<{}, {}, LoginRequest>, res: Response) => {
    const { email, password } = req.body as LoginRequest;
    try {
      const { token } = await userService.login(email, password);
      res.status(200).json({ token });
    } catch (error: any) {
      if (error instanceof ServiceError && error.isUnauthorized) {
        res.status(401).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  }
);

/**
 * @swagger
 * /api/users/technicians:
 *   get:
 *     summary: Retrieve a list of technicians
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of technicians.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       firstname:
 *                         type: string
 *                       lastname:
 *                         type: string
 *                       email:
 *                         type: string
 *       403:
 *         description: Forbidden.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/technicians",
  requireAuthentication,
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const technicians = await userService.getTechnicians(user);
      return res.json({ items: technicians });
    } catch (err: any) {
      if (err instanceof ServiceError && err.isForbidden) {
        return res.status(403).json({ message: err.message });
      }
      getLogger().error("Error while fetching technicians: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/users/pages/{id}:
 *   get:
 *     summary: Retrieve users with roles based on page number
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         required: true
 *         description: Page number
 *     responses:
 *       200:
 *         description: Users and pagination details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       name:
 *                         type: string
 *                       role:
 *                         type: string
 *                       status:
 *                         type: boolean
 *                 totalPages:
 *                   type: number
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Not Found.
 *       400:
 *         description: Bad Request.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/pages/:id",
  requireAuthentication,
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

/**
 * @swagger
 * /api/users:
 *   post:
 *     summary: Create a new user
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       description: User data for creation
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstname
 *               - lastname
 *               - birthDate
 *               - addressId
 *               - email
 *               - roleid
 *               - password
 *               - country
 *               - place
 *               - street
 *               - number
 *               - postcode
 *             properties:
 *               firstname:
 *                 type: string
 *               lastname:
 *                 type: string
 *               birthDate:
 *                 type: string
 *                 format: date
 *               addressId:
 *                 type: number
 *               email:
 *                 type: string
 *               gsm:
 *                 type: string
 *               roleid:
 *                 type: number
 *               password:
 *                 type: string
 *               country:
 *                 type: string
 *               place:
 *                 type: string
 *               street:
 *                 type: string
 *               number:
 *                 type: string
 *               postcode:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 firstname:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 email:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       400:
 *         description: Bad Request.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/",
  requireAuthentication,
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

/**
 * @swagger
 * /api/users/search:
 *   post:
 *     summary: Search for users based on criteria
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       description: Search criteria for users
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               searchTerm:
 *                 type: string
 *               selectedRoles:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                     name:
 *                       type: string
 *               statusFilter:
 *                 type: string
 *                 enum: [active, inactive]
 *               page:
 *                 type: number
 *               pageSize:
 *                 type: number
 *     responses:
 *       200:
 *         description: Search results containing users and pagination details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       name:
 *                         type: string
 *                       role:
 *                         type: string
 *                       status:
 *                         type: boolean
 *                 totalPages:
 *                   type: number
 *       403:
 *         description: Forbidden.
 *       400:
 *         description: Bad Request.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/search",
  requireAuthentication,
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

/**
 * @swagger
 * /api/users/responsible:
 *   get:
 *     summary: Retrieve a list of responsible users
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of responsible users.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       firstname:
 *                         type: string
 *                       lastname:
 *                         type: string
 *                       email:
 *                         type: string
 *       403:
 *         description: Forbidden.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/responsible",
  requireAuthentication,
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

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Retrieve the authenticated user's profile
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authenticated user profile.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 firstname:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 email:
 *                   type: string
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/me",
  requireAuthentication,
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    return res.json(user);
  })
);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Retrieve a user's details by ID
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         required: true
 *         description: The user ID.
 *     responses:
 *       200:
 *         description: User details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 firstname:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 dateOfBirth:
 *                   type: string
 *                   format: date
 *                 email:
 *                   type: string
 *                 phone:
 *                   type: string
 *                 status:
 *                   type: boolean
 *                 roleId:
 *                   type: number
 *                 country:
 *                   type: string
 *                 place:
 *                   type: string
 *                 street:
 *                   type: string
 *                 number:
 *                   type: string
 *                 postcode:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Not Found.
 *       400:
 *         description: Bad Request.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/:id",
  requireAuthentication,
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

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Update a user's details by ID
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         required: true
 *         description: The user ID.
 *     requestBody:
 *       description: User data for update
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstname:
 *                 type: string
 *               lastname:
 *                 type: string
 *               birthDate:
 *                 type: string
 *                 format: date
 *               email:
 *                 type: string
 *               gsm:
 *                 type: string
 *               roleid:
 *                 type: number
 *               status:
 *                 type: boolean
 *               country:
 *                 type: string
 *               place:
 *                 type: string
 *               street:
 *                 type: string
 *               number:
 *                 type: string
 *               postcode:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 firstname:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 email:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Not Found.
 *       400:
 *         description: Bad Request.
 *       500:
 *         description: Internal server error.
 */
router.put(
  "/:id",
  requireAuthentication,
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
