import React, { useState, useMemo } from "react";
import { getPresetAdvertisingData, AdvertisingRecord } from "./data/advertising";
import { fitMultipleLinearRegression, RegressionResult } from "./utils/regression";
import AnalyticsPanel from "./components/AnalyticsPanel";
import InteractiveSimulator from "./components/InteractiveSimulator";
import OptimizationTab from "./components/OptimizationTab";
import DataGridAndModels from "./components/DataGridAndModels";
import DataScienceAi from "./components/DataScienceAi";
import { ModelStats } from "./types";
import {
  BarChart3,
  Sliders,
  Zap,
  Database,
  Sparkles,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  RefreshCcw,
} from "lucide-react";

export default function App() {
  // Global States
  const [data, setData] = useState<Record<string, any>[]>(getPresetAdvertisingData());
  const [features, setFeatures] = useState<string[]>(["TV", "Radio", "Newspaper"]);
  const [target, setTarget] = useState<string>("Sales");
  const [activeTab, setActiveTab] = useState<string>("analytics");
  
  // Real-time slider scenarios state, used by both Simulator and Budget Optimizer
  const [currentScenarios, setCurrentScenarios] = useState<Record<string, number>>({
    TV: 147.0,
    Radio: 23.2,
    Newspaper: 30.5,
  });

  // Calculate stats reactively using OLS multiple regression
  // Handle statistical exceptions gracefully (e.g. if matrix is singular or rows are too few)
  const statsResult = useMemo(() => {
    try {
      if (data.length <= features.length + 1) {
        return {
          stats: null,
          error: "Inadequate observations. At least N + 2 rows are required to run Multiple Regression.",
        };
      }
      const modelStats = fitMultipleLinearRegression(data, features, target);
      const fullStats: ModelStats = {
        ...modelStats,
        features,
        target,
      };
      return { stats: fullStats, error: "" };
    } catch (err: any) {
      console.error(err);
      return {
        stats: null,
        error: err.message || "Matrix multiplication singular OLS computation failed. Ensure your predictors have varying values.",
      };
    }
  }, [data, features, target]);

  const { stats, error: modelError } = statsResult;

  // Handles updating the active dataset (uploaded CSV rows or manual insertions)
  const handleDataChange = (newData: Record<string, any>[]) => {
    setData(newData);
  };

  // Handles updating targeted model configurations (adjust metrics variables)
  const handleMetaConfigChange = (newFeatures: string[], newTarget: string) => {
    setFeatures(newFeatures);
    setTarget(newTarget);
  };

  // Reset uploader state and features configuration to defaults
  const handleResetToDefault = () => {
    setData(getPresetAdvertisingData());
    setFeatures(["TV", "Radio", "Newspaper"]);
    setTarget("Sales");
    setCurrentScenarios({
      TV: 147.0,
      Radio: 23.2,
      Newspaper: 30.5,
    });
  };

  // Apply optimizations solved by the LP solver directly to simulator sliders
  const handleApplyOptimization = (optimizedBudgets: Record<string, number>) => {
    setCurrentScenarios(optimizedBudgets);
    setActiveTab("simulator"); // Instantly navigate to sandbox to inspect results
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/35 selection:text-white" id="main-app">
      
      {/* Top Banner Header */}
      <header className="bg-slate-900 border-b border-slate-800/80 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex flex-col sm:flex-row items-center justify-between gap-3 py-3 sm:py-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-600/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-100 flex items-center gap-1.5 leading-none">
                Sales Prediction Simulator
                <span className="text-xxs px-2 py-0.5 rounded bg-slate-950 text-indigo-400 border border-slate-800 font-mono">Python-Fidelity ML</span>
              </h1>
              <p className="text-[10px] text-slate-400 mt-1 font-medium font-sans">
                Interactive Multiple Linear Regression Solver & Smart Budget Optimization Terminal
              </p>
            </div>
          </div>

          <div className="text-xs font-mono text-slate-400 flex items-center gap-2 bg-slate-950/60 px-3.5 py-1.5 rounded-xl border border-slate-800/50">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>OLS Engine: ONLINE</span>
          </div>
        </div>
      </header>

      {/* Main body area container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 flex flex-col justify-start">
        
        {/* Navigation Tabs bar */}
        <div className="flex flex-wrap gap-2 p-1.5 bg-slate-900 border border-slate-800/70 rounded-2xl shadow">
          {[
            { id: "analytics", label: "Analytics & Regression Console", icon: BarChart3 },
            { id: "simulator", label: "What-If Sandbox", icon: Sliders },
            { id: "optimization", label: "Budget Optimizer", icon: Zap },
            { id: "dataset", label: "Dataset Playground", icon: Database },
            { id: "ai", label: "Consult AI Copilot", icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-slate-950 text-indigo-400 shadow border border-slate-800/80"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-950/20"
                }`}
                id={`tab-btn-${tab.id}`}
              >
                <Icon className="w-4 h-4 cursor-pointer" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Global Error Boundaries Banner */}
        {modelError ? (
          <div className="bg-rose-950/15 border border-rose-500/20 rounded-2xl p-6 space-y-4 shadow-lg" id="error-boundary-banner">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-rose-400 font-sans">Linear Regression Solver Interrupted</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {modelError}
                </p>
              </div>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900">
              <p className="text-xxs text-slate-400 font-sans leading-relaxed">
                To run Ordinary Least Squares (OLS) multiple linear regression, the matrices must be non-singular (meaning variables cannot be perfectly linearly dependent on other variables, and must have variance). You can immediately resolve this by hitting the Reset button.
              </p>
            </div>
            <button
              onClick={handleResetToDefault}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold shadow transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              Reset Dataset to Default Base State
            </button>
          </div>
        ) : (
          stats && (
            <div className="transition-all duration-350" id="tabs-view-container">
              {activeTab === "analytics" && (
                <AnalyticsPanel data={data} stats={stats} />
              )}
              
              {activeTab === "simulator" && (
                <InteractiveSimulator
                  stats={stats}
                  data={data}
                  onScenarioChange={(updated) => setCurrentScenarios(updated)}
                />
              )}

              {activeTab === "optimization" && (
                <OptimizationTab
                  stats={stats}
                  currentScenarios={currentScenarios}
                  onApplyOptimization={handleApplyOptimization}
                />
              )}

              {activeTab === "dataset" && (
                <DataGridAndModels
                  data={data}
                  stats={stats}
                  onDataChange={handleDataChange}
                  onMetaConfigChange={handleMetaConfigChange}
                  onResetToDefault={handleResetToDefault}
                />
              )}

              {activeTab === "ai" && (
                <DataScienceAi
                  stats={stats}
                  currentScenarios={currentScenarios}
                />
              )}
            </div>
          )
        )}
      </main>

      {/* Elegant minimalist informational footer */}
      <footer className="bg-slate-950 border-t border-slate-900 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-mono">
          <p>© 2026 Sales Prediction Dashboard. Full OLS Regression Engine.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 transition-colors">Ordinary Least Squares (OLS) Solver</span>
            <span>•</span>
            <span className="hover:text-slate-400 transition-colors">Greedy LP Optimizer</span>
            <span>•</span>
            <span className="hover:text-slate-400 transition-colors">Gemini Grounded Agent</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
