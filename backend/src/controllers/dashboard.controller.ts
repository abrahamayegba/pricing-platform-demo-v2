import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service.js";

type DashboardRequest = Request & {
  user?: {
    companyId?: string;
  };
};

export const dashboardController = {
  async getDashboard(request: Request, response: Response): Promise<void> {
    const companyId = (request as DashboardRequest).user?.companyId;

    if (!companyId) {
      response.status(401).json({
        success: false,
        message: "Authenticated company is required",
      });
      return;
    }

    try {
      const dashboard = await dashboardService.getDashboard(companyId);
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
