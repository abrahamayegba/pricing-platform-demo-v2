import { UserRole } from "@prisma/client";
import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service.js";

type DashboardRequest = Request & {
  userId?: string;
  user?: {
    id?: string;
    userId?: string;
    companyId?: string;
    role?: UserRole | string;
  };
};

export const dashboardController = {
  async getDashboard(request: Request, response: Response): Promise<void> {
    const authenticatedRequest = request as DashboardRequest;
    const { companyId, role } = authenticatedRequest.user ?? {};
    const userId =
      authenticatedRequest.user?.userId ??
      authenticatedRequest.user?.id ??
      authenticatedRequest.userId;

    if (!companyId || !userId || !role) {
      response.status(401).json({
        success: false,
        message: "Authenticated user context is required",
      });
      return;
    }

    if (role !== UserRole.ADMIN && role !== UserRole.VIEWER) {
      response.status(403).json({
        success: false,
        message: "Dashboard access is available to admins and viewers only",
      });
      return;
    }

    try {
      const dashboard = await dashboardService.getDashboard({
        companyId,
        userId,
        role,
      });
      response.status(200).json({ success: true, ...dashboard });
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      response.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },
};
