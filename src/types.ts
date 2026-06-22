export interface DataRow {
  id: number;
  [key: string]: any;
}

export interface ModelStats {
  target: string;
  features: string[];
  intercept: number;
  coefficients: Record<string, number>;
  rSquared: number;
  adjustedRSquared: number;
  meanSquaredError: number;
  featureImportance: Record<string, number>;
  pearsonCorrelation?: Record<string, Record<string, number>>;
}

export interface OptimizerConfig {
  totalBudget: number;
  minTV: number;
  maxTV: number;
  minRadio: number;
  maxRadio: number;
  minNewspaper: number;
  maxNewspaper: number;
}

export interface OptimizationResult {
  currentSales: number;
  optimizedSales: number;
  improvementPercent: number;
  currentAllocation: { TV: number; Radio: number; Newspaper: number };
  optimizedAllocation: { TV: number; Radio: number; Newspaper: number };
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}
